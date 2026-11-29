# Template animasi (gaya "Penjelajah Antariksa v2")

Komposisi `Template` (src/template/Template.tsx) adalah titik awal untuk episode baru.

## Isi template
- **Karakter kartun** (`src/v2/toon.ts` → `drawPerson`): kepala bulat besar, outline tebal, rambut mangkok (`hair: "bowl"`) atau peci (`hair: "peci"`), lengan tabung + tangan bulat, tali tas (`bag`), baju astronot (`suit`, `helmet`).
  Akting: `brows` (neutral/worried/happy/surprised/determined), `mouth` (smile/frown/flat/o/grin), `talk`, `blink`, `lookX`, `walk`, `armL`/`armR` [bahu, siku], `sweat`, `sit`.
- **Alien** (`drawAlien`), **roket**, planet bertekstur, nebula, bintang, glow (`src/v2/fx.tsx`, `src/v2/SpaceV2.tsx`).
- **Overlay** (`src/template/Overlays.tsx`): kartu episode kiri atas (`EpisodeCard`), caption besar 2 kata dengan kata lime (`BigCaption`), judul penutup (`EndTitle`), grading sinematik (`Grade`).
- **Musik** dibuat dari kode: lihat `scripts/gen-audio-space2.cjs` sebagai contoh.

## Episode baru
1. Salin `src/template/Template.tsx` → misalnya `src/ep2/Episode2.tsx`, daftarkan di `src/Composition.tsx`.
2. Ubah `CAPS` (teks, waktu dalam frame 30fps, kata `hi` jadi lime, `who` = siapa yang bicara → mulut gerak).
3. Ubah karakter (`A`, `B`) dan set 3D.
4. Preview: `npx remotion studio` · Render: `npx remotion render <Id> out/<nama>.mp4` (render 1 worker, sudah diatur di remotion.config.ts).

## Gaya lama (tetap ada)
- `WarungKopi3D` — 2.5D, karakter kepala putih kaki lidi (src/Character.tsx)
- `Antariksa` — versi 1, matahari kuning (src/Space.tsx)
- `../animasi-menunda` — explainer 2D flat (engine canvas)
