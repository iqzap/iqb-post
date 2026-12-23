# Template format

A template is a folder with three files. The canvas is 1080 x 1350 px. Instagram's profile grid cuts 34 px off the left and right, so keep text and logo inside `var(--pad)` (84 px).

## template.json
```json
{
  "name": "Kotak",
  "hint": "Kotak teks mengambang di atas foto",
  "group": "cover",
  "fields": [
    { "key": "headline", "label": "Headline", "placeholder": "Tulis *headline* di sini", "long": true },
    { "key": "sumber", "label": "Sumber foto", "placeholder": "Foto: dok. pribadi" }
  ],
  "photos": { "max": 1, "cutout": false },
  "inset": false,
  "options": [
    { "key": "surface", "label": "Latar", "choices": [
      { "value": "putih", "label": "Putih" }, { "value": "gelap", "label": "Gelap" },
      { "value": "brand", "label": "Brand" }, { "value": "aksen", "label": "Aksen" } ] }
  ]
}
```
- `group`: `cover` (first slide or single post) or `isi` (inside a carousel).
- One field must be `headline`. `long` allows several lines. `hint` on a field is optional help for the user.
- `photos.max` 0 to 6. `cutout: true` if photos should have no background.
- `inset: true` allows one round extra photo.
- `options` may be `[]`. The first choice is the default.

## template.html
Only the inside of the slide. No scripts, links, `src`, `href` or `<style>`. The page fills in the content:

| Attribute | Gets |
|---|---|
| `data-text="headline"` | the text of that field; the element disappears when it is empty |
| `data-fit="42,88"` | shrinks the text between these px sizes until it fits its CSS `max-height`; the `max-height` is required |
| `data-rows` with `data-text` | lines written as "label, bar sign, value" become `.row > .label + .value + .bar`; `--share` on `.row` is 0 to 1 |
| `data-photos` | all photos as a grid |
| `data-photo="0"` | one photo; add `data-contain` for a cutout shown whole |
| `data-optional` on a photo element | removed when there is no photo |
| `data-inset` | the round photo |
| `data-brand` | logo, or the handle if there is no logo |
| `data-page` | "2/7", hidden for a single slide |
| `data-swipe` | "Geser" with an arrow, not on the last slide |
| `data-group` | removed when everything inside is empty |
| `data-surface="gelap"` | sets background, text and highlight color for this box |
| `{{key}}` | the chosen value of an option |

Every option is also an attribute on the slide: `[data-surface='gelap']`, `[data-rata='tengah']`. An option called `surface` with the values `putih`, `gelap`, `brand`, `aksen` colors the whole slide without extra CSS.

## style.css
Applies only inside this slide. Nothing may be loaded from outside; fonts come from the brand.

Ready classes: `.head` (headline), `.sub`, `.body`, `.tag` (label), `.brand`, `.swipe`, `.page`, `.photos`, `.on-photo` (shadow behind a logo on a photo).

Variables: `--bg --fg --hl` (current surface), `--primary --on-primary`, `--highlight --on-highlight`, `--ink --paper`, `--f-head --f-body`, `--w-head --w-head-medium --w-medium --w-body` (weights), `--lh-head --track-head`, `--pad`.

Never hard-code a brand color or font. Photos need a box with a size, for example `.photos { position: absolute; inset: 0; }`. Text on a photo needs a shade or a box behind it, because the next photo may be bright.

Avoid `align-items: baseline` in a grid inside a `data-fit` element: Safari then keeps an old row height and shrinks the text too far.

## Example
```html
<div class="top"><span class="brand" data-brand></span><span class="page" data-page></span></div>
<div class="main">
  <h1 class="head" data-text="headline" data-fit="46,104"></h1>
  <p class="sub" data-text="sub" data-fit="28,38"></p>
</div>
<div class="foot"><span class="swipe" data-swipe></span></div>
```
```css
.top, .foot { position: absolute; left: var(--pad); right: var(--pad); display: flex; justify-content: space-between; align-items: center; }
.top { top: 76px; }
.foot { bottom: 76px; }
.foot .swipe { margin-left: auto; }
.main { position: absolute; inset: 190px var(--pad); display: flex; flex-direction: column; justify-content: center; }
.main h1 { max-height: 620px; }
.main .sub { margin-top: 32px; max-height: 210px; opacity: 0.8; }
[data-rata='tengah'] .main { text-align: center; }
```
