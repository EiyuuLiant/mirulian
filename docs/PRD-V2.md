# Product Requirements Document (PRD) — Mirulian V2

> **Status:** Approved Design Specification (Pre-Implementation)  
> **Referensi Dasar:** `docs/PRD.md` (MVP v1.0), `docs/ARCHITECTURE.md`, `supabase/schema.sql`, `AGENTS.md`

---

## 1. Visi & Tujuan V2 ("Public & Discovery Experience")

Pada MVP (v1.0), **Mirulian** berfokus penuh pada pencatatan pribadi (*personal-first*): seluruh route dikunci di balik halaman `/login`, dan halaman `/discover` hanya berfungsi ketika pengguna mengetik kata kunci pencarian.

Pada **V2**, Mirulian membuka pintunya menjadi **ramah pengunjung (*guest-first discovery*) sekaligus sosial secara sehat (*public-ready memory sharing*)** tanpa mengorbankan filosofi utamanya sebagai pencatat ingatan tontonan & *rewatch tracker* yang jujur:

1. **Bebas Jelajah Tanpa Paksaan Login (Guest Mode):** Pengunjung baru tidak lagi dilempar ke `/login` saat pertama membuka aplikasi, melainkan langsung disambut katalog `/discover` dan bebas membaca detail serta opini komunitas di `/anime/[mal_id]`.
2. **Discover sebagai Etalase & Katalog Penuh:** Halaman `/discover` menampilkan rak kurasi anime populer/tayang saat ini serta mode **"Jelajah Semua"** dengan filter lengkap dan *pagination*, bukan sekadar kotak pencarian kosong.
3. **Berbagi Selera dengan Kendali Privasi Granular:** Pengguna yang mengaktifkan **Profil Publik (`/u/[username]`)** dapat membagikan koleksi, statistik *rewatch*, dan *Memory Card* mereka, sembari tetap bisa menyembunyikan judul tertentu secara privat (`is_private`).
4. **Perspektif Jujur Komunitas Mirulian:** Halaman `/anime/[mal_id]` menonjolkan **Statistik Komunitas Mirulian** (`% Wajib Rewatch`, rata-rata skor Mirulian, jumlah *Memory Card*) serta daftar opini jujur pengguna lain lengkap dengan proteksi *spoiler*.

---

## 2. Goals, Non-Goals, & Anti-Goals

### 2.1 Goals
- Mengubah *first-impression* pengunjung belum login dari tembok `/login` menjadi pengalaman eksplorasi katalog anime yang cepat di `/discover`.
- Memangkas friksi masuk/daftar pengguna baru melalui **Google OAuth 1-klik** (di samping Email + Password) yang langsung mengisi nama tampilan, foto profil Google, serta *username* awal secara otomatis.
- Menyediakan penjelajahan katalog anime menyeluruh (3 rak utama + mode *Jelajah Semua* ber-filter & ber-*pagination*) yang tetap aman dari *rate limit* Jikan API (`3 req/detik` & `60 req/menit`).
- Menghidupkan fitur `profiles.is_public` yang sudah disiapkan sejak V1 menjadi halaman `/u/[username]` yang fungsional dan aman di level RLS.
- Menampilkan agregasi statistik & *Memory Card* publik di `/anime/[mal_id]` secara *read-only* dengan proteksi *blur spoiler*.

### 2.2 Non-Goals (Ditunda ke V2.1 / V3)
- **Import Otomatis MAL / AniList:** Belum masuk cakupan V2.
- **Dukungan Non-Anime (Film / TV Series via TMDB):** Kolom `media_type` tetap dipertahankan di DB, namun integrasi TMDB belum dibangun di V2.
- **Interaksi Sosial Kompleks:** Tidak ada fitur *like/reaction*, komentar bersarang, *follow/followers*, atau direktori pencarian semua pengguna (`/users`) di V2.
- **Upload File Avatar ke Supabase Storage:** Avatar V2 menggunakan input URL gambar eksternal opsional (`https://...`) + *fallback* avatar inisial otomatis.

### 2.3 Anti-Goals (Hal yang Sengaja Dihindari)
- **Bukan Kloning MyAnimeList yang Terobsesi Skor Global:** Skor global MAL tidak boleh mendominasi UI; identitas utama Mirulian tetap pada keputusan *rewatch* (`Wajib Rewatch` / `Cukup Sekali` / `Skip`) dan catatan personal (*Quick Recap* & *Opini*).
- **Jangan Membocorkan Catatan Pribadi / Spoiler:** Mengaktifkan profil publik tidak boleh memaksa semua catatan menjadi publik (harus ada `is_private` per anime), dan semua teks `recap_text` serta `opinion_text` yang memiliki `is_spoiler_hidden = true` wajib tetap ter-*blur* di halaman publik.
- **Tanpa Over-Engineering:** Tetap menggunakan Next.js App Router (Server Components, `'use cache'`, Server Actions) + Supabase RLS + Zod sesuai `AGENTS.md` (tanpa server backend terpisah, tanpa Redux, tanpa job *scraper* seluruh database MAL ke Supabase).

---

## 3. Keputusan Arsitektur Data (Approaches Evaluated)

Untuk menyajikan katalog "semua anime" + kategori di `/discover` di atas batasan ketat **Jikan API v4** (~28.000+ anime, maks 25 item/request, batas `3 req/detik` dan `60 req/menit` per IP):

| Pendekatan | Deskripsi | Kelebihan & Kekurangan | Keputusan |
| :--- | :--- | :--- | :--- |
| **A. Hybrid Server Cache + Client Search** | **3 Rak Kategori** & mode **Jelajah Semua** (`?view=catalog&...&page=1`) di-*fetch* di Server Component dengan Next.js `'use cache'` (`cacheLife` beberapa jam) + *fallback* AniList GraphQL. **Search ketik bebas** tetap di Client (`450ms` debounce). | **(+)** 1.000 pengunjung membuka `/discover` hanya memicu 1 siklus request Jikan per masa *cache*.<br>**(+)** Beban IP pencarian ketik bebas terdistribusi ke browser masing-masing user (tidak menghabiskan kuota 60 req/menit IP server).<br>**(+)** URL katalog & filter tetap bisa di-*share* dan ramah SEO. | **Dipilih (Locked)** |
| **B. 100% Server-Rendered via URL** | Termasuk pencarian teks bebas (`?q=...`) semuanya melewati Server Component. | **(-)** Seluruh pencarian semua user keluar dari 1 IP server hosting, rawan terkena HTTP `429` massal saat trafik naik. | Ditolak |
| **C. Full Sync Database MAL ke Supabase** | Menyalin puluhan ribu anime Jikan ke tabel `public.animes` lewat *cron/background worker*. | **(-)** Melanggar aturan *No Over-Engineering* (`AGENTS.md`), membebani storage DB, dan rawan data basi. | Ditolak |

---

## 4. Spesifikasi Fitur & Alur Pengguna (Functional Requirements)

### 4.1 Routing, Middleware, & Guest Experience

#### A. Matriks Akses Route
| Route | Pengunjung Belum Login (Guest) | Pengguna Sudah Login (Authenticated) |
| :--- | :--- | :--- |
| `/` | **Redirect otomatis (`307`) ke `/discover`** (bukan ke `/login`) | Menampilkan **Koleksi Pribadi (Library Dashboard)** seperti V1 |
| `/discover` | **Publik** — dapat melihat rak, filter *Jelajah Semua*, & mencari anime | **Publik + Personal Overlay** — menampilkan badge status anime yang sudah ada di koleksi |
| `/anime/[mal_id]` | **Publik** — baca metadata, sinopsis, Statistik & Opini Komunitas | **Publik + Editor Pribadi** — tampilkan form *Memory Card* & *Rewatch Control* milik user di atas Opini Komunitas |
| `/u/[username]` | **Publik** — baca profil, statistik, & koleksi non-privat (`is_public = true`) | **Publik + Owner Preview** — jika pemilik membuka profilnya sendiri saat masih privat, tampilkan mode pratinjau |
| `/profile` | **Protected** — redirect ke `/login?next=/profile` | Halaman Edit Profil, Avatar URL, Toggle Profil Publik, & Tombol Bagikan Link |
| `/login` & `/register` | Halaman autentikasi (mendukung query `?next=/path/tujuan`) | Redirect otomatis ke parameter `next` yang valid atau ke `/` |

#### B. Navigasi Adaptif (`Navbar`)
- **Mode Login (Tetap seperti V1):** Logo `Mirulian` (arah ke `/`), menu `Koleksi` (`/`), `Discover` (`/discover`), `Profil` (`/profile`), serta tombol `Keluar`.
  - *Perubahan Logout:* Aksi `signOut` kini mengarahkan user kembali ke **`/discover`** (bukan `/login`).
- **Mode Guest (Baru):**
  - Desktop & Mobile Top Bar: Logo `Mirulian` (arah ke `/discover`), link navigasi `Discover` (`/discover`), serta tombol aksi **`Masuk`** (`/login`) dan **`Daftar`** (`/register`).
  - Mobile Bottom Bar: Tidak perlu ditampilkan untuk Guest (atau cukup bar atas yang bersih) karena Guest hanya memiliki satu menu eksplorasi utama (`Discover`) + tombol `Masuk`/`Daftar` di header, sehingga area baca di layar HP lebih lega. *(Catatan Builder: pastikan padding bawah halaman menyesuaikan agar tidak menyisakan ruang kosong berlebih pada mode Guest).*

#### C. Google OAuth & Alur Redirect Login Kontekstual (`?next=...`)
- **Login & Daftar 1-Klik dengan Google (`supabase.auth.signInWithOAuth`):**
  - Halaman `/login` dan `/register` menyediakan tombol **"Lanjutkan dengan Google"** di samping form Email + Password.
  - Menggunakan *callback handler* `/auth/callback` yang sudah tersedia untuk menukar `code` menjadi sesi aktif (`exchangeCodeForSession`) sekaligus meneruskan `?next=...`.
  - **Zero-Friction Auto-Profile (Tanpa Layar Onboarding Tambahan):** Saat pengguna baru pertama kali masuk via Google, trigger database otomatis membuatkan `username` unik yang valid (`3–24` karakter `[a-z0-9_]`, berasal dari sanitasi prefix email + sufiks pendek unik), menarik **Nama Tampilan** (`full_name`/`name`) serta **Foto Profil** (`avatar_url`/`picture`) dari metadata akun Google, lalu langsung mengarahkan pengguna ke halaman tujuan. Pengguna bebas mengganti `username` tersebut kapan saja lewat `/profile`.
- **Redirect Kontekstual (`?next=...`):**
  - Saat Guest menekan tombol **"Tambah ke Koleksi"** di `/discover` atau **"Masuk untuk Menulis Memory Card"** di `/anime/[mal_id]`, sistem mengarahkan ke `/login?next=<encoded_current_path>`.
  - Baik tombol **Google OAuth** (`redirectTo: ${origin}/auth/callback?next=...`) maupun form **Email + Password**, serta link perpindahan antara `/login` dan `/register`, wajib mempertahankan parameter `?next=...`.
  - Validasi keamanan pada Server Action `signIn`, `signUp`, dan `/auth/callback`: hanya izinkan *relative internal path* yang diawali `"/"` dan **tidak** diawali `"//"` (mencegah *Open Redirect*). Jika tidak ada atau tidak valid, fallback ke `"/"`.

---

### 4.2 Halaman Discover & Katalog Penuh (`/discover`)

Halaman `/discover` memiliki **3 kondisi tampilan** yang saling terhubung mulus:

#### Kondisi 1: Tampilan Awal — Etalase 3 Rak Utama (Default saat tanpa query search & tanpa mode katalog)
Menampilkan *Search Bar* di bagian atas, tombol akses cepat **"Jelajah Semua Anime"**, diikuti **3 rak kategori ringkas** (masing-masing menampilkan 8–12 kartu anime pilihan + tombol *"Lihat Semua →"* yang membuka Kondisi 2 dengan preset urutan terkait):
1. **Sedang Tayang Musim Ini** — sumber: Jikan `GET /v4/seasons/now?sfw=true&limit=12` (fallback AniList: `status: RELEASING, sort: POPULARITY_DESC`).
2. **Terpopuler** — sumber: Jikan `GET /v4/top/anime?filter=bypopularity&sfw=true&limit=12` (fallback AniList: `sort: POPULARITY_DESC`).
3. **Rating Tertinggi** — sumber: Jikan `GET /v4/top/anime?sfw=true&limit=12` (fallback AniList: `sort: SCORE_DESC`).

> **Perlindungan Rate Limit 3 Rak:** Ketiga rak di-*cache* di level server menggunakan Next.js 16 `'use cache'` (durasi revalidasi 3–6 jam). Jumlah 3 rak dipilih sengaja agar dalam kondisi *cold cache* sekalipun tepat berada dalam batas *burst* Jikan (`3 request / detik`). Jika Jikan mengembalikan `429` atau *timeout*, helper otomatis beralih ke AniList GraphQL.

#### Kondisi 2: Mode "Jelajah Semua" (URL-Driven Catalog & Pagination)
Aktif ketika URL memiliki parameter katalog (contoh: `/discover?view=catalog&sort=popularity&genre=...&status=...&type=...&page=1`) atau saat user mengklik **"Jelajah Semua"** / **"Lihat Semua →"**:
- **Kontrol Filter:**
  - **Genre:** Daftar genre anime utama (menggunakan konstanta statis ID genre Jikan/MAL agar tidak membuang 1 request API ekstra).
  - **Status Tayang:** `Semua`, `Sedang Tayang` (`airing`), `Tamat` (`complete`), `Akan Tayang` (`upcoming`).
  - **Format:** `Semua`, `TV` (`tv`), `Movie` (`movie`), `OVA` (`ova`), `ONA` (`ona`), `Special` (`special`).
  - **Urutan:** `Terpopuler` (`order_by=members&sort=desc`), `Skor Tertinggi` (`order_by=score&sort=desc`), `Terbaru` (`order_by=start_date&sort=desc`).
- **Navigasi Halaman:** Pagination berbasis nomor halaman di URL (`?page=1`, `?page=2`, dst., 24 item per halaman) dengan tombol *Sebelumnya* / *Berikutnya* dan indikator halaman aktif, serta tombol *"← Kembali ke Etalase Rak"* untuk mereset filter.

#### Kondisi 3: Pencarian Instan (Client Debounced Search)
- Saat user mengetik di kotak pencarian atas, input di-*debounce* `450ms` di sisi client menembak `searchAnime` (Jikan `/v4/anime?q=...&sfw=true` dengan fallback AniList) seperti perilaku cepat V1.
- Menghapus teks pencarian akan mengembalikan tampilan ke Kondisi 1 (atau Kondisi 2 jika filter katalog sedang aktif).

#### Kartu Anime di `/discover`
- **Klik Poster atau Judul** kini wajib menjadi link `<Link href="/anime/[mal_id]">` agar Guest maupun User bisa membuka detail anime sebelum memutuskan menambah ke koleksi.
- **Metadata Kartu:** Poster, Judul utama (+ subjudul Inggris jika berbeda), Tahun rilis, Format (`TV`/`Movie`), Jumlah Episode, hingga 3 badge Genre, serta info sekunder kecil skor global MAL (`★ 8.7 MAL` dengan gaya teks *muted* kecil, jika tersedia).
- **Tombol Aksi Bawah Kartu:**
  - **User Login (Sudah di Koleksi):** Badge status (`Completed • Rewatch 2x`) + tombol *"Lihat Catatan"* ke `/anime/[mal_id]`.
  - **User Login (Belum di Koleksi):** Tombol *"Tambah ke Koleksi"* (`quickAddAnime` dengan status awal `plan_to_watch`).
  - **Guest:** Tombol *"Tambah ke Koleksi"* yang mengarahkan ke `/login?next=/discover...` (atau `/login?next=/anime/[mal_id]`).

---

### 4.3 Halaman Detail Anime, Statistik, & Opini Komunitas (`/anime/[mal_id]`)

#### A. Aturan Cache Metadata (`AGENTS.md` Rule #2)
1. **Selalu baca tabel `public.animes` di Supabase terlebih dahulu.** Jika baris `mal_id` sudah ada di `public.animes`, **JANGAN** memanggil Jikan API sama sekali.
2. Jika `mal_id` belum ada di `public.animes`:
   - Ambil satu kali lewat `getAnimeById(malId)` (ter-*cache* di server).
   - Jika pengunjung sedang **login (`authenticated`)**, simpan (`upsert`) metadata tersebut ke `public.animes`.
   - Jika pengunjung adalah **Guest (`anon`)**, langsung render hasil metadata dari cache server tanpa menulis ke tabel `public.animes` (menjaga RLS `animes` tetap tertutup dari *insert* anonim).

#### B. Header Informasi & Statistik Komunitas Mirulian
- **Metadata Anime:** Poster, Judul, Judul Inggris, Format (`TV`/`Movie`/`OVA` jika tersedia), Status Tayang, Musim & Tahun Rilis, Total Episode, Genre, dan Sinopsis.
- **Hierarki Rating & Statistik (Filosofi Mirulian):**
  - **Utama — Ringkasan Komunitas Mirulian:** Dihitung dari seluruh `user_entries` publik & non-privat (`profiles.is_public = true` dan `user_entries.is_private = false`) pada `mal_id` tersebut:
    - **Persentase Wajib Rewatch** (dihitung dari entry publik yang sudah menonton/bukan `plan_to_watch`; tampilkan *"Belum ada data rewatch"* jika kosong).
    - **Rata-rata Skor Mirulian** (rata-rata kolom `score` yang tidak `null`, skala `1–10`).
    - **Jumlah Memory Card Publik** (total catatan komunitas yang bisa dibaca).
  - **Sekunder:** Skor global MAL ditampilkan kecil/sekunder (`Skor MAL: 8.7`) sebagai referensi katalog semata, hanya jika data tersedia.

#### C. Bagian Koleksi Pribadi (Tengah Halaman)
- **User Login & Sudah Punya Entry:** Menampilkan `MemoryCardForm` + `RewatchControl` + `DeleteEntryButton`.
  - **Tambahan Form V2 — Toggle Privasi Per-Anime (`is_private`):** Switch **"Sembunyikan dari Publik"** dengan keterangan: *"Catatan dan status anime ini hanya bisa dilihat olehmu, meskipun Profil Publik aktif."*
- **User Login & Belum Punya Entry:** Kartu CTA *"Belum Ada di Koleksimu"* + tombol *"Tambah ke Koleksi"*.
- **Guest (Belum Login):** Kartu CTA bersih *"Punya kenangan atau opini tentang anime ini?"* + tombol **"Masuk untuk Menulis Memory Card"** (`/login?next=/anime/[mal_id]`).

#### D. Bagian "Opini Komunitas" (Bawah Halaman)
- **Kriteria Kelayakan Tampil:**
  1. Pemilik entry memiliki `profiles.is_public = true`, **DAN**
  2. Entry memiliki `user_entries.is_private = false`, **DAN**
  3. Entry **tidak kosong**, yakni memiliki minimal salah satu dari: `opinion_text`, `recap_text`, `verdict`, atau `score` (entry yang sekadar klik *Tambah ke Koleksi / Plan to Watch* tanpa isi apa pun tidak memenuhi syarat agar daftar tetap berkualitas).
- **Sifat Interaksi:** 100% *Read-only* bersih (tanpa *like*, tanpa komentar). Diurutkan berdasarkan `updated_at DESC`. Jika user yang sedang login memiliki entry yang memenuhi syarat publik, kartunya tetap boleh tampil dengan penanda badge kecil `"Catatanmu"`.
- **Isi Kartu Opini Komunitas:**
  - Header penulis: Avatar (`avatar_url` atau inisial) + Nama Tampilan & `@username` (seluruhnya dapat diklik menuju `/u/[username]`) + tanggal pembaruan.
  - Badge ringkasan: Status Tonton, Badge Rewatchability (`Wajib Rewatch` / `Cukup Sekali` / `Skip`), jumlah `Rewatch Nx` (jika `> 0`), Verdict (`Masterpiece`..`Bad`), Skor (`★ X/10`), serta Mood/Vibe Tags.
  - `favorite_arc` (jika diisi).
  - `opinion_text` (*Kesan & Opini*) sebagai teks utama, dan `recap_text` (*Quick Recap*) sebagai bagian pendukung/ringkasan alur.
  - **Proteksi Spoiler Ketat:** Jika penulis menyalakan `is_spoiler_hidden = true`, baik `opinion_text` maupun `recap_text` otomatis di-*blur* secara default dengan tombol per-kartu **"Tampilkan Spoiler"** / **"Sembunyikan"**.

---

### 4.4 Halaman Profil Publik (`/u/[username]`)

#### A. Resolusi Akses & Mode Pratinjau
- Pencarian `username` bersifat *case-insensitive* (dinormalisasi ke huruf kecil seperti aturan validasi `username` V1).
- **Profil Publik Aktif (`is_public = true`):** Dapat diakses siapa saja (Guest maupun User Login).
- **Mode Pratinjau Pemilik (`is_public = false`, tetapi pengunjung adalah pemilik akun tersebut):** Halaman tetap dirender sebagaimana tampilan publiknya (hanya menampilkan entry yang `is_private = false`), disertai *alert banner* di bagian atas:  
  *"Mode Pratinjau Pribadi — Profilmu saat ini masih disetel Privat. Pengunjung lain belum bisa mengakses link ini."* + tombol menuju `/profile`.
- **Profil Privat (diakses orang lain) atau Username Tidak Ada:** Tampilkan halaman status ramah *"Profil Tidak Ditemukan atau Bersifat Privat"* (tidak membedakan antara akun privat vs akun tidak terdaftar demi menjaga privasi pemilik akun privat) + tombol kembali ke `/discover`.

#### B. Header & Statistik Profil Publik
- Menampilkan **Avatar** (`avatar_url` atau inisial nama), **Nama Tampilan**, **`@username`**, **Bio**, serta tombol **"Salin Link Profil"**.
- **3 Kartu Statistik Publik** (dihitung **hanya** dari entry milik user tersebut yang `is_private = false`):
  1. **Anime Selesai (`completed`)**
  2. **Total Rewatch** (akumulasi `rewatch_count`)
  3. **Wajib Rewatch (`must_rewatch`)**

#### C. Koleksi & Dialog Baca Penuh Memory Card
- **Filter & Pencarian Koleksi Publik:** Pengunjung dapat mencari teks lokal serta memfilter koleksi publik `@username` berdasarkan *Watch Status*, *Rewatchability* (`Wajib Rewatch`, dll.), *Mood Tags*, dan urutan (*Terbaru*, *Sering Rewatch*, *Skor Tertinggi*) secara instan di sisi client.
- **Interaksi Klik Kartu Anime di `/u/[username]`:**
  - Mengklik tombol **"Baca Memory Card"** (atau area kartu) membuka **Dialog / Drawer Baca Penuh** langsung di atas halaman `/u/[username]` tanpa memaksa berpindah halaman.
  - **Isi Dialog Baca Penuh:**
    - Info ringkas anime (Poster, Judul, Tahun, Episode).
    - Status, Rewatchability, Verdict, Skor `1–10`, jumlah Rewatch, Tanggal Terakhir Ditonton, dan seluruh Mood Tags.
    - **Arc / Episode Favorit** (`favorite_arc`).
    - **Kesan & Opini** (`opinion_text`) serta **Quick Recap** (`recap_text`) — keduanya mematuhi toggle *blur* `is_spoiler_hidden` milik penulis dengan tombol *"Tampilkan Spoiler"*.
    - **Riwayat Rewatch (`rewatch_logs`):** Daftar tanggal rewatch beserta catatan singkat (`note`) per rewatch milik entry tersebut.
    - Footer Dialog: Tombol **"Buka Halaman Anime →"** yang mengarah ke `/anime/[mal_id]`.

---

### 4.5 Pembaruan Halaman Pengaturan Profil (`/profile`)

1. **Input Foto Profil (`avatar_url`):**
   - Tambah field opsional **URL Foto Profil** (`https://...`, maks 500 karakter, divalidasi dengan `zod`).
   - Dilengkapi pratinjau langsung menggunakan komponen `<UserAvatar>` yang otomatis jatuh ke avatar inisial apabila input dikosongkan atau URL gambar gagal dimuat (`onError`).
2. **Aktivasi Penuh Toggle "Profil Publik":**
   - Hapus badge placeholder `"Coming in V2"`.
   - Tampilkan URL profil publik pengguna (`/u/[username]`) beserta dua tombol praktis: **"Salin Link"** (menyalin URL lengkap ke *clipboard* + notifikasi `sonner`) dan **"Pratinjau Profil"** (membuka `/u/[username]`).

---

## 5. Perubahan Skema Database & RLS (`supabase`)

Perubahan database bersifat *additive* (tidak merusak data V1 yang sudah berjalan):

### 5.1 Tabel `public.user_entries` — Privasi Per-Anime
```sql
alter table public.user_entries
  add column if not exists is_private boolean not null default false;
```

### 5.2 Tabel `public.animes` — Metadata Katalog Tambahan (Nullable)
```sql
alter table public.animes
  add column if not exists format text,
  add column if not exists airing_status text,
  add column if not exists season text,
  add column if not exists mal_score numeric(4,2);
```
> *Catatan Kompatibilitas V1:* Kolom tambahan dibuat `nullable` agar baris cache anime dari V1 tetap valid tanpa perlu memanggil ulang Jikan API pada `/anime/[mal_id]`. Kolom akan terisi otomatis untuk anime baru atau saat `quickAddAnime` melakukan `upsert`.

### 5.3 Pembaruan Kebijakan RLS (Row Level Security)
Kebijakan `SELECT` pada `public.user_entries` dan `public.rewatch_logs` wajib diperketat agar `is_private = false` ditegakkan langsung di level database Postgres:

```sql
-- 1. USER ENTRIES SELECT POLICY
drop policy if exists "Users can view own entries or public profile entries"
  on public.user_entries;

create policy "Users can view own entries or public non-private entries"
  on public.user_entries for select
  using (
    (select auth.uid()) = user_id
    or (
      is_private = false
      and exists (
        select 1 from public.profiles
        where profiles.id = user_entries.user_id
          and profiles.is_public = true
      )
    )
  );

-- 2. REWATCH LOGS SELECT POLICY
drop policy if exists "Users can view own rewatch logs or public profile logs"
  on public.rewatch_logs;

create policy "Users can view own rewatch logs or public non-private entry logs"
  on public.rewatch_logs for select
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1
      from public.user_entries
      join public.profiles on profiles.id = user_entries.user_id
      where user_entries.id = rewatch_logs.entry_id
        and user_entries.is_private = false
        and profiles.is_public = true
    )
  );
```

### 5.4 Indeks Tambahan untuk Performa Query Publik
```sql
create index if not exists idx_profiles_public_username
  on public.profiles (username)
  where is_public = true;

create index if not exists idx_user_entries_public_mal_id
  on public.user_entries (mal_id, updated_at desc)
  where is_private = false;

create index if not exists idx_user_entries_public_user_id
  on public.user_entries (user_id, updated_at desc)
  where is_private = false;
```

### 5.5 Pembaruan Trigger `public.handle_new_user()` untuk Metadata Google OAuth
Memperbarui fungsi trigger pendaftaran agar pengguna Google OAuth otomatis memperoleh `username` valid bebas bentrok, `display_name` asli dari Google, dan `avatar_url` Google:

```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  explicit_username text;
  email_prefix text;
  id_suffix text;
  generated_username text;
  resolved_display_name text;
  raw_avatar text;
  resolved_avatar_url text;
begin
  explicit_username := lower(nullif(trim(new.raw_user_meta_data->>'username'), ''));
  id_suffix := substr(replace(new.id::text, '-', ''), 1, 6);

  if explicit_username is not null then
    generated_username := explicit_username;
  else
    email_prefix := regexp_replace(
      lower(split_part(coalesce(new.email, ''), '@', 1)),
      '[^a-z0-9_]',
      '_',
      'g'
    );
    email_prefix := trim(both '_' from left(email_prefix, 15));
    if length(email_prefix) < 3 then
      email_prefix := 'user';
    end if;
    generated_username := email_prefix || '_' || id_suffix;
  end if;

  resolved_display_name := left(
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'name'), ''),
      generated_username
    ),
    50
  );

  raw_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data->>'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data->>'picture'), '')
  );
  if raw_avatar is not null and raw_avatar like 'https://%' then
    resolved_avatar_url := raw_avatar;
  end if;

  begin
    insert into public.profiles (id, username, display_name, avatar_url)
    values (new.id, generated_username, resolved_display_name, resolved_avatar_url);
  exception
    when unique_violation then
      if explicit_username is not null then
        raise;
      end if;
      generated_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 12);
      insert into public.profiles (id, username, display_name, avatar_url)
      values (new.id, generated_username, resolved_display_name, resolved_avatar_url);
  end;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
```

---

## 6. Catatan Teknis untuk Fase Implementasi (Builder Defaults)

Keputusan teknis detail berikut diserahkan sebagai standar implementasi saat menyusun roadmap `TASKS.md` V2:

1. **Komponen `<UserAvatar>` Aman Tanpa Wildcard `next/image`:** Gunakan elemen `<img>` terproteksi (`referrerPolicy="no-referrer"`, validasi skema `https://` via Zod) dengan *fallback* inisial berbasis state `onError`, sehingga pengguna bebas memakai URL avatar dari domain mana pun (GitHub, Discord, Gravatar, Imgur) tanpa membuka `remotePatterns: hostname: "*"` pada `next.config.ts`.
2. **Revalidasi Cache Halaman Publik:** Setiap Server Action mutasi (`updateMemoryCard`, `incrementRewatch`, `deleteEntry`, `updateProfile`) wajib memanggil `revalidatePath` untuk `/anime/[mal_id]` dan `/u/[username]` terkait (termasuk username lama & baru jika user mengganti `username`) agar perubahan privasi (`is_public` / `is_private`) langsung efektif seketika.
3. **Deduplikasi & Ketahanan API Eksternal:** Seluruh fungsi katalog baru di `src/lib/jikan.ts` (`getSeasonNowAnime`, `getTopAnime`, `browseAnimeCatalog`) wajib mempertahankan deduplikasi `mal_id`, batas `sfw=true`, penanganan error `429 Too Many Requests` yang ramah pengguna, serta *fallback* ke AniList GraphQL.
4. **Konfigurasi Eksternal Google OAuth (Manual Dashboard Step):** Selain kode aplikasi & migrasi SQL, pemilik proyek perlu mengaktifkan provider **Google** pada *Supabase Dashboard → Authentication → Providers → Google* menggunakan *OAuth Client ID & Secret* dari Google Cloud Console (dengan *Authorized Redirect URI* mengarah ke `https://<project-ref>.supabase.co/auth/v1/callback`, serta mendaftarkan URL aplikasi lokal/produksi di *Supabase Auth URL Configuration*).

---

## 7. Usulan Urutan Fase Implementasi V2 (Preview)

1. **Phase 1 — Database Migration & Types:** Migrasi SQL (`is_private`, metadata `animes`, pembaruan RLS, partial indexes, & trigger `handle_new_user` OAuth) serta pembaruan `src/types/database.ts` dan skema Zod di `src/lib/validations.ts`.
2. **Phase 2 — Guest Routing, Google OAuth, Auth Redirect (`?next=`), & Adaptive Navbar:** Pembaruan `src/lib/supabase/middleware.ts`, tombol Google OAuth + `src/actions/auth.ts`, halaman `/login` & `/register`, serta komponen `Navbar` mode Guest vs Login.
3. **Phase 3 — Rich Discover (3 Shelves + Mode "Jelajah Semua"):** Ekstensi helper `src/lib/jikan.ts` dengan Next.js `'use cache'`, tampilan 3 rak awal, filter & pagination URL *Jelajah Semua*, serta integrasi klik detail & *guest add redirect*.
4. **Phase 4 — Public Profile (`/u/[username]`) & Profile Settings (`/profile`):** Komponen `<UserAvatar>`, input `avatar_url` + tombol bagikan link di `/profile`, halaman `/u/[username]` dengan mode pratinjau pemilik, filter koleksi publik, dan Dialog Baca Penuh *Memory Card*.
5. **Phase 5 — Community Stats, Public Opinions (`/anime/[mal_id]`), & Privacy Toggle:** Toggle `is_private` pada `MemoryCardForm`, kartu Statistik Komunitas Mirulian, bagian Opini Komunitas *read-only* ber-proteksi spoiler, serta verifikasi akhir `npm run lint` dan `npx tsc --noEmit`.
