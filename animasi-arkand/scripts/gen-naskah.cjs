// Writes NASKAH-NARASI.md from src/narasi.ts (file names, text, style prompts for AI Studio).
const fs = require('fs');
const s = fs.readFileSync(__dirname + '/../src/narasi.ts', 'utf8');
const re = /id: '(\d+)', file: '([^']+)', start: (\d+),\s*text: '([^']+)',\s*gaya: '([^']+)', speaker: '(\w+)'/g;
const VOICE = {arkand: 'Fin', narator: 'Arlo', aldi: 'Daro'};
const NAME = {arkand: 'Arkand', narator: 'Narator', aldi: 'Aldi'};
const out = [];
out.push('# Naskah Narasi — Arkand Episode 1 (POV)\n');
out.push('Cerita: Arkand melarikan diri dari istana kerajaannya dan menuju mansion pamannya di pinggir ibukota, tempat yang diberitahukan ayahnya.\n');
out.push('**Voice maker:** Google AI Studio → https://aistudio.google.com/generate-speech?model=gemini-3.8-flash-tts  \n**Speaker settings:** Arkand = `Fin` · Narator = `Arlo` · Aldi = `Daro` (single speaker, pilih sesuai kolom *Speaker* tiap klip)  \n**Simpan di laptop:** `E:\\2. Indra\\Bahan audio\\` dengan **nama file persis** seperti di bawah.\n');
out.push('## Cara pakai\n1. Di AI Studio pilih speaker sesuai klip: **Fin** untuk Arkand, **Arlo** untuk narator (Daro untuk Aldi bila ada).\n2. Untuk tiap klip, tempel isi kotak **Teks untuk AI Studio** (arahan gaya + kalimat). Arahan gaya di awal membuat suaranya lebih menjiwai.\n3. Klik *Run* dan dengarkan; kalau kurang pas, generate ulang (hasilnya selalu sedikit berbeda).\n4. Download (.wav) lalu ganti nama file sesuai judul klip.\n5. Upload semua file .wav ke folder Google Drive "Arkand Ep 1 — Bahan audio", atau sambungkan laptop; caption dan volume musik akan menyesuaikan panjang suara, lalu video di-render ulang.\n');
out.push('Usahakan tiap klip **tidak lebih panjang** dari *Maks. durasi* supaya tidak bertabrakan dengan klip berikutnya.\n');
const items = [];
let m;
while ((m = re.exec(s))) items.push(m.slice(1));
items.forEach(([id, file, start, text, gaya, spk], i) => {
  const next = items[i + 1] ? +items[i + 1][2] : 3520;
  const t = +start / 30;
  const mm = Math.floor(t / 60), ss = (t % 60).toFixed(1).padStart(4, '0');
  out.push(`## ${id}. ${file}\n- **Speaker:** ${NAME[spk]} → \`${VOICE[spk]}\`\n- **Mulai di video:** ${mm}:${ss}  ·  **Maks. durasi:** ${((next - start) / 30).toFixed(1)} detik\n- **Kalimat:** ${text}\n- **Teks untuk AI Studio:**\n\n\`\`\`\n${gaya}: ${text}\n\`\`\`\n`);
});
fs.writeFileSync(__dirname + '/../NASKAH-NARASI.md', out.join('\n'));
console.log('NASKAH-NARASI.md:', items.length, 'klip');
