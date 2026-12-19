import { Link } from 'react-router-dom'

// Jendela "masuk dulu ya". Dipanggil saat tamu mencoba aksi yang butuh akun (like, komentar, posting)
export default function LoginPrompt({ action, onClose }: { action: string; onClose: () => void }) {
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="card modal" onClick={(e) => e.stopPropagation()}>
        <h2>Masuk dulu ya</h2>
        <p className="muted">Kamu perlu akun untuk {action}.</p>
        <div className="row">
          <Link to="/login" className="btn">Masuk</Link>
          <Link to="/register" className="btn ghost">Daftar</Link>
          <button className="btn ghost" onClick={onClose}>Nanti</button>
        </div>
      </div>
    </div>
  )
}