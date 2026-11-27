# IELTS Simulator

Aplikasi latihan IELTS berbasis Next.js yang menyediakan simulasi tes dan latihan per keterampilan.

## Menjalankan secara lokal

Persyaratan: Node.js 18.17 atau lebih baru dan npm.

```bash
npm ci
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Untuk membuat build produksi, jalankan `npm run build`.

## Penilaian

Listening dan Reading dinilai berdasarkan kunci jawaban. Writing dan Speaking menggunakan penilaian heuristik jika penilaian AI tidak tersedia. Hasilnya merupakan perkiraan latihan, bukan skor IELTS resmi.

Untuk penilaian AI, tambahkan salah satu kunci berikut di file `.env.local`:

```env
OPENAI_API_KEY=your_api_key
# Atau:
GEMINI_API_KEY=your_api_key
```

Model dapat diubah menggunakan `OPENAI_MODEL` atau `GEMINI_MODEL`. Jika keduanya dikonfigurasi, OpenAI dicoba lebih dahulu. Jawaban dan transkrip dikirim ke penyedia AI saat fitur ini digunakan; jangan memasukkan kunci API ke repositori.

## Data dan aset

Daftar tes berada di `src/data/tests-catalog.json`, data soal di `src/data/tests`, dan aset audio serta gambar di `public/assets/tests`. Speaking memerlukan izin mikrofon; transkripsi otomatis bergantung pada dukungan browser.
