# Arkand - Episode 1: Tiba di Kerajaan Terbengkalai

Animasi toon-shaded 3D (9:16, 1080x1920, 30 fps, 43 detik), kamera POV orang pertama (lewat mata Arkand). Remotion + three.js (@remotion/three).

Cerita: di tengah hujan deras dan angin kencang, Arkand tiba di sebuah kerajaan tua yang
terbengkalai di pinggir kota. Gerbangnya terkunci; ia mencoba mendorongnya sampai kelelahan.
Petir menyambar, rantai berkarat putus dan angin mendobrak gerbang terbuka. Arkand naik ke teras,
mengibaskan air hujan, duduk bersandar di dinding, menguap, lalu tertidur. "BERSAMBUNG..."

- `src/timeline.ts`  - jadwal adegan, jalur jalan Arkand, petir, gerbang, caption (dipakai juga oleh audio)
- `src/Arkand.tsx`   - karakter (kepala bulat besar, rambut mangkok, kaos hijau, tas selempang, syal merah)
- `src/Palace.tsx`   - kerajaan: tembok, gerbang besi, teras, aula, menara rusak
- `src/World.tsx`    - langit badai (shader), kota di kejauhan, hujan, cipratan, daun, pohon, lentera
- `src/Scene.tsx`    - kamera POV (bob kepala, guncangan, tengok kiri/kanan) + tangan Arkand di layar
- `src/FX.tsx`       - tirai hujan, kabut, air menetes dari atap, petir menyambar menara, sosok misterius
- `src/Overlay.tsx`  - kelopak mata, tetesan hujan di lensa, grain, vignette detak jantung, caption, judul penutup
- `scripts/gen-audio.ts` - semua suara dibuat dari kode (hujan, angin, petir, langkah, gerbang, musik)

```bash
npm install
node scripts/gen-audio.ts          # -> public/audio.wav
npx remotion studio                # pratinjau
npx remotion render Arkand out/arkand.mp4 --concurrency=1
```
`remotion.config.ts` memakai Chromium di /opt/pw-browsers (sesuaikan atau hapus baris itu di laptop).

## Versi 3 (POV, naratif, 81 detik)
- Dinding & bata istana: bata merah/coklat bertekstur.
- Latar: ibukota kerajaan abad pertengahan (rumah atap runcing, tembok kota, istana raja), bukan kota modern.
- Narasi: 13 klip dari Google AI Studio (speaker **Fin**). Naskah, nama file, dan arahan gaya ada di `NASKAH-NARASI.md`.
  Taruh file di `public/narasi/`, jalankan `node scripts/prep-narasi.ts`, lalu render ulang.
