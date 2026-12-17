const recipient = "809322893942849587";
const cooldowns = new Map();

// Best-effort per-instance throttling in addition to Discord's rate limits.
function retryAfter(ip) {
  const now = Date.now();
  for (const [key, until] of cooldowns) {
    if (until <= now) cooldowns.delete(key);
  }
  if (cooldowns.has(ip)) return Math.ceil((cooldowns.get(ip) - now) / 1000);
  if (cooldowns.size >= 20) return 30;
  cooldowns.set(ip, now + 30000);
  return 0;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  if (req.method === "GET") return res.json({ enabled: Boolean(token) });
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).end();
  }
  if (!token) return res.status(503).json({ enabled: false });
  if (req.headers.origin !== `https://${req.headers.host}`) return res.status(403).end();
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") return res.status(415).end();
  const message = req.body?.message;
  if (typeof message !== "string" || !message.trim() || message.length > 1000) {
    return res.status(400).end();
  }

  const wait = retryAfter(req.headers["x-vercel-forwarded-for"] || req.socket.remoteAddress);
  if (wait) {
    res.setHeader("Retry-After", wait);
    return res.status(429).end();
  }

  const signal = AbortSignal.timeout(9000);
  async function post(path, body) {
    const response = await fetch(`https://discord.com/api/v10/${path}`, {
      method: "POST",
      headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal
    });
    if (!response.ok) throw new Error(`Discord HTTP ${response.status}`);
    const { id } = await response.json();
    if (!id) throw new Error("Missing Discord ID");
    return id;
  }

  try {
    const channel = await post("users/@me/channels", { recipient_id: recipient });
    await post(`channels/${channel}/messages`, {
      content: `**Tin nhắn từ lquan.vercel.app**\n>>> ${message.trim()}`,
      allowed_mentions: { parse: [] },
      flags: 4 // Suppress link previews.
    });
    return res.json({ sent: true });
  } catch (error) {
    console.error("Discord DM:", error.message);
    return res.status(502).end();
  }
};
