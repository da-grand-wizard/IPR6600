require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const RECIPIENT = process.env.SUPPORT_EMAIL;

app.use(express.json());

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.static(__dirname));

app.post("/api/support", async (req, res) => {
  if (!RECIPIENT) {
    return res.status(500).json({ error: "Server not configured" });
  }

  const { name, surname, message } = req.body;

  if (!name || !message) {
    return res.status(400).json({ error: "Name and message are required" });
  }

  const words = message.trim().split(/\s+/).filter(Boolean).length;
  if (words > 900) {
    return res.status(400).json({ error: "Message exceeds 900 words" });
  }

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(RECIPIENT)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        name,
        surname: surname || "Not provided",
        message,
        _subject: `Support message from ${name}`,
        _template: "table",
        _captcha: "false",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Delivery failed");
    }

    res.json({ ok: true });
  } catch (err) {
    console.error("Support form error:", err.message);
    res.status(500).json({ error: "Could not send message" });
  }
});

app.post("/api/account", async (req, res) => {
  if (!RECIPIENT) {
    return res.status(500).json({ error: "Server not configured" });
  }

  const { name, surname, profession } = req.body;

  if (!name || !surname || !profession) {
    return res.status(400).json({ error: "Name, surname, and profession are required" });
  }

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(RECIPIENT)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        name,
        surname,
        profession,
        message: `New website user registration.\n\nName: ${name}\nSurname: ${surname}\nProfession: ${profession}`,
        _subject: `New website user: ${name} ${surname}`,
        _template: "table",
        _captcha: "false",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Delivery failed");
    }

    res.json({ ok: true });
  } catch (err) {
    console.error("Account form error:", err.message);
    res.status(500).json({ error: "Could not register account" });
  }
});

app.listen(PORT, () => {
  console.log(`Robots for Everyone running at http://localhost:${PORT}`);
});
