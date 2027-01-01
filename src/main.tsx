import { createRoot } from 'react-dom/client'
import './style.css'
import './theme.css'
import './tailwind.css'
import App from './App'
import { configured } from './lib/supabase'

// kalau .env belum diisi, tampilkan petunjuk (bukan layar putih)
function SetupNotice() {
  return (
    <div className="card auth">
      <h1>Belum terhubung ke Supabase</h1>
      <p>Bikin file <code>.env</code> (salin dari <code>.env.example</code>), isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>, lalu jalankan ulang <code>npm run dev</code>.</p>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(configured ? <App /> : <SetupNotice />)