import { SITE_URL, DEFAULT_IMAGE, excerpt, isHttpUrl, supa, seoBlock, getShell, injectSeo } from './lib.js'

// Dipanggil Vercel untuk /post/:id dan /u/:username (lihat vercel.json).
// Isinya = index.html aplikasi yang SAMA, tapi tag <head>-nya diganti sesuai postingan / profil.
// Jadi pengguna tetap dapat aplikasinya, sedangkan WhatsApp / Telegram / Google langsung melihat judul + deskripsi yang benar.

async function postMeta(id) {
  if (!/^\d{1,18}$/.test(id)) return null
  const sel = 'id,content_preview,content_length,image_url,created_at,updated_at,profiles!posts_user_id_fkey(username,full_name)'
  const rows = await (await supa(`posts?select=${sel}&id=eq.${id}`)).json()
  const p = rows[0]
  if (!p) return null
  const who = p.profiles?.full_name || p.profiles?.username || 'Pengguna'
  const text = p.content_preview || ''
  const url = `${SITE_URL}/post/${p.id}`
  const image = isHttpUrl(p.image_url) && !/\.(mp4|webm|mov|m4v)(?:[?#].*)?$/i.test(p.image_url) ? p.image_url : null // link video bukan gambar pratinjau
  return {
    title: text ? `${who} di Lingkar: ${excerpt(text, 60)}` : `Postingan ${who} di Lingkar`,
    description: excerpt(text, 155) || `Postingan dari @${p.profiles?.username ?? 'pengguna'} di Lingkar.`,
    url, image, ogType: 'article',
    ld: {
      '@context': 'https://schema.org', '@type': 'SocialMediaPosting', '@id': url, url,
      headline: excerpt(text, 100) || `Postingan ${who}`,
      text, datePublished: p.created_at, dateModified: p.updated_at,
      author: { '@type': 'Person', name: who, url: p.profiles ? `${SITE_URL}/u/${p.profiles.username}` : undefined },
      image: image || undefined, inLanguage: 'id',
    },
  }
}

async function userMeta(username) {
  if (!/^[a-z0-9_]{3,20}$/i.test(username)) return null
  const u = username.toLowerCase()
  const rows = await (await supa(`profiles?select=id,username,full_name,bio,avatar_url&username=eq.${u}`)).json()
  const p = rows[0]
  if (!p) return null
  const who = p.full_name || p.username
  const url = `${SITE_URL}/u/${p.username}`
  const image = isHttpUrl(p.avatar_url) ? p.avatar_url : null
  return {
    title: `${who} (@${p.username}) — Lingkar`,
    description: excerpt(p.bio, 155) || `Lihat profil dan postingan ${who} di Lingkar.`,
    url, image, ogType: 'profile',
    ld: {
      '@context': 'https://schema.org', '@type': 'ProfilePage', url,
      mainEntity: { '@type': 'Person', name: who, alternateName: `@${p.username}`, url, image: image || undefined, description: excerpt(p.bio, 300) || undefined },
    },
  }
}

export default async function handler(req, res) {
  const { type, id = '', username = '' } = req.query
  const origin = `https://${req.headers['x-forwarded-host'] || req.headers.host}`
  try {
    const shell = await getShell(origin)
    let meta = null
    try {
      meta = type === 'post' ? await postMeta(String(id)) : type === 'user' ? await userMeta(String(username)) : null
    } catch {
      // Supabase gagal / env belum diisi: tetap kirim aplikasinya, tag bawaan index.html dipakai, jangan di-cache
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.setHeader('Cache-Control', 'no-store')
      return res.status(200).send(shell)
    }
    const found = Boolean(meta)
    const block = seoBlock(meta ?? { title: 'Tidak ditemukan — Lingkar', description: 'Halaman ini tidak ditemukan di Lingkar.', url: SITE_URL + '/', image: DEFAULT_IMAGE, noindex: true })
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600')
    // 404 untuk yang tidak ada = Google tahu halaman itu kosong; aplikasi tetap tampil "tidak ditemukan"
    return res.status(found ? 200 : 404).send(injectSeo(shell, block))
  } catch {
    res.setHeader('Cache-Control', 'no-store')
    return res.status(503).send('Layanan sedang sibuk, coba lagi sebentar.')
  }
}