// Memecah teks jadi potongan biasa dan potongan #tag, supaya #tag bisa dijadikan link.
// Aturannya SAMA dengan supabase/search.sql (fungsi extract_tags):
// # harus di awal teks atau didahului karakter selain huruf/angka/_/&/#, lalu 1-50 huruf/angka/_.
const TAG_RE = /(^|[^\p{L}\p{N}_&#])#([\p{L}\p{N}_]{1,50})/gu

export type Piece = { text: string; tag?: string }

// cutAtEnd = true kalau teks ini sengaja dipotong ("Lihat selengkapnya"): tag di ujung
// bisa saja terpotong (#bela dari #belajar), jadi tidak dijadikan link.
export function splitTags(text: string, cutAtEnd = false): Piece[] {
  const out: Piece[] = []
  let last = 0
  for (const m of text.matchAll(TAG_RE)) {
    const hashAt = (m.index ?? 0) + m[1].length // posisi karakter '#'
    const end = (m.index ?? 0) + m[0].length
    if (cutAtEnd && end === text.length) continue
    if (hashAt > last) out.push({ text: text.slice(last, hashAt) })
    out.push({ text: '#' + m[2], tag: m[2].toLowerCase() })
    last = end
  }
  if (last < text.length) out.push({ text: text.slice(last) })
  return out
}