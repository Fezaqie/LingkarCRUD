import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { LuMaximize, LuMinimize, LuPause, LuPlay, LuRotateCcw, LuRotateCw, LuVolume2, LuVolumeX } from 'react-icons/lu'

type Props = { src: string; className?: string; onError?: () => void }

const SPEEDS = [1, 1.25, 1.5, 2]
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export default function VideoPlayer({ src, className = '', onError }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const timer = useRef<number>(undefined)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [buffered, setBuffered] = useState(0)
  const [muted, setMuted] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [full, setFull] = useState(false)
  const [active, setActive] = useState(true) // false = kontrol disembunyikan

  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === box.current)
    document.addEventListener('fullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      clearTimeout(timer.current)
    }
  }, [])

  // tampilkan kontrol, lalu sembunyikan lagi setelah 2,5 detik
  function poke() {
    setActive(true)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setActive(false), 2500)
  }

  function toggle() {
    const v = video.current!
    if (v.paused) v.play().catch(() => {})
    else v.pause()
    poke()
  }

  function seek(to: number) {
    const v = video.current!
    if (!Number.isFinite(v.duration)) return
    v.currentTime = Math.min(Math.max(to, 0), v.duration)
    setTime(v.currentTime)
    poke()
  }
  const skip = (s: number) => seek(video.current!.currentTime + s)

  // geser garis waktu (mouse maupun jari)
  function drag(e: PointerEvent<HTMLDivElement>) {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const r = e.currentTarget.getBoundingClientRect()
    seek(((e.clientX - r.left) / r.width) * duration)
  }

  function fullscreen() {
    if (document.fullscreenElement) return void document.exitFullscreen()
    if (document.fullscreenEnabled) box.current!.requestFullscreen().catch(() => {})
    else (video.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.() // iPhone
  }

  function keys(e: KeyboardEvent) {
    // spasi / Enter di tombol biarkan dikerjakan tombolnya sendiri
    if ((e.key === ' ' || e.key === 'Enter') && e.target instanceof HTMLButtonElement) return
    const action: Record<string, () => void> = {
      ' ': toggle, k: toggle, f: fullscreen,
      ArrowLeft: () => skip(-10), ArrowRight: () => skip(10),
    }
    if (!action[e.key]) return
    e.preventDefault()
    action[e.key]()
  }

  function cycleSpeed() {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]
    video.current!.playbackRate = next
    setSpeed(next)
  }

  const show = active || !playing
  const pct = duration ? (time / duration) * 100 : 0
  const loaded = duration ? (buffered / duration) * 100 : 0

  return (
    <div
      ref={box}
      tabIndex={0}
      onKeyDown={keys}
      onPointerMove={poke}
      className={`relative flex items-center overflow-hidden bg-black text-white select-none ${full ? '' : 'rounded-2xl'} ${show ? '' : 'cursor-none'} ${className}`}
    >
      <video
        ref={video}
        src={src}
        preload="metadata"
        playsInline
        className={`block w-full object-contain ${full ? 'h-full !max-h-none !rounded-none' : 'max-h-[480px] min-h-[200px]'}`}
        onClick={toggle}
        onPlay={() => { setPlaying(true); poke() }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onDurationChange={(e) => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
        onProgress={(e) => {
          const b = e.currentTarget.buffered
          if (b.length) setBuffered(b.end(b.length - 1))
        }}
        onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        onError={onError}
      />

      {waiting && <div className="pointer-events-none absolute inset-0 m-auto! size-10 animate-spin rounded-full border-4 border-solid border-white/25 border-t-white" />}
      {!playing && !waiting && (
        <button type="button" aria-label="Putar" onClick={toggle} className="absolute inset-0 m-auto! flex size-14 cursor-pointer items-center justify-center rounded-full border-4 border-solid border-white bg-(--pri) p-0 text-white [[data-theme=dark]_&]:text-[#111]">
          <LuPlay size={24} fill="currentColor" />
        </button>
      )}

      <div className={`absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent px-3 pt-8 pb-2 transition-opacity ${show ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        <div
          role="slider"
          aria-label="Posisi video"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(time)}
          tabIndex={0}
          onPointerDown={drag}
          onPointerMove={drag}
          className="group cursor-pointer touch-none py-2"
        >
          <div className="relative h-1 rounded-full bg-white/30">
            <div className="absolute inset-y-0 left-0 rounded-full bg-white/40" style={{ width: `${loaded}%` }} />
            <div className="absolute inset-y-0 left-0 rounded-full bg-(--pri)" style={{ width: `${pct}%` }} />
            <div className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white group-hover:size-4" style={{ left: `${pct}%` }} />
          </div>
        </div>
        <div className="flex items-center gap-1 text-[13px]">
          <Btn label={playing ? 'Jeda' : 'Putar'} onClick={toggle}>{playing ? <LuPause size={18} /> : <LuPlay size={18} />}</Btn>
          <Btn label="Mundur 10 detik" onClick={() => skip(-10)}><LuRotateCcw size={18} /><span className="text-[11px]">10</span></Btn>
          <Btn label="Maju 10 detik" onClick={() => skip(10)}><span className="text-[11px]">10</span><LuRotateCw size={18} /></Btn>
          <span className="ml-1! whitespace-nowrap tabular-nums">{clock(time)} / {clock(duration)}</span>
          <div className="ml-auto! flex items-center gap-1">
            <Btn label="Kecepatan putar" onClick={cycleSpeed}><span className="font-bold">{speed}x</span></Btn>
            <Btn label={muted ? 'Nyalakan suara' : 'Bisukan'} onClick={() => { video.current!.muted = !muted; poke() }}>{muted ? <LuVolumeX size={18} /> : <LuVolume2 size={18} />}</Btn>
            <Btn label={full ? 'Keluar layar penuh' : 'Layar penuh'} onClick={fullscreen}>{full ? <LuMinimize size={18} /> : <LuMaximize size={18} />}</Btn>
          </div>
        </div>
      </div>
    </div>
  )
}

function Btn({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="flex h-8 min-w-8 cursor-pointer items-center justify-center gap-0.5 rounded-full border-0 bg-transparent p-1 text-white hover:bg-white/20">
      {children}
    </button>
  )
}