import { buildReportEmail } from '@/lib/report-email';
import { getReportPdfBase64 } from '@/lib/report-pdf';
import type { DashboardData } from '@/lib/types';

interface SendReportRequest {
  dashboardData: DashboardData;
  currencySymbol: string;
}

export async function POST(req: Request) {
  try {
    const webhookUrl = process.env.GAS_EMAIL_WEBHOOK_URL?.trim();
    const webhookSecret = process.env.GAS_EMAIL_WEBHOOK_SECRET?.trim();

    if (!webhookUrl) {
      return Response.json(
        { error: 'GAS_EMAIL_WEBHOOK_URL is missing. Add your Google Apps Script web app URL.' },
        { status: 500 }
      );
    }

    const { dashboardData, currencySymbol } = (await req.json()) as SendReportRequest;

    if (!dashboardData?.inputs?.email) {
      return Response.json({ error: 'Recipient email is missing.' }, { status: 400 });
    }

    const email = buildReportEmail(dashboardData, currencySymbol || '$');
    const pdfAttachment = getReportPdfBase64(dashboardData, currencySymbol || '$');

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        secret: webhookSecret,
        to: email.to,
        subject: email.subject,
        text: email.body,
        html: email.html,
        pdfBase64: pdfAttachment.base64,
        pdfFileName: pdfAttachment.fileName,
      }),
    });

    const responseText = await response.text();
    let payload: Record<string, unknown> = {};

    try {
      payload = responseText ? (JSON.parse(responseText) as Record<string, unknown>) : {};
    } catch {
      payload = { raw: responseText };
    }

    const payloadStatusCode =
      typeof payload.statusCode === 'number' ? payload.statusCode : undefined;
    const payloadError =
      payload.error || payload.message || payload.raw || 'Google Apps Script failed to send the email.';

    if (payloadStatusCode && payloadStatusCode >= 400) {
      return Response.json(
        { error: String(payloadError) },
        { status: payloadStatusCode }
      );
    }

    if (!response.ok) {
      return Response.json(
        { error: `Apps Script HTTP ${response.status}: ${String(payloadError)}` },
        { status: response.status }
      );
    }

    return Response.json({ success: true, providerResponse: payload });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to send report email.';
    console.error('Error sending report email:', error);
    return Response.json({ error: message }, { status: 500 });
  }
}
