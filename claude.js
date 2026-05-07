export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: { type: "config_error", message: "ANTHROPIC_API_KEY niet ingesteld. Ga in Vercel naar Settings → Environment Variables en voeg hem toe, dan Redeploy." }
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(body),
    });

    const text = await response.text();

    if (!text || text.trim() === "") {
      return res.status(500).json({
        error: { type: "empty_response", message: "Lege response van Anthropic (HTTP " + response.status + "). Controleer of je API key geldig is." }
      });
    }

    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      return res.status(500).json({
        error: { type: "parse_error", message: "Onverwachte response: " + text.slice(0, 200) }
      });
    }

    return res.status(response.status).json(data);

  } catch (error) {
    return res.status(500).json({ error: { type: "proxy_error", message: error.message } });
  }
}
