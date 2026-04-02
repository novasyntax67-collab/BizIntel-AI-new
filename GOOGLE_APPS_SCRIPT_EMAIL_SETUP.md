Use this Google Apps Script to send email through your Gmail account over HTTPS.

1. Go to `https://script.google.com`
2. Create a new project
3. Replace the default code with this:

```javascript
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const expectedSecret = PropertiesService.getScriptProperties().getProperty('WEBHOOK_SECRET');

    if (expectedSecret && body.secret !== expectedSecret) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    if (!body.to || !body.subject || (!body.html && !body.text)) {
      return jsonResponse({ error: 'Missing required fields' }, 400);
    }

    const options = {
      htmlBody: body.html || undefined,
      name: 'BizIntel AI',
    };

    if (body.pdfBase64 && body.pdfFileName) {
      options.attachments = [
        Utilities.newBlob(
          Utilities.base64Decode(body.pdfBase64),
          'application/pdf',
          body.pdfFileName
        ),
      ];
    }

    GmailApp.sendEmail(
      body.to,
      body.subject,
      body.text || body.html.replace(/<[^>]+>/g, ' '),
      options
    );

    return jsonResponse({ success: true });
  } catch (error) {
    return jsonResponse({ error: String(error) }, 500);
  }
}

function jsonResponse(payload, statusCode) {
  return ContentService
    .createTextOutput(JSON.stringify({ ...payload, statusCode }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

4. In Apps Script, go to `Project Settings` -> `Script Properties`
5. Add:
   `WEBHOOK_SECRET=choose-any-random-secret`
6. Save the project
7. Click `Deploy` -> `Manage deployments`
8. Edit your web app deployment or create a new one
9. Choose `Web app`
10. Execute as: `Me`
11. Who has access: `Anyone`
12. Copy the web app URL

Add these to `.env.local`:

```env
GAS_EMAIL_WEBHOOK_URL=PASTE_YOUR_WEB_APP_URL_HERE
GAS_EMAIL_WEBHOOK_SECRET=choose-any-random-secret
```

Then restart:

```bash
npm run dev
```
