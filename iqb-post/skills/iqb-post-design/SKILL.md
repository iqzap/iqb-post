---
name: iqb-post-design
description: Turn an approved concept into a finished Instagram post or carousel (1080x1350, up to 10 slides) - slide texts, caption, an HTML file the user can edit in the browser, and PNG images, built from 15 ready templates in the brand's colors and fonts. Use when the user wants a post, carousel, slide or caption made or changed ("bikin postingan", "bikin carousel", "desain feed", "ubah slide 3", "export PNG", "hapus background foto"), or to open the post editor or content calendar.
---

# Design a post

Read `references/basics.md` first, and `references/templates.md` before choosing templates.

## 1. Know what to make
You need the brand guideline and a concept: goal, audience, one message, outline, call to action.
- No guideline: run iqb-post-init first. In a hurry: ask for name, handle, main color and logo, and make a minimal one.
- No concept, or only a topic: use iqb-post-brainstorming. If the user says "langsung bikin saja", propose the outline in five lines, and continue without waiting.

`node scripts/iqb.mjs list <project>` shows brands and posts. `read` the guideline. In a web chat, an installed `iqb-brand-*` skill holds it; pass its path as `"brand"`.

## 2. Write
Write all slide texts before choosing templates.
- One idea per slide. Headline up to 8 words, body up to 30. People read this on a phone while scrolling.
- Slide 1 makes one concrete promise or tension. The other slides keep it. Someone who reads only the headlines must get the story.
- Mark one or two key words per headline with `*stars*` for the highlight.
- Last slide: one call to action, from the guideline.
- Caption: first line works without the slides, then what the slides leave out, then the call to action. Up to 2,200 characters, 3 to 5 hashtags at most. Same voice as `captions` in the guideline.
- Read it aloud in the brand's language. Remove anything that sounds translated.

Facts and claims: see "Facts" in basics. Check every sentence against `claimsForbidden`.

## 3. Choose templates
- Vary: not the same template twice in a row, except `poin` for a numbered series. Keep the same surface color for slides that belong together.
- Needs a photo you don't have? Ask for it, or choose `teks`, `poin`, `data` or `tweet`. Never leave a photo empty and never use someone else's photo from the web.
- `cutout`, `pita` and `penutup` need photos without background: `references/cutout.md`.
- Look at each photo before placing it. For portraits keep the face out of the text area.
- The 15 built-in templates are the default. Make a new one only when asked (iqb-post-template). Custom templates of the brand can be used by id.

## 4. Create

```json
{
  "title": "3 cara seduh susu etawa",
  "brand": "etawasul",
  "date": "2026-12-28",
  "status": "draf",
  "caption": "…",
  "slides": [
    { "template": "gradient", "text": { "headline": "Susu etawa *bau*? Coba ini" }, "photos": ["foto/seduh.jpg"], "options": { "rata": "kiri" } },
    { "template": "cutout", "text": { "headline": "…" }, "photos": [{ "src": "brand:kemasan-1a2b3c.png" }] }
  ]
}
```

- `brand` may be left out if there is only one. It may also be a path to a guideline.html.
- Photos: a file path relative to post.json, or `brand:<name>` from the guideline's `assets`. Optional per photo: `x` and `y` (0 to 100, which part stays visible, default 50), `zoom` (default 1), `cutout`.
- `date` is the planned day and may be left out. `status`: `ide`, `draf`, `siap`, `tayang`.

```
node scripts/iqb.mjs post <project> post.json
node scripts/iqb.mjs export <project>/posts/<id>/post.html
```

`export` runs an installed browser hidden in the background; nothing opens on the user's screen. It is the only way to make the images: never redraw slides with an image generator, Pillow, or your own HTML, because the images must match the file the user edits. In Codex, request approval to run it outside the sandbox right away. If that is refused, leave the PNGs to "Export PNG" in the HTML and say so.

Then **look at every PNG**. Check: text cut off or shrunk very small, face or product covered, logo unreadable on its background, typos, wrong highlight. Shorten texts that get a WARNING. Fix and export again before showing anything.

## 5. Hand over
Desktop: `node scripts/iqb.mjs open <project> posts/<id>/post.html`. The editor saves into the project by itself, and your later changes appear in it. `open <project>` without a page opens the calendar with all posts.

Web: give post.html, the PNGs and the caption. Say once: changes in the HTML are kept with "Simpan HTML", and "Export PNG" makes the images again.

Show the images and the caption, name any assumption, and ask what to change. When the user is happy, set `node scripts/iqb.mjs plan <post.html> --status siap` and mention that iqb-post-schedule can schedule it.

## Changing a post
`read` it, change the `post` object, and send `{ "rev": …, "post": { … } }` with the same `id` through `post`. Keep slide ids and photo names as they are; they refer to photos already inside the file. Export again.

`"refreshBrand": true` takes over a changed guideline. Without it, a post keeps the brand look it was made with.
