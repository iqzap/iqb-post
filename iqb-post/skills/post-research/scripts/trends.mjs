#!/usr/bin/env node
// Pencarian yang sedang naik di Google. Pakai: node trends.mjs [negara=ID]
const geo = (process.argv[2] ?? 'ID').toUpperCase();
const url = `https://trends.google.com/trending/rss?geo=${geo}`;

const res = await fetch(url, { signal: AbortSignal.timeout(20_000) }).catch((e) => ({ ok: false, status: e.message }));
if (!res.ok) {
  console.error(`BLOCKED: ${url} can't be read here (${res.status}). Try your web fetch tool with the same address, or continue with web search and say so.`);
  process.exit(1);
}
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (text) => text.replace(/&(?:#(\d+)|(\w+));/g, (all, code, name) => (code ? String.fromCodePoint(code) : ENTITIES[name] ?? all));
const all = (xml, tag) => [...xml.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => decode(m[1].trim()));

const items = all(await res.text(), 'item');
console.log(`Google Trends ${geo}, read ${new Date().toISOString().slice(0, 16)}Z, ${items.length} searches. Source: ${url}\n`);
for (const item of items) {
  const date = new Date(all(item, 'pubDate')[0]).toISOString().slice(0, 10);
  console.log(`- ${all(item, 'title')[0]} (${all(item, 'ht:approx_traffic')[0] ?? '?'} searches, ${date})`);
  for (const news of all(item, 'ht:news_item').slice(0, 2)) console.log(`    ${all(news, 'ht:news_item_title')[0]} ${all(news, 'ht:news_item_url')[0]}`);
}
