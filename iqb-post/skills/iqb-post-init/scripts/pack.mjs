// Guideline jadi skill kecil, supaya brand ikut terbaca di chat mana pun di claude.ai dan ChatGPT.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { zip } from './zip.mjs';

const list = (title, lines) => (lines?.length ? `\n## ${title}\n${lines.map((l) => `- ${l.replaceAll('\n', '\n  ')}`).join('\n')}\n` : '');

export async function packBrand(file, outDir, load) {
  const { data } = await load(path.resolve(file));
  if (data.kind !== 'brand') throw new Error(`${file} is not a brand guideline.`);
  const { brand, guide } = data;
  const name = `iqb-brand-${brand.id}`.slice(0, 64).replace(/-+$/, '');
  const description = `Brand guideline for ${brand.name}: voice, audience, claims, colors, fonts, logo and product photos. Read this whenever writing or designing anything for ${brand.name}, and together with the iqb-post skills.`;
  const skill = `---
name: ${name}
description: ${JSON.stringify(description.replace(/[<>]/g, ''))}
---

# ${brand.name} (${brand.handle})

${guide.summary}

Audience: ${guide.audience || 'not filled in'}

The full guideline, with logo and photos, is \`guideline.html\` next to this file. It is large, so never print it. The iqb-post scripts take its path: \`"brand": "<this folder>/guideline.html"\`.
${list('Products', guide.products)}${list('Voice', guide.voice)}${list('Say', guide.say)}${list('Avoid', guide.avoid)}${list('Sample captions', guide.captions)}${list('Claims allowed', guide.claimsAllowed)}${list('Claims forbidden', guide.claimsForbidden)}${list('Calls to action', guide.cta)}${list('Hashtags', guide.hashtags)}
## Look
- Colors: primary ${brand.colors.primary}, accent ${brand.colors.accent}, highlight ${brand.colors.highlight}
- Fonts: headline ${brand.fonts.headline}, body ${brand.fonts.body}
- Assets: ${brand.assets.map((a) => `brand:${a.src}${a.src === brand.logo ? ' (logo)' : ''}`).join(', ') || 'none'}
`;
  const out = path.resolve(outDir, `${name}.zip`);
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, zip([
    { name: `${name}/SKILL.md`, body: Buffer.from(skill) },
    { name: `${name}/guideline.html`, body: await readFile(file) },
  ]));
  console.log(`Wrote ${path.relative(process.cwd(), out)}`);
}
