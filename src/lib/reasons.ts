// Template alasan untuk peringatan dan blokir. Mau tambah / ubah? Cukup edit daftar ini.
// "text" adalah isi pesan yang muncul di kotak teks; admin masih bisa mengeditnya sebelum dikirim.
export type Reason = { key: string; label: string; text: string }

export const CUSTOM_KEY = 'custom' // = admin menulis alasan sendiri

export const REASONS: Reason[] = [
  { key: 'spam', label: 'Spam / promosi berlebihan', text: 'Akunmu terdeteksi mengirim spam atau promosi berlebihan. Mohon hentikan.' },
  { key: 'abuse', label: 'Pelecehan / perundungan', text: 'Kontenmu berisi pelecehan atau perundungan terhadap pengguna lain. Hal ini tidak diperbolehkan di Lingkar.' },
  { key: 'hate', label: 'Ujaran kebencian / SARA', text: 'Kontenmu mengandung ujaran kebencian atau menyerang suku, agama, ras, atau golongan tertentu.' },
  { key: 'nsfw', label: 'Konten dewasa / tidak pantas', text: 'Kamu membagikan konten dewasa atau tidak pantas. Mohon patuhi aturan komunitas.' },
  { key: 'violence', label: 'Konten kekerasan', text: 'Kontenmu menampilkan atau mendorong kekerasan.' },
  { key: 'scam', label: 'Penipuan / scam', text: 'Kontenmu terindikasi penipuan atau upaya mengelabui pengguna lain.' },
  { key: 'hoax', label: 'Hoaks / informasi menyesatkan', text: 'Kamu menyebarkan informasi yang menyesatkan atau hoaks. Mohon pastikan kebenaran informasi sebelum membagikannya.' },
  { key: 'impersonation', label: 'Meniru identitas orang lain', text: 'Akunmu terindikasi meniru identitas orang atau pihak lain.' },
  { key: 'privacy', label: 'Membagikan data pribadi orang lain', text: 'Kamu membagikan data pribadi orang lain tanpa izin.' },
  { key: 'copyright', label: 'Pelanggaran hak cipta', text: 'Kontenmu melanggar hak cipta pihak lain.' },
  { key: 'general', label: 'Pelanggaran aturan komunitas (umum)', text: 'Aktivitasmu melanggar aturan komunitas Lingkar.' },
]
