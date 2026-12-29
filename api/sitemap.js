import { SITE_URL, supa } from './_lib.js'

// /sitemap.xml: daftar semua halaman publik supaya Google tahu apa yang bisa di-index
export default async function handler(req, res) {
  try {
    const [posts, users] = await Promise.all([
      supa('posts?select=id,updated_at&order=created_at.desc&limit=2000').then((r) => r.json()),
      supa('profiles?select=username,created_at&order=created_at.desc&limit=2000').then((r) => r.json()),
    ])
    const day = (d) => String(d).slice(0, 10)
    const url = (loc, lastmod) => `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${day(lastmod)}</lastmod>` : ''}</url>`
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      url(`${SITE_URL}/`),
      ...users.map((u) => url(`${SITE_URL}/u/${encodeURIComponent(u.username)}`, u.created_at)),
      ...posts.map((p) => url(`${SITE_URL}/post/${p.id}`, p.updated_at)),
      '</urlset>',
    ].join('\n')
    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
    return res.status(200).send(xml)
  } catch {
    res.setHeader('Cache-Control', 'no-store')
    return res.status(503).send('Sitemap belum bisa dibuat, coba lagi sebentar.')
  }
}