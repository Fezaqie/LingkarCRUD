// Ikon minimalis: garis tipis, tanpa kotak/border. Warnanya ikut warna teks tombol (currentColor).
type P = { size?: number }

function Svg({ size = 24, stroke = 'currentColor', children }: P & { stroke?: string; children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke}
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

// ===== ikon tautan sosial (gambar sendiri, bukan logo resmi) =====
// Strukturnya garis polos tanpa warna; warna biru mengkilapnya (gradien) dipasang di SocialLinks.tsx + style.css.
// Tiap ikon menggambarkan "isi" platformnya: obrolan, kode bercabang, foto, video, musik, dunia web.
export function SocialIcon({ kind, size = 22 }: { kind: string; size?: number }) {
  const g = 'url(#social-gloss)' // gradien biru mengkilap, didefinisikan sekali di SocialLinks.tsx
  return (
    <Svg size={size} stroke={g}>
      {kind === 'discord' && (
        <>
          <path d="M5 4.5h14a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-6.2L8.5 20.5V17H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z" />
          <circle cx="8.5" cy="10.7" r=".9" fill={g} stroke="none" />
          <circle cx="12" cy="10.7" r=".9" fill={g} stroke="none" />
          <circle cx="15.5" cy="10.7" r=".9" fill={g} stroke="none" />
        </>
      )}
      {kind === 'github' && (
        <>
          <circle cx="6.5" cy="5.5" r="2.2" />
          <circle cx="6.5" cy="18.5" r="2.2" />
          <circle cx="17.5" cy="9" r="2.2" />
          <path d="M6.5 7.7v8.6M17.5 11.2c0 3.4-3.7 5.2-9 6.3" />
        </>
      )}
      {kind === 'instagram' && (
        <>
          <rect x="3" y="4" width="18" height="16" rx="3.5" />
          <circle cx="16.5" cy="9.2" r="1.6" />
          <path d="m4 17.5 4.8-4.8 3.7 3.7 2.4-2.4 4.1 4.1" />
        </>
      )}
      {kind === 'youtube' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M10 8.6v6.8l5.6-3.4z" />
        </>
      )}
      {kind === 'tiktok' && (
        <>
          <path d="M9 18V6l10-2v12" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="16.5" cy="16" r="2.5" />
        </>
      )}
      {kind === 'website' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z" />
        </>
      )}
    </Svg>
  )
}