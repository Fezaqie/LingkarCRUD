export default function Avatar({ name, url, size = 40 }: { name: string; url?: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size / 2.4 }
  if (url) return <img className="avatar" style={style} src={url} alt={name} />
  return <span className="avatar" style={style}>{name.charAt(0).toUpperCase()}</span>
}
