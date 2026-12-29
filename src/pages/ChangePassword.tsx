import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useMeta } from '../lib/useMeta'

// Halaman /password (wajib login; dipasang di dalam <RequireAuth /> di App.tsx)
export default function ChangePassword() {
  const { user } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  useMeta({ title: 'Ganti password — Lingkar', path: '/password', noindex: true })

  async function submit(e: FormEvent) {
    e.preventDefault()
    setMsg('')
    setErr('')
    if (!user?.email) return setErr('Akun ini tidak punya email, jadi password tidak bisa diganti dari sini.')
    if (next.length < 8) return setErr('Password baru minimal 8 karakter.')
    if (next !== again) return setErr('Konfirmasi password baru tidak sama.')
    if (next === current) return setErr('Password baru harus berbeda dari password saat ini.')

    setBusy(true)
    // 1) pastikan yang mengganti benar-benar pemilik akun: cek password saat ini
    const { error: e1 } = await supabase.auth.signInWithPassword({ email: user.email, password: current })
    if (e1) {
      setBusy(false)
      return setErr(/invalid login credentials/i.test(e1.message) ? 'Password saat ini salah.' : e1.message)
    }
    // 2) baru ganti ke password yang baru
    const { error: e2 } = await supabase.auth.updateUser({ password: next })
    setBusy(false)
    if (e2) return setErr(e2.message)
    setCurrent('')
    setNext('')
    setAgain('')
    setMsg('Password berhasil diganti.')
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Ganti password</h2>
      <label>Password saat ini
        <input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
      </label>
      <label>Password baru
        <input type="password" autoComplete="new-password" minLength={8} value={next} onChange={(e) => setNext(e.target.value)} required />
      </label>
      <label>Ulangi password baru
        <input type="password" autoComplete="new-password" minLength={8} value={again} onChange={(e) => setAgain(e.target.value)} required />
      </label>
      <p className="muted small">Minimal 8 karakter.</p>
      {err && <p className="err">{err}</p>}
      {msg && <p className="ok">{msg}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Menyimpan...' : 'Ganti password'}</button>
    </form>
  )
}
