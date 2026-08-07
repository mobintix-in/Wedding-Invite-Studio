# Wedding Invite Studio

A browser-based application for personalizing wedding invitation PDFs one guest at a time or in bulk.

## What it does

- Upload and preview a multi-page wedding invitation PDF.
- Place and style each recipient's name.
- Import guests from CSV, Excel, or pasted names.
- Generate one personalized PDF or download all invitations as a ZIP.
- Download a guest's personalized PDF and open their WhatsApp chat for manual sending.
- Support Gujarati and other Unicode text with optional custom fonts.

## Run

Requires Node.js 20+.

Run npm install, then npm start.

Open http://localhost:8080. 

No WhatsApp API, Meta token, or server credentials are required.

## Manual WhatsApp sending

Guest phone numbers must include the country code, for example +919876543210. Imported numbers can be edited directly in the guest table.

Click WhatsApp for a guest to:

1. Generate and download that guest's personalized PDF.
2. Open the guest's chat in WhatsApp or WhatsApp Web.
3. Attach the downloaded PDF and send it manually.

Choose WhatsApp from the phone's share sheet and confirm the recipient. Browsers cannot press WhatsApp's final Send button automatically. If the desktop chat does not open, allow pop-ups for the site.

## Guest file format

CSV or Excel columns: name, phone.

The name is required. The phone is required only for opening a WhatsApp chat.

## Gujarati support

Gujarati and other complex scripts are rendered by the browser into a transparent image and placed on the PDF. For the exact visual style, upload a Unicode Gujarati .ttf or .otf font from the Custom Unicode font field.

The original wedding-card artwork and uploaded PDF remain unchanged.
