---
name: iqb-post-schedule
description: Schedule, move or cancel finished posts through the Tebar connector (tebar.app), always after showing images, caption, account and time and getting a yes, and keep the content calendar in step. Use when the user wants to schedule, publish or plan posts ("jadwalkan postingan", "upload ke Instagram", "posting besok jam 7", "geser jadwal", "batalin jadwal", "lihat kalender konten").
---

# Schedule with Tebar

Read `references/basics.md` first.

Times are WIB (Asia/Jakarta, `+07:00`) and the platform is Instagram, unless the user says otherwise.

## Nothing goes out without a yes
Creating, moving, cancelling and publishing each need the user's yes in chat, for the exact version shown. A yes for one post doesn't cover the next. "Jadwalkan semuanya" is still answered with the full list and one question. A changed image, caption, account or time needs a new yes. Never "publish now" unless the user said now.

## 1. Check the connection
Look for the Tebar tools (`list_accounts`, `create_post`, …). If they are missing, tell the user to add the connector `https://api.tebar.app/mcp` in the connector settings and sign in there. Tebar needs a paid plan or a trial. Meanwhile offer to plan the date in the calendar only. Never ask for a password or key in chat.

## 2. Collect
`node scripts/iqb.mjs list <project>` shows status, date and existing Tebar schedule of each post. For each post to schedule:
1. `read` it, then `export` it again, so the images match the user's last edits.
2. Look at the PNGs. Check the caption against `claimsForbidden` in the guideline.
3. `list_accounts` for the account. More than one Instagram account: ask which.
4. No time given: `get_best_times` if available, else propose one and say it is a guess. Refuse a time in the past.
5. `get_platform_rules` when unsure about limits.

## 3. Show and ask
Show the images in order, then:

> **Judul** · @akun · Sen, 28 Des 2026, 19.00 WIB
> the full caption

Ask one question: "Jadwalkan ini?" Then wait.

## 4. Schedule
1. Upload the images in slide order, 01 first.
   - With shell access: `create_upload_link`, and send each file the way its answer describes.
   - Web chat: `open_media_upload` lets the user pick the files. In ChatGPT, images from the conversation go in the `files` of `create_post`.
2. `create_post` with account, caption, media in order, and the time with offset: `2026-12-28T19:00:00+07:00`.
3. Read it back with `list_posts` and compare account, time, caption and number of images. Only then say it is scheduled.
4. Record it:
   ```
   node scripts/iqb.mjs plan <post.html> --status siap --tebar <id> --at 2026-12-28T19:00:00+07:00 --accounts <account id>
   ```

If a call fails halfway, check `list_posts` before trying again, so nothing is posted twice.

## Move, change, cancel
The calendar only plans; Tebar holds the real time. When `date` and `scheduled.at` in `list` are on different days, the user moved the post in the calendar. Show old and new time, ask, then `update_scheduled_post`, then `plan` with the new `--at`.

Changed slides or caption after scheduling: export, show, ask, update.

Cancel: ask, `cancel_scheduled_post`, then `plan <post.html> --tebar none`. The post itself stays.

After the time has passed, check `list_posts`. If it is live: `plan <post.html> --status tayang`. If it failed: tell the user the reason and don't repost by yourself.

## Calendar
Desktop: `node scripts/iqb.mjs open <project>` opens calendar and kanban for all posts; dragging saves by itself. To share, or in a web chat: `node scripts/iqb.mjs calendar <project>` writes `kalender.html`. Changes made in a shared copy come back only if the user presses "Simpan HTML" and returns the file; then apply them with `plan`.
