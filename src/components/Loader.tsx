import { useLayoutEffect, useRef } from 'react'
import '../loader.css'

const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2) // ease-in-out

// Bentuk garis pada waktu t (detik): panjang-pendek seperti loading YouTube, kedua ujung runcing
function arc(t: number) {
  const SIKLUS = 1.3, PENDEK = 30, PANJANG = 280, PUTAR = 220 // detik, derajat, derajat, derajat per detik
  const geser = PANJANG - PENDEK
  const n = Math.floor(t / SIKLUS)
  const p = t / SIKLUS - n
  const kepala = PENDEK + geser * ease(Math.min(1, p * 2)) // paruh pertama: kepala maju (memanjang)
  const ekor = geser * ease(Math.max(0, p * 2 - 1)) // paruh kedua: ekor mengejar (memendek)
  const dasar = n * geser + t * PUTAR
  const tebal = 0.7 + 0.5 * ((kepala - ekor - PENDEK) / geser) // pendek = lebih tipis

  const luar: string[] = []
  const dalam: string[] = []
  for (let i = 0; i <= 32; i++) {
    const sudut = ((dasar + ekor + ((kepala - ekor) * i) / 32) * Math.PI) / 180
    const setengah = (tebal / 2) * Math.sin((Math.PI * i) / 32) // 0 di ujung = runcing
    const titik = (r: number) => `${(12 + r * Math.cos(sudut)).toFixed(2)} ${(12 + r * Math.sin(sudut)).toFixed(2)}`
    luar.push(titik(9 + setengah))
    dalam.unshift(titik(9 - setengah))
  }
  return `M${luar.join('L')}L${dalam.join('L')}Z`
}

// Animasi loading: 3 bola, garisnya berputar sambil memanjang-memendek, dan naik-turun.
// label tidak kelihatan di layar, tapi tetap dibaca oleh pembaca layar.
export default function Loader({ label = 'Memuat...' }: { label?: string }) {
  const box = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const garis = box.current!.querySelectorAll('path')
    let frame = 0
    const gambar = (ms: number) => {
      garis.forEach((g, i) => g.setAttribute('d', arc(ms / 1000 + i * 0.25)))
      frame = requestAnimationFrame(gambar)
    }
    gambar(performance.now())
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div className="loader" role="status" ref={box}>
      {[0, 1, 2].map((n) => (
        <svg key={n} viewBox="0 0 24 24" aria-hidden="true">
          <path />
        </svg>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  )
}
