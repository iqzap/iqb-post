---
name: iqb-post-template
description: Make a new reusable slide template (HTML and CSS, 1080x1350) for a brand from a description, screenshot or reference post, test it with short and long text, and save it with the brand for later posts. Use only when the user asks for a new layout or template ("bikin template baru", "tiru layout ini", "template kayak gini"), not for ordinary posts, which use the 15 built-in templates.
---

# Make a template

Read `references/basics.md` and `references/template-format.md` first. `references/templates.md` lists the 15 built-in ones.

## 1. Check the need
Look at the reference. If a built-in template with other options comes close, show that first and say what would differ. Continue if the user still wants a new one, or asked for it outright.

From a reference take the layout idea: where the text sits, proportions, how photo and text meet. Not the logo, photos, wording or an exact copy of someone's design. Colors and fonts always come from the brand.

Ask only if unclear: which texts it needs, how many photos, and whether it is a cover or an inside slide.

## 2. Write it
Folder `<temp>/<id>/` with `template.json`, `template.html`, `style.css`. The folder name is the id: lowercase, hyphens, no id of a built-in template unless the user wants to replace that one for this brand.

Design it for text that changes: a headline may be 2 or 14 words. Give every long text a `data-fit` range and a `max-height`.

## 3. Check it
```
node scripts/iqb.mjs template <project> <brand> <folder>
```
The script rejects anything unsafe or incomplete, saves the template inside the brand's guideline, and makes PNGs in `brand/<brand>/templates/<id>/preview/`: normal text for each option, then very short, then very long.

Look at every one. Nothing may overlap or run out of the frame, the text stays readable on every background option, the logo is visible, and it looks intended with short text too. Fix and run again until it does. A WARNING on the long-text slides is fine only if the text is still inside the frame.

## 4. Hand over
Show 3 or 4 previews and ask what to change. Tell the user the name to ask for it by. Posts made earlier keep their old version.

Web: hand over the updated guideline.html, and the zip from `node scripts/iqb.mjs pack-brand <guideline.html> <folder>` to replace the installed brand skill.
