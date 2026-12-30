import { useState, type ReactNode } from 'react'
import { FcGoogle } from 'react-icons/fc'
import { supabase } from '../lib/supabase'
import '../authchoice.css'

// Pilihan masuk/daftar: Google, atau Email (form-nya baru muncul setelah tombol diklik)
export default function AuthChoice({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState(false)
  const [err, setErr] = useState('')

  async function google() {
    setErr('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) setErr(error.message)
  }

  return (
    <>
      <button type="button" className="google-btn" onClick={google}>
        <FcGoogle size={22} aria-hidden="true" />
        Lanjut dengan Google
      </button>
      {err && <p className="err">{err}</p>}
      <div className="or">ATAU</div>
      {email ? children : (
        <button type="button" className="btn auth-wide" onClick={() => setEmail(true)}>Lanjut dengan Email</button>
      )}
    </>
  )
}
