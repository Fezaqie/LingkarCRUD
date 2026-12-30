import AuthChoice from '../components/AuthChoice'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Register() {
  const nav = useNavigate()
  const [f, setF] = useState({ username: '', fullName: '', email: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErr('')
    const username = f.username.trim().toLowerCase()
    const email = f.email.trim()
    if (!/^[a-z0-9_]{3,20}$/.test(username)) return setErr('Username 3-20 karakter: huruf kecil, angka, underscore.')
    if (f.password.length < 8) return setErr('Password minimal 8 karakter.')

    setBusy(true)
    // cek username dulu supaya errornya ramah (aturan unik tetap dijaga database)
    const { data: taken } = await supabase.from('profiles').select('id').eq('username', username).maybeSingle()
    if (taken) {
      setBusy(false)
      return setErr('Username sudah dipakai.')
    }

    // "data" di options = isian tambahan; diterima trigger handle_new_user buat bikin profil
    const { data, error } = await supabase.auth.signUp({
      email,
      password: f.password,
      options: { data: { username, full_name: f.fullName.trim() } },
    })
    setBusy(false)
    if (error) return setErr(error.message)
    // email yang sudah terdaftar tidak dikasih error (anti-intip), tapi identities-nya kosong
    if (data.user?.identities?.length === 0) return setErr('Email sudah terdaftar. Silakan login.')
    if (data.session) return nav('/') // kalau "Confirm email" dimatiin di Supabase, langsung masuk
    nav('/verify', { state: { email } })
  }

  return (
    <form className="card auth" onSubmit={submit}>
      <h1>Daftar Lingkar</h1>
      <AuthChoice>
        <label>Nama lengkap<input value={f.fullName} onChange={set('fullName')} required /></label>
        <label>Username<input value={f.username} onChange={set('username')} placeholder="huruf_kecil_123" required /></label>
        <label>Email (Gmail)<input type="email" value={f.email} onChange={set('email')} required /></label>
        <label>Password<input type="password" value={f.password} onChange={set('password')} placeholder="min. 8 karakter" required /></label>
        {err && <p className="err">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Memproses...' : 'Daftar & kirim kode'}</button>
      </AuthChoice>
      <p className="muted small center">Sudah punya akun? <Link to="/login">Masuk</Link></p>
    </form>
  )
}
