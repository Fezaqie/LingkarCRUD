import { useEffect } from 'react'
import { DEFAULT_DESC, DEFAULT_IMAGE, DEFAULT_TITLE, SITE_URL } from './seo'

type Meta = {
  title?: string
  description?: string
  path?: string // alamat halaman, misal '/post/12'
  image?: string
  noindex?: boolean // true = minta Google JANGAN memasukkan halaman ini
  type?: 'website' | 'article' | 'profile'
}

// cari tag di <head>; kalau belum ada, buat. Lalu isi nilainya.
function setTag(selector: string, make: () => HTMLElement, attr: 'content' | 'href', value: string) {
  let el = document.head.querySelector<HTMLElement>(selector)
  if (!el) {
    el = make()
    document.head.appendChild(el)
  }
  el.setAttribute(attr, value)
}
const meta = (key: 'name' | 'property', name: string) => () => {
  const m = document.createElement('meta')
  m.setAttribute(key, name)
  return m
}

// Mengganti judul tab + tag SEO saat pindah halaman (tanpa reload).
// Tag untuk bot yang tidak menjalankan JavaScript dipasang server di api/meta.js.
export function useMeta({ title = DEFAULT_TITLE, description = DEFAULT_DESC, path = '/', image = DEFAULT_IMAGE, noindex = false, type = 'website' }: Meta = {}) {
  useEffect(() => {
    const url = SITE_URL + path
    document.title = title
    setTag('meta[name="description"]', meta('name', 'description'), 'content', description)
    setTag('meta[name="robots"]', meta('name', 'robots'), 'content', noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large')
    setTag('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', url)
    setTag('meta[property="og:type"]', meta('property', 'og:type'), 'content', type)
    setTag('meta[property="og:title"]', meta('property', 'og:title'), 'content', title)
    setTag('meta[property="og:description"]', meta('property', 'og:description'), 'content', description)
    setTag('meta[property="og:url"]', meta('property', 'og:url'), 'content', url)
    setTag('meta[property="og:image"]', meta('property', 'og:image'), 'content', image)
    setTag('meta[name="twitter:title"]', meta('name', 'twitter:title'), 'content', title)
    setTag('meta[name="twitter:description"]', meta('name', 'twitter:description'), 'content', description)
    setTag('meta[name="twitter:image"]', meta('name', 'twitter:image'), 'content', image)
  }, [title, description, path, image, noindex, type])
}