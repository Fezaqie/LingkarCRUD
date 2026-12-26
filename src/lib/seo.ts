// Alamat resmi situs. Bisa diganti lewat env VITE_SITE_URL (misal kalau nanti pakai domain sendiri).
export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? 'https://lingkar-sosmed.vercel.app').replace(/\/$/, '')
export const DEFAULT_TITLE = 'Lingkar — sosmed mini untuk berbagi cerita'
export const DEFAULT_DESC = 'Lingkar adalah sosmed mini: bagikan cerita, foto dan GIF, ikuti teman, dan saling berkomentar.'
export const DEFAULT_IMAGE = `${SITE_URL}/lingkarlogo.webp`

// ringkas teks jadi satu baris pendek (untuk judul / deskripsi)
export function excerpt(text: string, max = 155): string {
  const t = text.replace(/\s+/g, ' ').trim()
  const chars = Array.from(t)
  return chars.length > max ? chars.slice(0, max - 1).join('').trimEnd() + '…' : t
}