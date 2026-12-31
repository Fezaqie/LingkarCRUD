import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useIsAdmin } from '../lib/useIsAdmin'
import { useMeta } from '../lib/useMeta'
import Loader from '../components/Loader'
import AdminUsers from '../components/admin/AdminUsers'
import AdminPosts from '../components/admin/AdminPosts'
import AdminLog from '../components/admin/AdminLog'
import '../admin.css'

type Tab = 'users' | 'posts' | 'log'

// Halaman /admin. Berdiri sendiri (tanpa navbar biasa) dengan formulir masuk sendiri.
// Akun admin TIDAK bisa didaftarkan dari aplikasi: dibuat di dashboard Supabase lalu dimasukkan ke tabel "admins".
function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErr('')
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) setErr(error.code === 'invalid_credentials' ? 'Email atau password salah.' : error.message)
  }

  return (
    <form className="card auth admin-login" onSubmit={submit}>
      <h1>Masuk admin</h1>
      <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
      <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Masuk...' : 'Masuk'}</button>
      <p className="muted small center"><Link to="/">Kembali ke Lingkar</Link></p>
    </form>
  )
}

export default function Admin() {
  const { user, loading } = useAuth()
  const admin = useIsAdmin()
  const [tab, setTab] = useState<Tab>('users')
  const [postUser, setPostUser] = useState<{ id: string; username: string } | null>(null)
  useMeta({ title: 'Panel admin — Lingkar', path: '/admin', noindex: true })

  if (loading) return <Loader />
  if (!user) return <AdminLogin />
  if (admin === null) return <Loader />
  if (!admin)
    return (
      <div className="card auth admin-login">
        <h1>Bukan akun admin</h1>
        <p className="muted">Akun yang sedang masuk tidak punya akses ke panel admin.</p>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Keluar dan masuk sebagai admin</button>
        <Link className="btn ghost center" to="/">Kembali ke Lingkar</Link>
      </div>
    )

  return (
    <>
      <header className="admin-bar">
        <h1>Panel Admin</h1>
        <div className="admin-actions">
          <Link className="btn ghost sm" to="/">Ke Lingkar</Link>
          <button className="btn ghost sm" onClick={() => supabase.auth.signOut()}>Keluar</button>
        </div>
      </header>
      <main className="wrap admin-wrap">
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'users'} className={tab === 'users' ? 'tab on' : 'tab'} onClick={() => setTab('users')}>Pengguna</button>
          <button role="tab" aria-selected={tab === 'posts'} className={tab === 'posts' ? 'tab on' : 'tab'} onClick={() => setTab('posts')}>Postingan</button>
          <button role="tab" aria-selected={tab === 'log'} className={tab === 'log' ? 'tab on' : 'tab'} onClick={() => setTab('log')}>Log aksi</button>
        </div>
        {tab === 'users' && (
          <AdminUsers onShowPosts={(u) => { setPostUser(u); setTab('posts') }} />
        )}
        {tab === 'posts' && <AdminPosts userFilter={postUser} onClearUser={() => setPostUser(null)} />}
        {tab === 'log' && <AdminLog />}
      </main>
    </>
  )
}
