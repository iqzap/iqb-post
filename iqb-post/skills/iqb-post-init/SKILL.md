---
name: iqb-post-init
description: Set up a brand for Instagram content. Runs a short interview and makes one brand guideline HTML with logo, colors, fonts, handle, product photos, audience, tone of voice, sample captions and allowed or forbidden claims, which the other iqb-post skills read. Use when the user wants to set up, change or add a brand ("bikin brand guideline", "atur brand", "mulai iqb-post", "brand baru", "ganti warna brand"), or when another iqb-post skill finds no guideline.
---

# Brand guideline

Read `references/basics.md` first.

The result is `brand/<id>/guideline.html`. Every later post takes its look and voice from it, so real material from the user beats good guesses.

## 1. Collect before asking
Ask in one message for whatever exists: website or shop link, Instagram handle, logo file, product photos, 3 to 5 old captions or screenshots of old posts. Any subset is fine.

Read what comes back and take from it: name, handle, what is sold, who buys it, color values, tone, claims already used. Instagram pages usually can't be opened without login; ask for screenshots instead of guessing.

If `brand/` already holds this brand, `read` it and change only what the user asked.

## 2. Ask only what is missing
At most 6 questions, in one message, each with your proposed answer so the user can reply "setuju semua":
1. What is sold, and what makes it different
2. Who should be reached, and which problem they have
3. Tone, as two contrasting sample sentences to choose from, about their own product
4. Claims with proof (BPOM, halal, lab, awards), and claims that must never appear
5. Colors, if the logo or website gave none
6. The usual call to action (link in bio, WhatsApp, shop)

Health, food, beauty and finance brands: always ask question 4. Default to forbidding cure claims, and say so.

Don't ask about fonts. Pick from the list below and show the result.

## 3. Write brand.json and create the file

```json
{
  "name": "Etawasul",
  "id": "etawasul",
  "handle": "@etawasul",
  "lang": "id",
  "logo": "path/logo.png",
  "assets": ["path/logo.png", "path/kemasan.png"],
  "colors": { "primary": "#0b5d3b", "accent": "#7ff0c0", "highlight": "#ffc72c" },
  "fonts": { "headline": "montserrat", "body": "jakarta" },
  "uppercase": false,
  "highlightStyle": "warna",
  "guide": {
    "summary": "", "audience": "",
    "products": ["Nama: penjelasan"],
    "voice": [], "say": [], "avoid": [], "captions": [],
    "claimsAllowed": [], "claimsForbidden": [],
    "cta": [], "hashtags": [], "sources": []
  }
}
```

- `primary` fills panels and backgrounds. `accent` is highlighted text on dark backgrounds, so keep it light. `highlight` is for labels, buttons and marker blocks. Text on them turns black or white by itself.
- Fonts: `montserrat` (neutral, sturdy), `poppins` (friendly, round), `inter` (plain, factual), `jakarta` (modern, soft), and for headlines only `anton` (loud, narrow) and `bebas` (tall capitals).
- `highlightStyle`: `warna` colors the highlighted words, `blok` puts a marker block behind them.
- The logo sits on white, on black, on photos and on `primary`. If it disappears on one of them, make a copy on a white rounded plate and use that as `logo`, and tell the user.
- Paths are relative to brand.json. A transparent logo and product photo work best. If a product photo has a background, offer to remove it (see `references/cutout.md`).
- `captions`: real captions of the brand, word for word. Never write samples yourself and present them as theirs; if there are none, write two, mark them in chat as proposals, and store them only after the user agrees.
- `sources`: where each part came from, with date. Mark your own assumptions as "asumsi, belum dicek".

```
node scripts/iqb.mjs brand <project> brand.json
```

To update, send only `name`, `id`, `rev` and the changed fields. Fields inside `guide` are replaced whole. `assets` replaces the list, so repeat the names to keep.

## 4. Show it
Desktop: `node scripts/iqb.mjs open <project> brand/<id>/guideline.html` opens the editor, which saves by itself.

Web: give the guideline.html, and also make the brand available in future chats:
```
node scripts/iqb.mjs pack-brand brand/<id>/guideline.html <output folder>
```
This makes `iqb-brand-<id>.zip`, a small skill the user uploads next to the iqb-post skills. Don't tell them to attach guideline.html to a project: with its photos inside it fills the whole context.

Say in two or three lines what you assumed, and ask what is wrong. Then suggest one next step: ideas (iqb-post-research) or a first post (iqb-post-brainstorming).
