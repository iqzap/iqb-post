# How every iqb-post skill works

## Language
Talk to the user in the language they write in, Indonesian by default. Content (slides, captions, guideline) is Indonesian unless the user or the brand asks for English. `"lang": "en"` in brand.json or post.json switches the editor and the fixed words on slides ("Geser" becomes "Swipe").

Users are often not technical. Say "file HTML" and "gambar", not "JSON", "CLI" or "rev".

## Project folder
Desktop (Claude Code, Codex): the current working folder, unless the user names another. Web chats: a folder in the sandbox, for example `iqb/`, which disappears, so always hand over the files.

```
brand/<brand>/guideline.html          colors, fonts, logo, photos, voice, claims, custom templates
posts/<date-title>/post.html          editable post, with 01.png… and caption.txt after export
ide.md                                ideas, when Tebar is not connected
kalender.html                         calendar, only for sharing as a file
```

The HTML files hold their own data and photos. They are 1 MB or more, so never open, print or edit them as text. Use the script:

```
node <this skill>/scripts/iqb.mjs            list of commands
node <this skill>/scripts/iqb.mjs read F     all data of a file, without photos
node <this skill>/scripts/iqb.mjs photo F KEY OUT   one photo out of a file, to look at
```

Write input JSON to a temporary file outside the project, not into the project.

## The user's edits come first
Users change the HTML in the editor. Always `read` a file right before changing it, and send its `rev` back. If the script says the file changed after you read it, read again and reapply only your change.

## When something is missing
- No `node`: use `python3 <this skill>/scripts/fill.py` (init and design have it). It makes the same HTML, and the user makes the PNGs with "Export PNG" inside it.
- `SANDBOX_BLOCKED` (Codex): `export` and `open` need permission to run outside the sandbox. Request approval for exactly that command.
- `NO_BROWSER`: the same as without `node`. Give the HTML and say that "Export PNG" makes the images.
- A file from a web chat comes back with the user's edits only if they press "Simpan HTML" and upload that copy. Tell them this once.

## Facts
Never invent prices, discounts, stock, statistics, testimonials, certificates or health effects. Use what the user, the guideline or a cited source says. When a slide needs a fact you don't have, ask, or write the slide without it. Claims listed under `claimsForbidden` are never used, also not reworded.

### fill.py input
```json
{ "kind": "brand", "lang": "id", "files": { "brand:logo.png": "logo.png" },
  "brand": { "id": "etawasul", "name": "Etawasul", "handle": "@etawasul", "logo": "logo.png",
    "colors": { "primary": "#0b5d3b", "accent": "#7ff0c0", "highlight": "#ffc72c" }, "fonts": { "headline": "montserrat", "body": "jakarta" } },
  "guide": { "summary": "…" } }
```
```json
{ "kind": "post", "from": "brand/etawasul/guideline.html", "files": { "foto.jpg": "foto.jpg" },
  "post": { "id": "2026-12-28-judul", "title": "Judul", "caption": "…", "slides": [ { "template": "gradient", "text": { "headline": "…" }, "photos": ["foto.jpg"] } ] } }
```
