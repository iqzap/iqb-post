# IQB Post skills

[Bahasa Indonesia](README.id.md)

Seven skills that let Claude, Codex or ChatGPT make Instagram posts with you, from idea to schedule. They run on the AI subscription you already have, with no extra API to buy. Posts come out as PNGs (1080x1350, up to 10 slides) and as an HTML file you can edit in the browser.

![A carousel made from one message, a logo and two photos](docs/carousel.jpg)

- [Install](#install)
- [First post](#first-post)
- [The seven skills](#the-seven-skills)
- [Editing in the browser](#editing-in-the-browser)
- [Where files go](#where-files-go)
- [Problems](#problems)
- [For maintainers](#for-maintainers)

## Install

| You use | Do this | Tested |
|---|---|---|
| Claude Code | [Two commands](#claude-code) | Yes, on macOS |
| Codex | [Two commands](#codex) | Yes, on macOS. PNG export needs your approval |
| claude.ai or the Claude desktop app | [Upload a ZIP](#claudeai-and-claude-desktop) | Not yet |
| ChatGPT | [Upload a ZIP](#chatgpt) | Not yet |

Claude Code and Codex need [Node.js](https://nodejs.org) 18 or newer, and Chrome, Edge, Brave, Chromium or Firefox to make the PNGs. You don't need a GitHub account.

### Claude Code

```bash
claude plugin marketplace add iqzap/iqb-post
```
```bash
claude plugin install iqb@iqb
```

Start a new session. Just describe what you want, or call a skill by name: `/iqb:post-init`.

Update later:
```bash
claude plugin marketplace update iqb
```
```bash
claude plugin update iqb@iqb
```

### Codex

```bash
codex plugin marketplace add iqzap/iqb-post
```
```bash
codex plugin add iqb@iqb
```

Start a new session and **name the skill**, because Codex sees only skill names, not what they do:

> Use $iqb:post-design to make a carousel about…

When making PNGs, Codex asks to run one command outside its sandbox. Approve it: it starts a hidden browser on your own computer. If you decline, open `post.html` and press **Export PNG** instead.

Update later:
```bash
codex plugin marketplace upgrade iqb
```
```bash
codex plugin add iqb@iqb
```

### claude.ai and Claude desktop

1. Download [`zip/iqb-post-plugin.zip`](zip/iqb-post-plugin.zip) (open it, then **Download raw file**). Don't unzip it.
2. In Claude, turn on **Settings > Capabilities > Code execution and file creation**.
3. Open **Plugins** (or **Customize > Plugins**), then **Add > Upload plugin**, and choose the ZIP.
4. Start a new chat and ask for a brand guideline.

On Team and Enterprise plans an owner may have to allow uploads first.

### ChatGPT

- **Business, Enterprise, Healthcare, Edu**: **Plugins > Skills > Add > Upload from your computer**. Upload the ZIP of each skill you want from [`zip/`](zip).
- **Other plans**: on the web, open **Plugins** and look for **Add ZIP file**, then choose `iqb-post-plugin.zip`. Not every account has this button.

### Tebar, for scheduling

Only `post-schedule` needs it. Tebar requires a paid plan or trial.

1. Add a custom connector with the address `https://api.tebar.app/mcp`.
2. Sign in to Tebar there, and connect your Instagram account in Tebar.

In Claude Code:
```bash
claude mcp add --transport http tebar https://api.tebar.app/mcp
```
Then run `/mcp` in a session to sign in.

## First post

Lost? Run `/iqb:help` in Claude Code, `$iqb:help` in Codex, or ask "cara pakai iqb?".

Put your logo and product photos in a folder and open Claude Code or Codex there. In a web chat, attach them to the message. Then:

1. **Set up the brand, once.** "Make a brand guideline for Etawasul. Logo and photos are in the folder `bahan`."
2. **Find an idea.** "What's trending this week that fits us?"
3. **Work out the concept.** "Let's do idea 2. Help me with the concept." It asks questions, then shows an outline for your approval.
4. **Make it.** "Go ahead." You get the images, the caption and an editable file.
5. **Change it.** "Shorter headline on slide 3", or edit it yourself in the browser.
6. **Schedule it.** "Schedule this for tomorrow at 7 pm." It shows everything and waits for your yes.

You can skip steps: "Just make a 5-slide carousel about X" works too.

## The seven skills

| Skill | What it does | What you get |
|---|---|---|
| `help` | Explains in simple Indonesian how everything works | A short guide and your next step |
| `post-init` | Reads your website, old posts or photos and asks only what is missing | A brand guideline: colors, fonts, tone, allowed and forbidden claims |
| `post-research` | Checks Google Trends, Threads, the web, and screenshots you send | 5 to 8 ideas with hooks, sources and dates |
| `post-brainstorming` | Asks until goal, audience, angle, proof, hook and call to action are clear | A concept you approve before anything is designed |
| `post-design` | Writes slides and caption, using 15 ready templates | Editable HTML, PNGs and a caption |
| `post-template` | Builds a new layout from a description or screenshot | A template saved with your brand |
| `post-schedule` | Schedules, moves or cancels through Tebar | A scheduled post, after your yes |

Good to know:
- **Names**: Claude Code and Codex put the plugin name in front, so you see `iqb:post-design`. The single ZIPs in `zip/` are called `iqb-post-design` and so on.
- **Language**: Indonesian by default. Ask for English and the slides, caption and editor switch.
- **Facts**: the skills are told never to invent prices, testimonials or health effects. Still read every post before it goes out.
- **Instagram** can't be opened without login, so send screenshots of posts you want as reference.
- **Removing photo backgrounds**: ChatGPT uses its own image tool. Macs use a built-in one. Elsewhere, a 170 MB model is downloaded once, after asking you.

## Editing in the browser

![The slide editor](docs/editor.jpg)

Open `post.html`, or ask the AI to "open the editor". You can change text, photos, templates, colors, slide order and caption, then press **Export PNG**.

| How you opened it | Saving |
|---|---|
| The AI opened it (Claude Code, Codex) | Automatic, into your project folder |
| You opened the file yourself, or it came from a web chat | Press **Simpan HTML** / **Save HTML**. It downloads a new copy, so keep that one |

To let a web chat continue from your edits, attach the copy you saved.

Ask to "open the calendar" for a month view and kanban board of all posts. Dragging a post there only changes the plan. For a post already scheduled in Tebar, ask the AI to update the real time.

## Where files go

```
brand/<brand>/guideline.html        the brand
posts/<date-title>/post.html        the editable post
posts/<date-title>/01.png …         the images
posts/<date-title>/caption.txt      the caption
ide.md                              saved ideas, if Tebar isn't connected
kalender.html                       the calendar, when exported to share
```

**Web chats** forget files between chats. `post-init` therefore also gives you `iqb-brand-<name>.zip`: upload it the same way as the skills, and every new chat knows your brand. Don't attach `guideline.html` to a Project, because its photos fill the chat's memory.

## Problems

| What you see | What to do |
|---|---|
| The AI doesn't use the skills | Start a new session, and name the skill |
| "No brand guideline found" | Open the AI in the folder that contains `brand/`, or run `post-init` |
| No PNGs were made | Open `post.html` and press **Export PNG** |
| `SANDBOX_BLOCKED` in Codex | Approve the command when asked |
| "Autosave stopped" in the editor | Ask the AI to open the editor again |
| Edits are gone | You opened the original file, not the copy from **Save HTML** |
| The cutout misses part of the product | Use a transparent PNG, or a template without cutout |
| Tebar tools are missing | Connect Tebar, sign in, then start a new session |

## For maintainers

This repository holds the built package only. The sources live in `iqzap/ig-template`, which is private, so don't edit the files here: the next release overwrites them.

To release from a folder that contains both repositories:

1. In `ig-template`, raise `version` in `skills/src/plugin.json`. Without it, installed copies don't update.
2. Run `npm run cek:skills` there to build and test.
3. Replace `iqb-post/` and `zip/` here with `ig-template/dist/iqb-post/` and `ig-template/dist/zip/`, then commit and push.

| Folder | Contents |
|---|---|
| `iqb-post/` | The plugin, with one folder per skill in `skills/` |
| `zip/` | ZIPs to upload to claude.ai or ChatGPT |
| `docs/` | Images for this guide |
| `THIRD-PARTY-NOTICES.txt` | Licenses of the bundled fonts and libraries |
