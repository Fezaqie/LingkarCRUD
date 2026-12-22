# Lingkar — belajar CRUD + login + OTP (React + Supabase)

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
6. **Authentication → URL Configuration**: Site URL = `http://localhost:5173` (nanti ganti ke link Vercel, dan tambahkan di Redirect URLs).

## 3. Deploy ke Vercel
Zip proyek (tanpa `node_modules`, `dist`, `.env`) → vercel.com/drop. Di Vercel → Settings → Environment Variables,
isi dua variabel `VITE_...` yang sama dengan `.env`, lalu deploy ulang. `vercel.json` sudah mengatur agar halaman
seperti `/login` dan `/post/12` tidak 404 saat di-refresh atau dibuka lewat link.

Live: **https://lingkar-sosmed.vercel.app**

## Struktur
- `public/lingkarlogo.webp` — logo Lingkar
- `supabase/` — `schema.sql` (instalasi baru) + file migrasi + template email OTP
- `src/lib/supabase.ts` — koneksi, tipe data, `POST_SELECT`, `fetchFullContent`
- `src/context/AuthContext.tsx` — siapa yang login (dibaca semua halaman)
- `src/components/Guards.tsx` — penjaga halaman (wajib login / khusus tamu)
- `src/pages/` — Home (feed CRUD), Register, Verify (OTP), Login, Profile
