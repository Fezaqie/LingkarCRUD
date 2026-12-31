import { CUSTOM_KEY, REASONS } from '../../lib/reasons'

export type ReasonValue = { key: string; text: string }

// Pilih template alasan (isinya langsung terisi di kotak teks, masih bisa diedit) atau tulis alasan sendiri.
export default function ReasonPicker({ value, onChange }: { value: ReasonValue; onChange: (v: ReasonValue) => void }) {
  return (
    <>
      <label>Alasan
        <select
          value={value.key}
          onChange={(e) => {
            const key = e.target.value
            const r = REASONS.find((x) => x.key === key)
            onChange({ key, text: r ? r.text : '' })
          }}
        >
          <option value={CUSTOM_KEY}>Tulis alasan sendiri...</option>
          {REASONS.map((r) => (
            <option key={r.key} value={r.key}>{r.label}</option>
          ))}
        </select>
      </label>
      <label>Isi pesan (ini yang dibaca pengguna, boleh diedit)
        <textarea maxLength={500} value={value.text} onChange={(e) => onChange({ key: value.key, text: e.target.value })} placeholder="Tulis alasannya di sini" required />
      </label>
    </>
  )
}
