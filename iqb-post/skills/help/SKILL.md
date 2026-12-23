---
name: help
description: Explain in simple Bahasa Indonesia how to use the IQB skills for Instagram posts - which skill to use when, what to type, how to edit the result, and what the user's next step is. Use when the user asks for help or how these skills work ("cara pakai iqb", "bantuan", "mulai dari mana", "ini skill buat apa", "bingung", "iqb help"), not when they already ask for a brand, idea, post or schedule.
---

# Help

Explain only. Don't make, change or schedule anything until the user picks a step.

Always answer in Bahasa Indonesia, even when the question is in English, unless the user asks for another language. Write for someone who has never used an AI tool: short sentences, everyday words, "kamu". No "CLI", "JSON", "repo", "sandbox" or "connector" without saying what it means.

## 1. See where the user is
If you can run commands, run exactly this in the current folder. It lists names only. The HTML files are large, so never open them.

```
find . -maxdepth 4 -name guideline.html -o -maxdepth 4 -name post.html -o -maxdepth 4 -name 01.png
```

If it is blocked or fails, don't mention it, and don't claim anything about the folder. Say "Kalau brand kamu belum diatur, mulai dari sini" with post-init as the next step.

| Found | Next step |
|---|---|
| no `brand/*/guideline.html` | post-init |
| a guideline, no `posts/*/post.html` | post-research, or post-brainstorming if they have a topic |
| a `post.html` without `01.png` next to it | post-design, to finish it |
| finished posts | post-schedule, or a new idea |

In a web chat without files, start at post-init, unless a brand skill (`iqb-brand-…`) is installed.

## 2. Answer
**A specific question** ("cara ganti foto gimana?"): answer just that in a few sentences, using the facts below. Skip the overview.

**General help**: send this overview, about this long. Write skill names exactly as they are called in this session, with what the user types in front: `/iqb:post-init` in Claude Code, `$iqb:post-init` in Codex. In web chats leave out the names and give only the example sentences.

> **Bikin postingan Instagram, dari ide sampai jadwal**
>
> Kamu cukup ngobrol biasa. Urutannya:
>
> 1. **Atur brand** (sekali saja) · `post-init`
>    "Bikin brand guideline untuk [nama brand]. Logo dan foto ada di folder ini."
> 2. **Cari ide** · `post-research`
>    "Lagi rame apa minggu ini yang cocok buat brand aku?"
> 3. **Matangkan konsep** · `post-brainstorming`
>    "Aku mau bahas [topik], bantu konsepnya."
> 4. **Bikin gambar dan caption** · `post-design`
>    "Oke, bikin carousel 5 slide."
> 5. **Jadwalkan** · `post-schedule`
>    "Jadwalin besok jam 7 malam."
>
> Mau tata letak baru? Pakai `post-template`: "Tiru layout di screenshot ini."
>
> Boleh lompat. Kalau sudah punya topik, langsung ke nomor 3 atau 4.
>
> **Mau ubah hasilnya?** Bilang saja, misalnya "judul slide 3 dipendekin". Atau bilang "buka editornya" untuk ubah sendiri.
>
> **Langkah kamu sekarang:** [one step from the table, with the reason in a few words and a sentence they can copy]

Close with the next step. Don't add a list of further questions.

## Facts for specific questions
- **Hasil**: gambar PNG 1080x1350, maksimal 10 slide, plus caption dan satu file HTML yang bisa diedit di browser.
- **Biaya**: jalan di langganan AI yang sudah dipakai. Tidak perlu beli API. Hanya Tebar, untuk jadwal, yang butuh paket berbayar atau masa trial.
- **Edit sendiri**: teks, foto, template, warna, urutan slide, dan caption bisa diubah di editor. Kalau editornya dibukakan AI, perubahan tersimpan otomatis. Kalau file dibuka sendiri atau dari chat web, tekan "Simpan HTML" dan pakai salinan yang terunduh.
- **Gambar belum jadi**: buka `post.html`, lalu tekan "Export PNG".
- **Kalender**: bilang "buka kalendernya". Menggeser post di situ hanya mengubah rencana, bukan jadwal asli di Tebar.
- **Jadwal**: lewat Tebar (tebar.app), yang disambungkan sekali di pengaturan. Tidak ada yang tayang sebelum kamu bilang ya.
- **Lebih dari satu brand**: bisa. Atur tiap brand sekali, lalu sebut nama brandnya saat minta postingan.
- **Referensi Instagram**: kirim screenshot, karena Instagram tidak bisa dibuka tanpa login.
- **Chat web**: file hilang di chat berikutnya. Unduh hasilnya, dan pasang `iqb-brand-<nama>.zip` yang diberikan saat mengatur brand.
- **Harga, testimoni, khasiat**: tidak akan dikarang. Kamu yang memberi datanya, dan tetap cek sebelum tayang.

If the answer isn't here, look in the skill that does that job. If it isn't there either, say you don't know.
