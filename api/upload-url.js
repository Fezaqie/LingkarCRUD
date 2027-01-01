import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { randomUUID } from 'node:crypto'

// POST /api/upload-url
// Browser minta "izin upload" ke sini. Function ini cek login (+ blokir), cek jenis & ukuran file, lalu
// membuat LINK UPLOAD sementara (5 menit) ke Cloudflare R2. File dikirim browser langsung ke R2
// (tidak lewat Vercel), dan kunci rahasia R2 TIDAK PERNAH sampai ke browser.

const MB = 1024 * 1024
// >>> batas ukuran & jenis file yang diizinkan. Ubah di sini kalau mau. <<<
const TYPES = {
  'image/jpeg': { ext: 'jpg', max: 5 * MB },
  'image/png': { ext: 'png', max: 5 * MB },
  'image/webp': { ext: 'webp', max: 5 * MB },
  'image/gif': { ext: 'gif', max: 8 * MB },
  'video/mp4': { ext: 'mp4', max: 30 * MB },
  'video/webm': { ext: 'webm', max: 30 * MB },
  'video/quicktime': { ext: 'mov', max: 30 * MB },
}

const SUPA_URL = () => (process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '')
const SUPA_KEY = () => process.env.VITE_SUPABASE_PUBLISHABLE_KEY || ''

// nama env yang masih kosong di server (hanya NAMA yang ditampilkan, isinya tidak pernah)
function missingEnv() {
  return ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', 'R2_PUBLIC_URL', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY']
    .filter((k) => !String(process.env[k] || '').trim())
}

function makeClient() {
  return new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
    // SDK baru menambahkan checksum otomatis yang bikin upload browser ke R2 gagal; matikan.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  })
}

// siapa pemilik token ini? (ditanyakan ke Supabase; token palsu / kedaluwarsa = null)
async function getUser(token) {
  const r = await fetch(`${SUPA_URL()}/auth/v1/user`, { headers: { apikey: SUPA_KEY(), Authorization: `Bearer ${token}` } })
  if (!r.ok) return null
  const u = await r.json()
  return u && u.id ? u : null
}

// akun sedang diblokir admin? (tabel user_bans dari admin.sql; kalau belum ada / error -> dianggap tidak diblokir)
async function bannedUntil(token, uid) {
  try {
    const now = encodeURIComponent(new Date().toISOString())
    const q = `user_bans?select=banned_until&user_id=eq.${uid}&lifted_at=is.null&banned_until=gt.${now}&order=banned_until.desc&limit=1`
    const r = await fetch(`${SUPA_URL()}/rest/v1/${q}`, { headers: { apikey: SUPA_KEY(), Authorization: `Bearer ${token}` } })
    if (!r.ok) return null
    const rows = await r.json()
    return Array.isArray(rows) && rows[0] ? rows[0].banned_until : null
  } catch {
    return null
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST.' })
  const missing = missingEnv()
  if (missing.length) return res.status(500).json({ error: `Upload belum dikonfigurasi di server. Env yang kosong: ${missing.join(', ')}.` })

  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!token) return res.status(401).json({ error: 'Masuk dulu untuk upload.' })

  let body = req.body
  try {
    if (typeof body === 'string') body = JSON.parse(body)
  } catch {
    body = null
  }
  const type = String(body?.type || '')
  const size = Number(body?.size)
  const rule = TYPES[type]
  if (!rule) return res.status(400).json({ error: 'Jenis file tidak didukung. Pakai JPG, PNG, WebP, GIF, MP4, WebM, atau MOV.' })
  if (!Number.isInteger(size) || size <= 0) return res.status(400).json({ error: 'Ukuran file tidak valid.' })
  if (size > rule.max) return res.status(413).json({ error: `File terlalu besar. Maksimal ${Math.round(rule.max / MB)} MB untuk jenis ini.` })

  try {
    const user = await getUser(token)
    if (!user) return res.status(401).json({ error: 'Sesi tidak valid. Coba masuk ulang.' })
    const until = await bannedUntil(token, user.id)
    if (until) return res.status(403).json({ error: 'Akun kamu sedang diblokir, tidak bisa upload.' })

    // nama file dibuat SERVER, bukan dari nama asli file (cegah tabrakan nama & trik path)
    const folder = type.startsWith('video/') ? 'video' : 'foto' // folder otomatis terbentuk di R2, tanpa spasi
    const key = `${folder}/${user.id}/${Date.now()}-${randomUUID()}.${rule.ext}`
    const uploadUrl = await getSignedUrl(
      makeClient(),
      new PutObjectCommand({ Bucket: process.env.R2_BUCKET, Key: key, ContentType: type, ContentLength: size }),
      { expiresIn: 300, signableHeaders: new Set(['content-type', 'content-length']) },
    )
    const publicUrl = `${process.env.R2_PUBLIC_URL.replace(/\/$/, '')}/${key}`
    return res.status(200).json({ uploadUrl, publicUrl, headers: { 'Content-Type': type } })
  } catch {
    return res.status(503).json({ error: 'Layanan upload sedang sibuk, coba lagi sebentar.' })
  }
}