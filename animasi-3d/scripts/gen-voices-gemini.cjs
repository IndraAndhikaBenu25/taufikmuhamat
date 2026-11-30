// Generates every voice clip of src/revisi/naskah.json with Gemini TTS -> public/vo/<file>.wav
//   Arkand = Fin, Aldi = Daro, narrator = Arlo (the user's AI Studio speaker settings)
// Needs a Gemini API key: either saved as a network secret for generativelanguage.googleapis.com
// (the proxy adds it), or in the environment variable GEMINI_API_KEY.
//   node scripts/gen-voices-gemini.cjs            (skips clips that already exist; FORCE=1 to redo)
const fs = require('fs');
const path = require('path');
const MODEL = process.env.TTS_MODEL || 'gemini-3.8-flash-tts';
const KEY = process.env.GEMINI_API_KEY || 'set-by-proxy';
const rows = require('../src/revisi/naskah.json');
const out = path.join(__dirname, '..', 'public', 'vo');
fs.mkdirSync(out, { recursive: true });

const wav = (pcm, rate = 24000) => {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
};

(async () => {
  for (const r of rows) {
    const file = path.join(out, r.file);
    if (fs.existsSync(file) && !process.env.FORCE) { console.log('skip', r.file); continue; }
    const body = {
      contents: [{ parts: [{ text: `${r.style}. Bahasa Indonesia. Ucapkan: ${r.text}` }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: r.voice } } } },
    };
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body),
    });
    if (!res.ok) { console.error(`x ${r.file}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`); process.exitCode = 1; continue; }
    const j = await res.json();
    const part = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
    if (!part) { console.error(`x ${r.file}: no audio in the reply`); process.exitCode = 1; continue; }
    const rate = Number((part.inlineData.mimeType.match(/rate=(\d+)/) || [])[1] || 24000);
    fs.writeFileSync(file, wav(Buffer.from(part.inlineData.data, 'base64'), rate));
    console.log(`ok ${r.file} (${r.voice})`);
  }
})();
