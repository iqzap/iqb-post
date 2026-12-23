# Removing a photo's background

Needed for the templates `cutout`, `pita` and `penutup`, and useful for logos and product photos.

1. **ChatGPT**: use your own image tool to remove the background and return a transparent PNG with the subject unchanged. Compare it with the original: packaging text, logo, hands and face must be identical. If anything was redrawn, don't use it.
2. **Everywhere else**:
   ```
   node scripts/iqb.mjs cutout photo.jpg photo-cutout.png
   ```
   macOS uses the system's own tool. Other systems answer `NEEDS_OK` the first time, because a 170 MB model must be downloaded. Ask the user, then add `--yes`.
3. `BLOCKED` or `NO_SUBJECT`: say so, and use a template that needs no cutout (`kotak`, `panel`, `atas`) or ask for a transparent PNG.

Always look at the result yourself, then show the user the original and the result next to each other. Missing parts (a handle, a lid, hair, fingers) are common.

In post.json, keep the original as well, so the user can switch back in the editor:
```json
{ "src": "photo.jpg", "cutout": "photo-cutout.png" }
```
