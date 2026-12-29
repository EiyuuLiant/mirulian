# Product Requirements Document (PRD) — Mirulian

## 1. Product Vision
**Mirulian** adalah aplikasi web *personal-first, public-ready* untuk mencatat histori tontonan anime, menyimpan "Memory Card" (ingatan alur & opini pribadi), dan memudahkan keputusan *rewatch*.

Fondasi akun dan database dirancang sejak hari pertama agar pada fase berikutnya (V2), pengguna dapat membuka profilnya secara publik untuk berbagi selera dan melihat pendapat pengguna lain.

## 2. Core Problems Solved
1. **Lupa Alur:** Pernah menonton suatu anime, tetapi lupa ceritanya saat menemukannya lagi di pencarian.
2. **Bingung Rewatch:** Sulit membedakan mana anime yang *masterpiece* tapi berat ditonton ulang, vs anime yang santai dan cocok buat *comfort rewatch*.
3. **Opini Personal:** Platform besar terlalu fokus pada rating angka global; pengguna butuh tempat menulis kesan jujur versi diri sendiri (dan nantinya membaca perspektif jujur dari akun lain).

---

## 3. MVP Scope (v1.0)

### 3.1 Authentication & Profile
- **Auth:** Register & Login menggunakan Email + Password (via Supabase Auth).
- **Auto-Profile:** Saat user mendaftar, baris profil otomatis dibuat di tabel `profiles` (`username`, `display_name`, `bio`, `is_public = false`).
- **Profile Page (`/profile`):**
  - Edit `username`, `display_name`, `bio`, dan toggle `is_public` (disiapkan untuk V2).
  - Statistik ringkas: Total Anime Completed, Total Rewatch, dan Jumlah Anime "Wajib Rewatch".

### 3.2 Discover & Jikan API Search (`/discover`)
- Input pencarian anime dengan *debounce* `450ms` menembak Jikan API v4 (`/v4/anime?q={query}&limit=12&sfw=true`).
- Menampilkan kartu hasil: Poster, Judul, Tahun rilis, Total Episode, Genre.
- **Duplicate / History Indicator:** Jika `mal_id` hasil pencarian sudah ada di tabel `user_entries` milik user, tampilkan badge status langsung di kartu (contoh: `Completed • Rewatch 2x`) dan ubah tombol menjadi **"Lihat Catatan"**.
- **Quick Add:** Tombol untuk langsung menyimpan anime ke library (menyimpan metadata ke tabel `animes`, lalu membuat entry di `user_entries`).

### 3.3 Library Dashboard (`/`)
- Menampilkan seluruh koleksi anime milik user.
- **Search Lokal:** Bisa mencari berdasarkan judul anime **sekaligus** teks di dalam `recap_text`, `opinion_text`, dan `favorite_arc`.
- **Filter Cepat:**
  - Watch Status: `All`, `Watching`, `Completed`, `Plan to Watch`, `On Hold`, `Dropped`
  - Rewatchability: `All`, `must_rewatch` (Wajib Rewatch), `one_time` (Cukup Sekali), `skip` (Nggak Usah Diulang)
  - Filter berdasarkan `tags` (Mood/Vibe tags).
- **Sorting:**
  - Terakhir di-update (`updated_at desc`)
  - Paling sering di-rewatch (`rewatch_count desc`)
  - Paling lama tidak ditonton (`last_watched_at asc`)
  - Rating tertinggi (`score desc`)

### 3.4 Anime Detail & Memory Card (`/anime/[mal_id]`)
Halaman utama untuk membaca dan mengedit ingatan pribadi pada satu judul:
- **Header Info:** Poster, Judul, Tahun, Total Episode, Genre (diambil dari cache `animes`).
- **Tracking Controls:**
  - Watch Status (`watching`, `completed`, `plan_to_watch`, `on_hold`, `dropped`)
  - Rewatchability (`must_rewatch`, `one_time`, `skip`)
  - Verdict (`masterpiece`, `great`, `good`, `mid`, `bad`) + Score opsional (`1–10`)
- **Memory Card Form:**
  - **Quick Recap (`recap_text`):** 2–4 baris ringkasan alur versi sendiri.
  - **Kesan & Opini (`opinion_text`):** Catatan bebas tentang kelebihan, kekurangan, atau perasaan setelah nonton.
  - **Arc / Episode Favorit (`favorite_arc`):** Contoh: *"Langsung lompat ke Ep 12 - Arc Shibuya"*.
  - **Spoiler Toggle (`is_spoiler_hidden`):** Jika aktif, tampilan baca `recap_text` dan `opinion_text` otomatis di-blur dengan tombol *"Tampilkan Spoiler"*.
- **Rewatch Tracker:**
  - Menampilkan jumlah `rewatch_count` dan `last_watched_at`.
  - Tombol **`+1 Rewatch`**: Menambah counter, memperbarui `last_watched_at` ke hari ini, dan mencatat log baru di `rewatch_logs` (opsional dengan catatan singkat).
- **Mood / Vibe Tags:** Preset tag cepat (`Nemenin Makan`, `Bikin Mikir`, `Hype / Aksi`, `Healing`, `Plot Twist`, `Ending Ngeselin`) + kemampuan menambah tag kustom.
- **Delete Entry:** Hapus dari library pribadi dengan dialog konfirmasi.

---

## 4. Out of Scope for MVP (V2 Roadmap — DB Ready)
Fitur berikut **TIDAK** dibangun di MVP, tetapi skema database sudah mendukungnya:
- Halaman profil publik `/u/[username]` untuk melihat koleksi & opini akun yang `is_public = true`.
- Halaman agregasi opini publik per anime (membaca catatan dari banyak user pada satu `mal_id`).
- Dukungan non-anime (Series/Film via TMDB menggunakan kolom `media_type`).
- Import otomatis dari MAL/AniList.
