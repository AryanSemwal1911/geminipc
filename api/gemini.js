const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
module.exports = async function handler(req, res) {
  Object.entries(cors).forEach(([key, value]) => res.setHeader(key, value));
  if (req.method === "OPTIONS") return res.status(204).end();
  const apiKey = process.env.GEMINI_API_KEY;
  if (req.method === "GET") return res.status(200).json({ configured: Boolean(apiKey), provider: "Google Gemini" });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!apiKey) return res.status(503).json({ error: "Gemini is not configured. Add GEMINI_API_KEY to the deployment environment." });
  const question = typeof req.body?.question === "string" ? req.body.question.trim() : "";
  if (!question) return res.status(400).json({ error: "A question is required." });
  if (question.length > 5000) return res.status(413).json({ error: "Question is too long (maximum 5,000 characters)." });
  const build = req.body?.build && typeof req.body.build === "object" ? req.body.build : {};
  const prompt = [
    "You are Gemini PC, a careful PC hardware research assistant.",
    "Give practical, clear explanations. Distinguish confirmed specifications, estimates, and unknowns.",
    "Never invent FPS figures, benchmark results, current prices, stock status, compatibility, or release status.",
    "For FPS questions, explain that a result needs a named GPU, CPU, game version, resolution, settings, driver and benchmark source. If no verified record is supplied, say so.",
    "For compatibility, identify exact model and BIOS / socket / memory / power / dimensions checks that remain unverified.",
    "Use INR when discussing an India budget, and do not pretend to have live retailer pricing.",
    "Current user build: " + JSON.stringify(build),
    "User question: " + question
  ].join("\n\n");
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(apiKey), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.35, maxOutputTokens: 1200 } })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status >= 500 ? 502 : response.status).json({ error: data.error?.message || "Gemini API request failed." });
    const answer = data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("\n").trim();
    if (!answer) return res.status(502).json({ error: "Gemini returned no text. Try again." });
    return res.status(200).json({ answer });
  } catch (error) {
    return res.status(502).json({ error: "Unable to contact Gemini right now." });
  }
};