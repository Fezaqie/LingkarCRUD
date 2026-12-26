import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Navbar from './Navbar'
import { useMeta } from '../lib/useMeta'

// Kerangka halaman PUBLIK: navbar nempel di atas, isi halaman di bawahnya. Tanpa pengecekan login.
export function Layout() {
  return (
    <>
      <Navbar />
      <main className="wrap">
        <Outlet />
      </main>
    </>
  )
}

// Penjaga halaman yang WAJIB login (contoh: ubah profil). Belum login -> ke /login
export function RequireAuth() {
  const { user, loading } = useAuth()
  useMeta({ title: 'Profil saya — Lingkar', path: '/profile', noindex: true })
  if (loading) return <p className="center muted">Memuat...</p>
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

// Penjaga halaman tamu (login/register). Sudah login -> dilempar ke beranda
export function GuestOnly() {
  const { user, loading } = useAuth()
  useMeta({ title: 'Masuk atau daftar — Lingkar', path: '/login', noindex: true })
  if (loading) return <p className="center muted">Memuat...</p>
  if (user) return <Navigate to="/" replace />
  return <Outlet />
}