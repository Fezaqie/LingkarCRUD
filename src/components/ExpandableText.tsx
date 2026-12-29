import { useState } from 'react'
import { Link } from 'react-router-dom'
import { splitTags } from '../lib/Tags'

type Props = {
  text: string // teks yang sudah dimiliki (boleh baru potongan awal)
  totalLength?: number // panjang teks SEBENARNYA, kalau `text` baru potongan
  loadFull?: () => Promise<string | null> // cara mengambil teks penuh saat dibutuhkan
  limit?: number // karakter yang tampil di awal
  growth?: number // pengali tiap klik: 400 -> 800 -> 1600 -> 3200 ...
  maxLines?: number // baris maksimal di tampilan awal
  linkTags?: boolean // true = #tag di teks jadi link ke pencarian (dipakai postingan, bukan komentar)
}

// teks biasa, tapi #tag dijadikan link. cut = teks sengaja dipotong, jadi tag di ujung tidak di-link.
function Tagged({ text, on, cut = false }: { text: string; on: boolean; cut?: boolean }) {
  if (!on) return <>{text}</>
  return (
    <>
      {splitTags(text, cut).map((p, i) =>
        p.tag ? (
          <Link key={i} className="tag" to={`/search?q=${encodeURIComponent('#' + p.tag)}`}>{p.text}</Link>
        ) : (
          p.text
        ),
      )}
    </>
  )
}

export default function ExpandableText({ text, totalLength, loadFull, limit = 400, growth = 2, maxLines = 10, linkTags = false }: Props) {
  const [clicks, setClicks] = useState(0) // sudah berapa kali "Lihat selengkapnya" diklik
  const [full, setFull] = useState<string | null>(null) // teks penuh (setelah diambil)
  const [loading, setLoading] = useState(false)

  const source = full ?? text
  // Array.from memecah per karakter utuh, jadi emoji tidak terbelah
  const chars = Array.from(source)
  const total = full ? chars.length : (totalLength ?? chars.length)
  const firstView = Array.from(source.split('\n').slice(0, maxLines).join('\n')).slice(0, limit).length

  // klik ke-0 = tampilan awal, klik ke-n = limit x growth^n (dibatasi teks yang ada)
  const target = clicks === 0 ? firstView : Math.max(firstView, Math.round(limit * growth ** clicks))
  const shown = Math.min(target, chars.length)
  const hasMore = shown < total
  const visible = chars.slice(0, shown).join('').trimEnd()

  async function more() {
    if (loading) return
    // baru punya potongan? ambil teks penuh dulu, baru buka satu tahap
    if (!full && loadFull && total > chars.length) {
      setLoading(true)
      const f = await loadFull()
      setLoading(false)
      if (f === null) return
      setFull(f)
    }
    setClicks(clicks + 1)
  }

  return (
    <div className="content">
      {hasMore ? (
        <>
          <Tagged text={visible} on={linkTags} cut />…
        </>
      ) : (
        <Tagged text={source} on={linkTags} />
      )}
      {(hasMore || clicks > 0) && (
        <>
          {' '}
          {hasMore && (
            <button type="button" className="link-btn" disabled={loading} onClick={more}>
              {loading ? 'Memuat…' : 'Lihat selengkapnya'}
            </button>
          )}
          {clicks > 0 && (
            <>
              {hasMore && ' · '}
              <button type="button" className="link-btn" onClick={() => setClicks(0)}>
                Sembunyikan
              </button>
            </>
          )}
        </>
      )}
    </div>
  )
}