import type { BusinessInputs } from '@/lib/types';

export async function GET() {
  return Response.json({ message: 'API is working', timestamp: new Date().toISOString() });
}

export async function POST(req: Request) {
  console.log('🚀 API /api/generate called');

  try {
    const body = (await req.json()) as BusinessInputs;

    const formData = new FormData();
    formData.append('workflowId', '019d2b0c-1607-7000-a49d-fea7efd4c3f3');

    Object.entries(body).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((item) => formData.append(`inputs[${key}]`, String(item)));
      } else {
        formData.append(`inputs[${key}]`, String(value));
      }
    });

    const response = await fetch(
      'https://auto-workflow-api.supervity.ai/api/v1/workflow-runs/execute',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.SUPERVITY_API_TOKEN}`,
          'x-source': 'v1',
        },
        body: formData,
      }
    );

    if (!response.ok) {
      const text = await response.text();
      console.log('❌ Supervity error:', text);
      return Response.json({ error: `Supervity API error: ${response.status}` }, { status: 500 });
    }

    const text = await response.text();

    let data: any;
    try {
      data = JSON.parse(text);
    } catch {
      console.error('❌ Failed to parse JSON');
      return Response.json({ error: 'Failed to parse Supervity response' }, { status: 500 });
    }

    const activityRuns = data?.workflowRun?.activityRuns ?? [];
    console.log('✅ Activity runs found:', activityRuns.length);

    const htmlOutputs: string[] = activityRuns
      .map((run: any) => run?.outputs?.displayData?.html ?? '')
      .filter((html: string) => html.trim().length > 0);

    console.log('✅ HTML outputs extracted:', htmlOutputs.length);

    return Response.json({ htmlOutputs });

  } catch (error) {
    console.error('❌ Error in /api/generate:', error);
    return Response.json({ error: 'Failed' }, { status: 500 });
  }
}
