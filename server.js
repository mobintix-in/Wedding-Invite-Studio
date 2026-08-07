const express = require("express");
const multer = require("multer");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 8080;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }
});

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (_req, res) => {
  res.json({
    whatsappConfigured: Boolean(
      process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
    )
  });
});

function normalizePhone(value) {
  return String(value || "").replace(/\D/g, "");
}

app.post("/api/send-whatsapp", upload.single("document"), async (req, res) => {
  try {
    const token = process.env.WHATSAPP_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const apiVersion = process.env.WHATSAPP_API_VERSION || "v23.0";

    if (!token || !phoneNumberId) {
      return res.status(503).json({
        error: "WhatsApp Cloud API is not configured on the server."
      });
    }

    if (!req.file) {
      return res.status(400).json({ error: "PDF document is required." });
    }

    const to = normalizePhone(req.body.phone);
    if (!to || to.length < 8 || to.length > 15) {
      return res.status(400).json({
        error: "Enter a valid WhatsApp phone number with country code."
      });
    }

    const caption = String(req.body.caption || "").slice(0, 1024);

    // 1) Upload the personalized PDF to WhatsApp.
    const form = new FormData();
    form.append("messaging_product", "whatsapp");
    form.append(
      "file",
      new Blob([req.file.buffer], { type: req.file.mimetype || "application/pdf" }),
      req.file.originalname || "Wedding_Invitation.pdf"
    );

    const mediaResponse = await fetch(
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/media`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form
      }
    );

    const mediaData = await mediaResponse.json();
    if (!mediaResponse.ok || !mediaData.id) {
      console.error("Media upload error:", mediaData);
      return res.status(mediaResponse.status || 500).json({
        error: mediaData?.error?.message || "WhatsApp media upload failed."
      });
    }

    // 2) Send the uploaded PDF as a WhatsApp document message.
    const messageResponse = await fetch(
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to,
          type: "document",
          document: {
            id: mediaData.id,
            filename: req.file.originalname || "Wedding_Invitation.pdf",
            ...(caption ? { caption } : {})
          }
        })
      }
    );

    const messageData = await messageResponse.json();
    if (!messageResponse.ok) {
      console.error("Message send error:", messageData);
      return res.status(messageResponse.status || 500).json({
        error: messageData?.error?.message || "WhatsApp message failed."
      });
    }

    res.json({
      ok: true,
      messageId: messageData?.messages?.[0]?.id || null
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message || "Unexpected server error." });
  }
});

app.listen(PORT, () => {
  console.log(`Wedding Invite Studio running on http://localhost:${PORT}`);
});
