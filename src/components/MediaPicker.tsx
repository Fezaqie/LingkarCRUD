import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import VideoPlayer from './VideoPlayer'
import { ACCEPT, isVideoUrl, uploadMedia } from '../lib/media'
import '../upload.css'

type Props = {
  value: string // link media yang dipakai form (diisi otomatis setelah upload selesai)
  onChange: (url: string) => void
  onError: (msg: string) => void
  onBusy: (busy: boolean) => void // true selama upload berjalan (tombol Posting dikunci)
  children?: ReactNode // kolom tempel link: disembunyikan saat upload / pratinjau upload tampil
}

// Tombol "Foto / Video" + progres + pratinjau. Hasil upload = satu link yang dimasukkan ke onChange.
export default function MediaPicker({ value, onChange, onError, onBusy, children }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [pct, setPct] = useState<number | null>(null) // null = tidak sedang upload
  const [uploaded, setUploaded] = useState('') // link hasil upload barusan (untuk pratinjau)

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // supaya file yang sama bisa dipilih lagi
    if (!file) return
    onError('')
    setPct(0)
    onBusy(true)
    try {
      const url = await uploadMedia(file, setPct)
      setUploaded(url)
      onChange(url)
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Upload gagal.')
    } finally {
      setPct(null)
      onBusy(false)
    }
  }

  const busy = pct !== null
  const showPreview = !busy && uploaded !== '' && value === uploaded
  return (
    <div className="media-picker">
      <input ref={input} type="file" accept={ACCEPT} hidden onChange={pick} />
      <button type="button" className="media-btn" disabled={busy} onClick={() => input.current?.click()}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <circle cx="9" cy="10" r="1.7" />
          <path d="m21 16-5-5-8 8" />
        </svg>
        {busy ? `Mengunggah ${pct}%` : 'Foto / Video'}
      </button>
      {busy && <div className="media-bar" role="progressbar" aria-valuenow={pct ?? 0} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${pct}%` }} /></div>}
      {showPreview && (
        <div className="media-preview">
          {isVideoUrl(uploaded) ? (
            <VideoPlayer key={uploaded} src={uploaded} className="w-[480px] max-w-full" />
          ) : (
            <img src={uploaded} alt="Pratinjau media" referrerPolicy="no-referrer" />
          )}
          <button type="button" className="media-btn" onClick={() => { setUploaded(''); onChange('') }}>Hapus media</button>
        </div>
      )}
      {!busy && !showPreview && children}
    </div>
  )
}
