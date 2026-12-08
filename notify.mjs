import { readFile, writeFile } from "node:fs/promises";

const { SITE_URL, DISCORD_WEBHOOK } = process.env;
const res = await fetch(`${SITE_URL}/api/free`);
if (!res.ok) throw new Error(`Site returned ${res.status}`);

const posted = JSON.parse(await readFile("posted.json", "utf8").catch(() => "[]"));
const unix = d => Math.floor(new Date(d) / 1000);

for (const g of await res.json()) {
  const key = `${g.title}|${g.start}`;
  if (new Date(g.start) > new Date() || posted.includes(key)) continue;

  const sent = await fetch(DISCORD_WEBHOOK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      embeds: [{
        title: `Free now: ${g.title}`,
        url: g.url,
        description: `Claim before <t:${unix(g.end)}:F> (<t:${unix(g.end)}:R>)`,
        image: g.image ? { url: encodeURI(g.image) } : undefined,
      }],
    }),
  });
  if (!sent.ok) throw new Error(`Discord returned ${sent.status}`);
  posted.push(key);
  await writeFile("posted.json", JSON.stringify(posted));
}
await writeFile("posted.json", JSON.stringify(posted));