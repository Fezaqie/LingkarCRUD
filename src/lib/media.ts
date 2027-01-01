import { supabase } from './supabase'

const MB = 1024 * 1024
export const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime'
// cermin batas di api/upload-url.js (supaya pesan error muncul cepat tanpa menunggu server)
const MAX: Record<string, number> = {
  'image/jpeg': 5 * MB, 'image/png': 5 * MB, 'image/webp': 5 * MB, 'image/gif': 8 * MB,
  'video/mp4': 30 * MB, 'video/webm': 30 * MB, 'video/quicktime': 30 * MB,
}

// link yang berakhiran .mp4 / .webm / .mov dianggap video (ini yang dipakai PostCard untuk memilih <video> atau <img>)
export const isVideoUrl = (u: string) => /\.(mp4|webm|mov|m4v)(?:[?#].*)?$/i.test(u)

export function checkFile(f: File, maxOverride?: number): string {
  if (!MAX[f.type]) return 'Jenis file tidak didukung. Pakai JPG, PNG, WebP, GIF, MP4, WebM, atau MOV.'
  if (f.size === 0) return 'File kosong.'
  const max = maxOverride ?? MAX[f.type]
  if (f.size > max) return `File terlalu besar (${(f.size / MB).toFixed(1)} MB). Maksimal ${max / MB} MB untuk jenis ini.`
  return ''
}

// Foto: kecilkan (maks 2048 px) dan simpan ulang lewat canvas. Efek sampingnya bagus:
//  - data EXIF (termasuk LOKASI GPS dari kamera HP) ikut terbuang, jadi privasi pengguna aman
//  - ukuran file jauh lebih kecil, hemat kuota penyimpanan R2
// GIF dibiarkan apa adanya (kalau dire-encode, animasinya hilang). Video tidak diproses.
async function prepareImage(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file
  try {
    const bmp = await createImageBitmap(file) // otomatis memutar sesuai orientasi EXIF
    const scale = Math.min(1, 2048 / Math.max(bmp.width, bmp.height))
    const w = Math.max(1, Math.round(bmp.width * scale))
    const h = Math.max(1, Math.round(bmp.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d')?.drawImage(bmp, 0, 0, w, h)
    bmp.close()
    const blob: Blob | null = await new Promise((ok) => canvas.toBlob(ok, file.type, 0.85))
    if (!blob || blob.type !== file.type) return file // browser tidak bisa menyimpan format ini -> pakai file asli
    if (file.type !== 'image/jpeg' && blob.size >= file.size) return file // PNG/WebP yang malah membesar: pakai aslinya
    const ext = file.type === 'image/jpeg' ? 'jpg' : file.type.slice(6)
    return new File([blob], `foto.${ext}`, { type: file.type })
  } catch {
    return file
  }
}

// Alur: minta izin ke /api/upload-url -> kirim file langsung ke R2 -> kembalikan link publiknya.
export async function uploadMedia(original: File, onProgress: (pct: number) => void): Promise<string> {
  const raw = /^image\/(jpeg|png|webp)$/.test(original.type) // foto akan dikecilkan, jadi ukuran mentahnya longgar
  const first = checkFile(original, raw ? 40 * MB : undefined)
  if (first) throw new Error(first)
  const file = await prepareImage(original)
  const second = checkFile(file)
  if (second) throw new Error(second)

  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Masuk dulu untuk upload.')

  let r: Response
  try {
    r = await fetch('/api/upload-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ type: file.type, size: file.size }),
    })
  } catch {
    throw new Error('Tidak bisa menghubungi server. Cek koneksi internet.')
  }
  const info = (await r.json().catch(() => null)) as { uploadUrl?: string; publicUrl?: string; error?: string } | null
  if (!info) throw new Error('Endpoint upload tidak ditemukan. Fitur ini hanya jalan di Vercel (atau lewat "vercel dev"), bukan di "npm run dev".')
  if (!r.ok || !info.uploadUrl || !info.publicUrl) throw new Error(info.error || 'Gagal menyiapkan upload.')

  const uploadUrl = info.uploadUrl
  await new Promise<void>((resolve, reject) => {
    const x = new XMLHttpRequest() // XHR dipakai (bukan fetch) karena bisa melaporkan progres upload
    x.open('PUT', uploadUrl)
    x.setRequestHeader('Content-Type', file.type)
    x.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100))
    }
    x.onload = () => (x.status >= 200 && x.status < 300 ? resolve() : reject(new Error(`Upload ditolak R2 (kode ${x.status}). Cek pengaturan CORS bucket.`)))
    x.onerror = () => reject(new Error('Upload gagal. Cek koneksi internet, atau pengaturan CORS bucket R2.'))
    x.send(file)
  })
  return info.publicUrl
}