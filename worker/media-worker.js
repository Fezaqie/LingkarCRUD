// Worker "lingkar-media": menyajikan file dari R2 (binding: BUCKET) + mendukung Range supaya video bisa digeser.

// "bytes=100-199" | "bytes=100-" | "bytes=-500"  ->  { start, end }; null = abaikan; false = di luar file
function parseRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header || '')
  if (!m || (!m[1] && !m[2])) return null
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]))
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1
  return start <= end && start < size ? { start, end } : false
}

export default {
  async fetch(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 })

    let key
    try {
      key = decodeURIComponent(new URL(request.url).pathname.slice(1))
    } catch {
      return new Response('Bad request', { status: 400 })
    }
    const info = key ? await env.BUCKET.head(key) : null
    if (!info) return new Response('Not found', { status: 404 })

    const headers = new Headers()
    info.writeHttpMetadata(headers) // Content-Type dari saat upload
    headers.set('ETag', info.httpEtag)
    headers.set('Accept-Ranges', 'bytes') // tanda ke browser: "boleh minta sebagian"
    headers.set('Cache-Control', 'public, max-age=31536000, immutable')
    headers.set('X-Content-Type-Options', 'nosniff')

    if (request.headers.get('If-None-Match') === info.httpEtag) return new Response(null, { status: 304, headers })

    const range = request.method === 'GET' ? parseRange(request.headers.get('Range'), info.size) : null
    if (range === false) {
      headers.set('Content-Range', `bytes */${info.size}`)
      return new Response(null, { status: 416, headers })
    }

    const length = range ? range.end - range.start + 1 : info.size
    headers.set('Content-Length', String(length))
    if (range) headers.set('Content-Range', `bytes ${range.start}-${range.end}/${info.size}`)
    if (request.method === 'HEAD') return new Response(null, { headers })

    const file = await env.BUCKET.get(key, range ? { range: { offset: range.start, length } } : undefined)
    if (!file) return new Response('Not found', { status: 404 })
    return new Response(file.body, { status: range ? 206 : 200, headers })
  },
}
