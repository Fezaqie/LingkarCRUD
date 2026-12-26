// Fungsi bantu untuk api/meta.js dan api/sitemap.js. Awalan "_" = bukan endpoint, cuma file pendukung.

export const SITE_URL = (process.env.VITE_SITE_URL || 'https://lingkar-sosmed.vercel.app').replace(/\/$/, '')
export const DEFAULT_IMAGE = `${SITE_URL}/lingkarlogo.webp`

// bikin teks aman dipasang di dalam atribut / isi HTML (cegah XSS)
export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

// ringkas teks: rapikan spasi/baris baru, potong di batas, tambah …
export function excerpt(text, max = 155) {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim()
  const chars = Array.from(t) // per karakter utuh, emoji tidak terbelah
  return chars.length > max ? chars.slice(0, max - 1).join('').trimEnd() + '…' : t
}

// JSON-LD ditaruh di dalam <script>, jadi "<" harus di-escape supaya tidak bisa menutup script
export function jsonLd(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`
}

export const isHttpUrl = (u) => /^https?:\/\/\S+$/i.test(String(u ?? ''))

// ambil data dari Supabase (REST). Hanya data publik, memakai publishable key.
export async function supa(path, extraHeaders = {}) {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw new Error('env VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY belum diisi di Vercel')
  const res = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key, ...extraHeaders } })
  if (!res.ok) throw new Error(`Supabase ${res.status}`)
  return res
}

// kumpulan tag <head> untuk satu halaman
export function seoBlock(m) {
  const img = m.image || DEFAULT_IMAGE
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<link rel="canonical" href="${esc(m.url)}" />`,
    `<meta name="robots" content="${m.noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large'}" />`,
    `<meta property="og:site_name" content="Lingkar" />`,
    `<meta property="og:locale" content="id_ID" />`,
    `<meta property="og:type" content="${esc(m.ogType || 'website')}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${esc(m.url)}" />`,
    `<meta property="og:image" content="${esc(img)}" />`,
    `<meta name="twitter:card" content="${m.image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<meta name="twitter:image" content="${esc(img)}" />`,
    m.ld ? jsonLd(m.ld) : '',
  ].filter(Boolean).join('\n  ')
}

// ambil index.html hasil build (kerangka aplikasi). Disimpan sebentar di memori supaya cepat.
let shellCache = { at: 0, html: '', origin: '' }
export async function getShell(origin) {
  if (shellCache.html && shellCache.origin === origin && Date.now() - shellCache.at < 60_000) return shellCache.html
  const res = await fetch(`${origin}/index.html`)
  if (!res.ok) throw new Error(`index.html ${res.status}`)
  const html = await res.text()
  shellCache = { at: Date.now(), html, origin }
  return html
}

// ganti blok <!--seo:start-->…<!--seo:end--> di index.html dengan tag khusus halaman ini
export function injectSeo(shell, block) {
  const marker = /<!--seo:start-->[\s\S]*?<!--seo:end-->/
  const wrapped = `<!--seo:start-->\n  ${block}\n  <!--seo:end-->`
  return marker.test(shell) ? shell.replace(marker, () => wrapped) : shell.replace('</head>', () => `${wrapped}\n</head>`)
}