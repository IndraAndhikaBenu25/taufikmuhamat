# Warung Kopi 3D (animasi 2.5D)

Animasi pendek 9:16 (15 detik): dunia 3D (three.js) + karakter kartun datar di dalamnya, dibuat dengan Remotion.

- `src/Scene.tsx` — dunia 3D: warung, papan nama, pagar, bendera, meja, kamera
- `src/Character.tsx` — karakter kartun (kepala bulat, kaki lidi), bisa jalan, bicara, melambai, tertawa
- `src/timeline.ts` — dialog & timing (ubah teks di sini)
- `scripts/gen-audio.cjs` — membuat musik lofi + efek suara ke `public/audio.wav`

```bash
npm i
node scripts/gen-audio.cjs                 # musik
npx remotion studio                        # preview
CHROME_PATH=/path/to/chrome npx remotion render WarungKopi3D out/warung-kopi-3d.mp4
```
