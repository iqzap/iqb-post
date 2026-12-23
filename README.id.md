# Skill IQB Post

[English](README.md)

Tujuh skill supaya Claude, Codex, atau ChatGPT bisa bikin postingan Instagram bareng kamu, dari ide sampai jadwal. Jalan di langganan AI yang sudah kamu punya, tanpa beli API tambahan. Hasilnya PNG (1080x1350, maksimal 10 slide) dan file HTML yang bisa diedit di browser.

![Carousel dari satu pesan, satu logo, dan dua foto](docs/carousel.jpg)

- [Pasang](#pasang)
- [Postingan pertama](#postingan-pertama)
- [Tujuh skill](#tujuh-skill)
- [Edit di browser](#edit-di-browser)
- [Letak file](#letak-file)
- [Kalau ada masalah](#kalau-ada-masalah)

## Pasang

| Kamu pakai | Caranya | Sudah dites |
|---|---|---|
| Claude Code | [Dua perintah](#claude-code) | Sudah, di macOS |
| Codex | [Dua perintah](#codex) | Sudah, di macOS. Export PNG perlu izin kamu |
| claude.ai atau aplikasi desktop Claude | [Unggah ZIP](#claudeai-dan-claude-desktop) | Belum |
| ChatGPT | [Unggah ZIP](#chatgpt) | Belum |

Claude Code dan Codex butuh [Node.js](https://nodejs.org) 18 atau lebih baru, dan Chrome, Edge, Brave, Chromium, atau Firefox untuk membuat PNG. Repo ini privat, jadi akun GitHub kamu harus punya akses. Untuk yang tidak punya akses, kirim saja ZIP-nya.

### Claude Code

```bash
claude plugin marketplace add iqzap/iqb-post
```
```bash
claude plugin install iqb@iqb
```

Buka sesi baru. Tinggal bilang maumu apa, atau panggil skillnya: `/iqb:post-init`.

Memperbarui:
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

Buka sesi baru dan **sebut nama skillnya**, karena Codex hanya melihat nama skill, bukan isinya:

> Pakai $iqb:post-design, bikin carousel soal…

Saat membuat PNG, Codex minta izin menjalankan satu perintah di luar sandbox. Izinkan: perintah itu membuka browser tersembunyi di komputermu sendiri. Kalau tidak mau, buka `post.html` lalu tekan **Export PNG**.

Memperbarui:
```bash
codex plugin marketplace upgrade iqb
```
```bash
codex plugin add iqb@iqb
```

### claude.ai dan Claude desktop

1. Unduh [`zip/iqb-post-plugin.zip`](zip/iqb-post-plugin.zip) (buka, lalu **Download raw file**). Jangan diekstrak.
2. Di Claude, nyalakan **Settings > Capabilities > Code execution and file creation**.
3. Buka **Plugins** (atau **Customize > Plugins**), lalu **Add > Upload plugin**, dan pilih ZIP-nya.
4. Buka chat baru dan minta dibuatkan brand guideline.

Di paket Team dan Enterprise, owner mungkin harus mengizinkan unggahan dulu.

### ChatGPT

- **Business, Enterprise, Healthcare, Edu**: **Plugins > Skills > Add > Upload from your computer**. Unggah ZIP tiap skill yang kamu mau dari [`zip/`](zip).
- **Paket lain**: di web, buka **Plugins** dan cari **Add ZIP file**, lalu pilih `iqb-post-plugin.zip`. Tidak semua akun punya tombol ini.

### Tebar, untuk jadwal

Hanya dibutuhkan `post-schedule`. Tebar perlu paket berbayar atau masa trial.

1. Tambahkan custom connector dengan alamat `https://api.tebar.app/mcp`.
2. Login ke Tebar di sana, dan sambungkan akun Instagram kamu di Tebar.

Di Claude Code:
```bash
claude mcp add --transport http tebar https://api.tebar.app/mcp
```
Lalu jalankan `/mcp` di dalam sesi untuk login.

## Postingan pertama

Bingung? Ketik `/iqb:help` di Claude Code, `$iqb:help` di Codex, atau tanya "cara pakai iqb?".

Taruh logo dan foto produk di satu folder, lalu buka Claude Code atau Codex di folder itu. Di chat web, lampirkan ke pesan. Lalu:

1. **Atur brand, sekali saja.** "Bikin brand guideline untuk Etawasul. Logo dan foto ada di folder `bahan`."
2. **Cari ide.** "Lagi rame apa minggu ini yang cocok buat kita?"
3. **Matangkan konsep.** "Lanjut ide nomor 2, bantu konsepnya." AI bertanya dulu, lalu menunjukkan kerangka untuk kamu setujui.
4. **Bikin.** "Oke, lanjut." Kamu dapat gambar, caption, dan file yang bisa diedit.
5. **Ubah.** "Judul slide 3 dipendekin", atau edit sendiri di browser.
6. **Jadwalkan.** "Jadwalin besok jam 7 malam." AI menunjukkan semuanya dan menunggu jawaban ya.

Boleh langsung lompat: "Langsung bikin carousel 5 slide soal X" juga bisa.

## Tujuh skill

| Skill | Yang dikerjakan | Yang kamu dapat |
|---|---|---|
| `help` | Menjelaskan cara pakai semuanya dengan bahasa sederhana | Panduan singkat dan langkah kamu berikutnya |
| `post-init` | Membaca website, post lama, atau fotomu, dan hanya menanyakan yang kurang | Brand guideline: warna, font, gaya bicara, klaim yang boleh dan dilarang |
| `post-research` | Mengecek Google Trends, Threads, web, dan screenshot darimu | 5 sampai 8 ide dengan hook, sumber, dan tanggal |
| `post-brainstorming` | Bertanya sampai tujuan, audiens, sudut, bukti, hook, dan ajakan jelas | Konsep yang kamu setujui sebelum didesain |
| `post-design` | Menulis slide dan caption, memakai 15 template siap pakai | HTML yang bisa diedit, PNG, dan caption |
| `post-template` | Membuat layout baru dari deskripsi atau screenshot | Template yang tersimpan di brand kamu |
| `post-schedule` | Menjadwalkan, menggeser, atau membatalkan lewat Tebar | Post terjadwal, setelah kamu bilang ya |

Perlu tahu:
- **Nama**: Claude Code dan Codex menambah nama plugin di depan, jadi yang terlihat `iqb:post-design`. ZIP satuan di `zip/` namanya `iqb-post-design` dan seterusnya.
- **Bahasa**: Indonesia secara default. Minta bahasa Inggris, maka slide, caption, dan editor ikut berganti.
- **Fakta**: skill dilarang mengarang harga, testimoni, atau khasiat. Tetap baca setiap post sebelum tayang.
- **Instagram** tidak bisa dibuka tanpa login, jadi kirim screenshot post yang mau dijadikan referensi.
- **Hapus background foto**: ChatGPT memakai alat gambarnya sendiri. Mac memakai alat bawaan. Di tempat lain, model 170 MB diunduh sekali, setelah minta izin.

## Edit di browser

![Editor slide](docs/editor.jpg)

Buka `post.html`, atau bilang ke AI "buka editornya". Teks, foto, template, warna, urutan slide, dan caption bisa diubah. Setelah itu tekan **Export PNG**.

| Cara membukanya | Penyimpanan |
|---|---|
| Dibukakan AI (Claude Code, Codex) | Otomatis, ke folder proyek |
| Kamu buka sendiri filenya, atau filenya dari chat web | Tekan **Simpan HTML**. Yang terunduh adalah salinan baru, jadi simpan yang itu |

Supaya chat web bisa melanjutkan editanmu, lampirkan salinan yang sudah disimpan.

Bilang "buka kalendernya" untuk melihat semua post per bulan atau dalam papan kanban. Menggeser post di sana hanya mengubah rencana. Kalau post sudah dijadwalkan di Tebar, minta AI memperbarui jam aslinya.

## Letak file

```
brand/<brand>/guideline.html        brand
posts/<tanggal-judul>/post.html     post yang bisa diedit
posts/<tanggal-judul>/01.png …      gambar
posts/<tanggal-judul>/caption.txt   caption
ide.md                              ide tersimpan, kalau Tebar tidak tersambung
kalender.html                       kalender, kalau diekspor untuk dibagikan
```

**Chat web** melupakan file di chat berikutnya. Karena itu `post-init` juga memberi `iqb-brand-<nama>.zip`: unggah dengan cara yang sama seperti skillnya, maka semua chat baru mengenal brand kamu. Jangan melampirkan `guideline.html` ke Project, karena fotonya memenuhi memori chat.

## Kalau ada masalah

| Yang terlihat | Solusinya |
|---|---|
| AI tidak memakai skillnya | Buka sesi baru, dan sebut nama skillnya |
| "No brand guideline found" | Buka AI di folder yang berisi `brand/`, atau jalankan `post-init` |
| PNG tidak jadi | Buka `post.html` lalu tekan **Export PNG** |
| `SANDBOX_BLOCKED` di Codex | Izinkan perintahnya saat ditanya |
| "Penyimpanan otomatis berhenti" di editor | Minta AI membuka editornya lagi |
| Editan hilang | Yang terbuka file lama, bukan salinan dari **Simpan HTML** |
| Hasil potong foto tidak lengkap | Pakai PNG transparan, atau template tanpa cutout |
| Alat Tebar tidak ada | Sambungkan Tebar, login, lalu buka sesi baru |

Cara merilis versi baru ada di [For maintainers](README.md#for-maintainers).
