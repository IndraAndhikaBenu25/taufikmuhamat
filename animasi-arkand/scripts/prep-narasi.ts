// Reads public/narasi/*.wav|mp3 and writes their lengths to src/narasi-durasi.json,
// and warns when a line runs into the next one.
import {execFileSync} from 'node:child_process';
import {existsSync, writeFileSync} from 'node:fs';
import {NARASI_FILES} from './narasi-list.ts';

const dir = new URL('../public/narasi/', import.meta.url).pathname;
const out: Record<string, number> = {};
for (const {file, start, nextStart} of NARASI_FILES) {
  const p = dir + file;
  if (!existsSync(p)) {
    console.log('belum ada :', file);
    continue;
  }
  const d = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]).toString());
  out[file] = d;
  const room = nextStart ? (nextStart - start) / 30 : 99;
  console.log(`ok ${d.toFixed(1)}s`.padEnd(10), file, d > room ? `  <-- lebih panjang dari slot (${room.toFixed(1)}s)` : '');
}
writeFileSync(new URL('../src/narasi-durasi.json', import.meta.url), JSON.stringify(out, null, 2));
