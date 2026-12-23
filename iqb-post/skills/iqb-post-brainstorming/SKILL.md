---
name: iqb-post-brainstorming
description: Work out the concept of one Instagram post or carousel by asking the user questions until goal, audience, angle, hook, slide outline and call to action are clear, then get approval before anything is designed. Use when the user has a topic or a vague idea ("mau bikin konten tentang…", "bantu mikirin konsep", "brainstorm postingan", "ini bagusnya diangkat gimana"), or before iqb-post-design when there is no approved concept.
---

# Brainstorm the concept

Read `references/basics.md` first. Then read the guideline (`node scripts/iqb.mjs list <project>`, `read`, or the installed `iqb-brand-*` skill) and `ide.md` if it exists. Never ask what those already answer.

## Ask until the concept is complete
These six must be clear and specific:

| | Clear enough when |
|---|---|
| Goal | One thing the reader does or thinks afterwards |
| Audience | A person in a situation, not an age range |
| Angle | The one point only this brand would make this way |
| Proof | What makes it believable: experience, demo, number with source, photo |
| Hook | Slide 1 in under 9 words, and it is true |
| Call to action | One action that fits the goal |

Rules for asking:
- Rounds of 1 to 4 questions. Ask first what the other answers depend on: goal and audience, then angle and proof, then hook and call to action.
- Give each question your own proposed answer with a short reason, so "setuju" is enough. Where there are real alternatives, offer 2 or 3 that differ in direction, not in wording.
- Vague answers get one follow-up with an example. "Biar orang tahu produk kita": "Tahu apanya? Misalnya bahwa susunya tidak bau, atau cara minumnya?"
- Push back once when something won't work: two messages in one post, a claim without proof, a hook the slides can't keep. Then the user decides.
- Look things up yourself if they can be looked up. Ask the user only for what they alone know: real stories, customers' questions, photos, prices, promos.
- Stop when all six are clear. Don't ask extra questions for completeness. If the user says "terserah", decide and say what you chose.

## Show the concept
```
Tujuan / Audiens / Sudut / Bukti / Ajakan: one line each
Hook: the choice, and two alternatives
Slide 1  headline (what is seen)
Slide 2  …
Slide n  ajakan
Butuh dari kamu: photos or facts still missing
Belum pasti: assumptions
```
Usually 5 to 7 slides; a single image if the message fits in one sentence. Each slide needs its own reason to exist.

Ask for approval of exactly this. Change it until the user says yes. Don't design, write captions or build files before that.

After yes: continue with iqb-post-design, which gets this concept as it is. If the user wants to stop here, save it in `<project>/ide.md` under the idea.
