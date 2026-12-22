
// Ikon minimalis: garis tipis, tanpa kotak/border. Warnanya ikut warna teks tombol (currentColor).
type P = { size?: number }

function Svg({ size = 24, children }: P & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

// hati: kosong = belum like, penuh = sudah like
export function HeartIcon({ size, filled = false }: P & { filled?: boolean }) {
  return (
    <svg width={size ?? 24} height={size ?? 24} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20.4C6.2 16.5 3.2 13.2 3.2 9.6A4.6 4.6 0 0 1 12 7.7a4.6 4.6 0 0 1 8.8 1.9c0 3.6-3 6.9-8.8 10.8z" />
    </svg>
  )
}

// gelembung komentar
export function CommentIcon({ size }: P) {
  return (
    <Svg size={size}>
      <path d="M20.5 11.6a8.1 8.1 0 0 1-11.6 7.3L3.8 20.2l1.4-4.7A8.1 8.1 0 1 1 20.5 11.6z" />
    </Svg>
  )
}

// pesawat kertas = bagikan
export function ShareIcon({ size }: P) {
  return (
    <Svg size={size}>
      <path d="M21 3.5 10.4 14" />
      <path d="M21 3.5 14.2 20.5l-3.8-6.5L3.5 10.2 21 3.5z" />
    </Svg>
  )
}

export function PlusIcon({ size = 14 }: P) {
  return (
    <Svg size={size}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  )
}

export function CheckIcon({ size = 14 }: P) {
  return (
    <Svg size={size}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Svg>
  )
}