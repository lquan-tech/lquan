const userId = "809322893942849587";

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).end();
  }
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  if (!token) return res.status(503).end();

  try {
    const response = await fetch(`https://discord.com/api/v10/users/${userId}`, {
      headers: { Authorization: `Bot ${token}` },
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) return res.status(502).end();
    const { id, avatar, banner } = await response.json();
    if (id !== userId) return res.status(502).end();
    res.setHeader("Cache-Control", "public, max-age=60, s-maxage=300, stale-while-revalidate=60");
    return res.json({ id, avatar, banner });
  } catch {
    return res.status(502).end();
  }
};
