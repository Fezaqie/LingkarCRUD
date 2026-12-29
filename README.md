<p align="center">
  <img src="public/lingkarlogo.webp" alt="Logo Lingkar" width="120" />
</p>

<h1 align="center">Lingkar</h1>

<p align="center">
  Sosmed mini ala Facebook untuk belajar CRUD, login, dan OTP.<br />
  React + Vite + TypeScript + Supabase
</p>

<p align="center">
  🌐 <b>Website:</b> <a href="https://lingkar-sosmed.vercel.app">lingkar-sosmed.vercel.app</a>
</p>

---

## Fitur
- Daftar dan masuk dengan **kode OTP lewat email** (Gmail SMTP)
- Beranda publik, tamu cuma ditahan saat mau like atau komentar
- Postingan teks dan/atau gambar/GIF lewat link (tanpa memakai storage), batas **20.000 karakter**
- "Lihat selengkapnya" bertahap: 400 → 800 → 1.600 karakter, dan seterusnya
- Like, komentar, edit dan hapus punya sendiri
- Profil publik `/u/:username` dan link postingan `/post/:id` yang bisa dibagikan
- **Follow / unfollow** (tombol + Ikuti), daftar pengikut dan mengikuti di profil, penanda "saling mengikuti"
- Ikon minimalis (suka, komentar, bagikan) tanpa border
- **Pencarian** di navbar: kata/kalimat di postingan, `@nama` untuk orang, `#tag` untuk topik. `#tag` di teks postingan otomatis jadi link
- **SEO:** judul + deskripsi per halaman, pratinjau link (WhatsApp/Telegram/Google), `robots.txt`, `sitemap.xml` otomatis

## 1. Jalankan lokal
```powershell
npm install
copy .env.example .env      # lalu isi URL + publishable key
npm run dev
```
Buka `http://localhost:5173`.

## 2. Konfigurasi Supabase (urut)
1. **SQL Editor** → lihat bagian *Database* di bawah.
2. **Project Settings → API**: salin *Project URL* dan *Publishable key* ke `.env`.
   Jangan pernah pakai secret / service_role key di proyek ini.
3. **Authentication → Providers → Email**: Enable, dan **Confirm email = ON**. Min. password length = 8.
4. **Authentication → Email Templates → Confirm signup**: tempel `supabase/email-template-confirm-signup.html`
   (kuncinya `{{ .Token }}` — inilah yang bikin email berisi KODE OTP, bukan link).
5. **SMTP Gmail** (Authentication → Emails → SMTP Settings → Enable custom SMTP):
   - Host `smtp.gmail.com`, Port `465`
   - Username = alamat Gmail pengirim, Sender email = Gmail yang sama
   - Password = **App Password** (Akun Google → Keamanan → aktifkan Verifikasi 2 Langkah → Sandi aplikasi). Bukan password Gmail biasa.
   - Tanpa SMTP sendiri, email bawaan Supabase hanya mau kirim ke anggota tim proyek dan sangat dibatasi.
6. **Authentication → URL Configuration**:
   - Site URL = `https://lingkar-sosmed.vercel.app` (saat ngoding lokal boleh `http://localhost:5173`)
   - Redirect URLs: tambahkan `https://lingkar-sosmed.vercel.app/**` dan `http://localhost:5173/**`

## Database
**Instalasi baru:** jalankan `supabase/schema.sql` saja, sekali (sudah mencakup semua di bawah).

**Database yang sudah ada:** jalankan file berikut **berurutan, masing-masing sekali** (lewati yang sudah pernah dijalankan):

| # | File | Fungsi |
|---|---|---|
| 1 | `add-image-url.sql` | kolom `image_url` di postingan |
| 2 | `allow-image-only.sql` | boleh posting gambar tanpa teks |
| 3 | `comments-and-public-home.sql` | tabel komentar + beranda publik untuk tamu |
| 4 | `raise-post-limit.sql` | batas postingan 500 → 20.000 karakter |
| 5 | `post-preview.sql` | kolom virtual `content_preview` agar feed ringan |
| 6 | `follows.sql` | tabel follower / following |
| 7 | `search.sql` | indeks pencarian + tabel `post_tags` (diisi otomatis dari #tag) |

> Jangan jalankan `schema.sql` di database yang sudah berisi data.
> Peringatan "destructive operations" di Supabase untuk file-file ini aman: klik **Run**.

## 3. Deploy ke Vercel
Zip proyek (tanpa `node_modules`, `dist`, `.env`) → vercel.com/drop. Di Vercel → Settings → Environment Variables,
isi dua variabel `VITE_...` yang sama dengan `.env`, lalu deploy ulang. `vercel.json` sudah mengatur agar halaman
seperti `/login` dan `/post/12` tidak 404 saat di-refresh atau dibuka lewat link.

Live: **https://lingkar-sosmed.vercel.app**

## SEO
- `index.html` — tag dasar (judul, deskripsi, Open Graph, JSON-LD). Blok `<!--seo:start-->…<!--seo:end-->` jangan dihapus.
- `api/meta.js` — dipanggil untuk `/post/:id` dan `/u/:username`; mengganti tag `<head>` sesuai isi postingan/profil.
- `api/sitemap.js` — `/sitemap.xml` berisi beranda, profil, dan postingan (maks. 2000 per jenis).
- `public/robots.txt` — halaman login/daftar/profil pribadi tidak di-index.
- `src/lib/useMeta.ts` — ganti judul tab + tag saat pindah halaman.
- Butuh env `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` di Vercel (sudah dipakai aplikasi). Domain sendiri? Isi `VITE_SITE_URL`.
- Setelah deploy: daftarkan `https://lingkar-sosmed.vercel.app/sitemap.xml` di Google Search Console.

## Struktur
- `public/lingkarlogo.webp` — logo Lingkar
- `supabase/` — `schema.sql` (instalasi baru) + file migrasi + template email OTP
- `src/lib/supabase.ts` — koneksi, tipe data, `POST_SELECT`, `fetchFullContent`
- `src/context/AuthContext.tsx` — siapa yang login (dibaca semua halaman)
- `src/context/FollowContext.tsx` — siapa yang gue ikuti / mengikuti gue (dibaca semua tombol Ikuti)
- `src/components/`
  - `Guards.tsx` — kerangka halaman + penjaga (wajib login / khusus tamu)
  - `Navbar.tsx`, `Avatar.tsx`, `LoginPrompt.tsx`
  - `PostCard.tsx` — kartu postingan (like, komentar, bagikan, edit, hapus, tombol ikuti)
  - `FollowButton.tsx`, `PeopleList.tsx`, `Icons.tsx` — tombol ikuti, daftar orang, ikon SVG
  - `CommentSection.tsx` — komentar di dalam kartu
  - `ExpandableText.tsx` — teks panjang "Lihat selengkapnya" (+ #tag jadi link)
- `src/lib/tags.ts` — pemecah teks jadi potongan biasa + #tag (aturannya sama dengan `search.sql`)
- `src/pages/` — Home, PostPage, UserProfile, Search, Profile, Register, Verify (OTP), Login

## Rencana berikutnya
Feed acak berbobot waktu, chat pribadi, notifikasi, balas komentar, logo dan tema baru
(yang lama tetap ada sebagai *legacy*), ikon tautan sosmed di profil + pengaturan, musik di kartu postingan (beta).