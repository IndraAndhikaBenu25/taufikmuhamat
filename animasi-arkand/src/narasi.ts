// Narration for Arkand episode 1.
// Generate each line in Google AI Studio (Gemini TTS, speaker "Fin"),
// save it with the given file name, and put the files in public/narasi/.
// Then run `node scripts/prep-narasi.ts` so the video uses the real lengths.
import durasi from './narasi-durasi.json';

export type Line = {
  id: string;
  file: string; // file name in public/narasi/ (wav from AI Studio)
  start: number; // frame where the line starts
  text: string;
  gaya: string; // style direction for AI Studio
};

export const NARASI: Line[] = [
  {id: '01', file: 'arkand-ep1-01-melarikan-diri.wav', start: 25,
    text: 'Namaku Arkand. Malam ini... aku melarikan diri dari istana. Dari kerajaanku sendiri.',
    gaya: 'Ucapkan dengan suara pria muda yang lelah dan tegang, pelan dan getir, banyak jeda, seperti menahan rasa takut'},
  {id: '02', file: 'arkand-ep1-02-semoga-tidak-diikuti.wav', start: 228,
    text: 'Semoga... tidak ada yang mengikutiku.',
    gaya: 'Bisikkan dengan cemas sambil menoleh ke belakang, napas tertahan, suara sedikit gemetar'},
  {id: '03', file: 'arkand-ep1-03-pesan-ayah.wav', start: 400,
    text: 'Ayah pernah berpesan... kalau terjadi sesuatu, pergilah ke mansion pamanmu, di pinggir ibukota.',
    gaya: 'Ucapkan dengan sedih dan penuh rindu, seperti mengenang suara ayah yang sudah tiada, pelan dan bergetar'},
  {id: '04', file: 'arkand-ep1-04-sedikit-lagi.wav', start: 682,
    text: 'Sedikit lagi, Arkand... sedikit lagi.',
    gaya: 'Ucapkan sambil terengah-engah dan menahan sakit, lalu menyemangati diri sendiri dengan tekad'},
  {id: '05', file: 'arkand-ep1-05-akhirnya-sampai.wav', start: 772,
    text: 'Akhirnya... aku sampai. Ini tempat yang diberitahukan Ayah.',
    gaya: 'Ucapkan dengan lega bercampur haru, suara pecah hampir menangis, pelan'},
  {id: '06', file: 'arkand-ep1-06-terkunci-buka.wav', start: 905,
    text: 'Terkunci...? Ayolah... buka! Kumohon... buka!',
    gaya: 'Mulai dengan kaget dan kecewa, lalu teriak putus asa sambil mengerahkan tenaga, suara tegang dan pecah'},
  {id: '07', file: 'arkand-ep1-07-tenagaku-habis.wav', start: 1060,
    text: 'Kakiku gemetar... tenagaku hampir habis...',
    gaya: 'Ucapkan lirih hampir menangis, sangat lemah, napas tersengal'},
  {id: '08', file: 'arkand-ep1-08-gerbang-terbuka.wav', start: 1222,
    text: 'Gerbangnya... terbuka? Seolah-olah... ada yang mempersilakanku masuk.',
    gaya: 'Ucapkan dengan terkejut lalu bingung dan merinding, setengah berbisik'},
  {id: '09', file: 'arkand-ep1-09-sedang-diawasi.wav', start: 1356,
    text: 'Mansion ini sunyi... tapi aku merasa sedang diawasi.',
    gaya: 'Bisikkan dengan tegang dan takut, pelan, seperti takut terdengar seseorang'},
  {id: '10', file: 'arkand-ep1-10-merasa-aman.wav', start: 1695,
    text: 'Akhirnya... tempat berteduh. Untuk pertama kalinya malam ini... aku merasa aman.',
    gaya: 'Ucapkan dengan lega dan hangat, menghela napas panjang di awal, pelan dan tenang'},
  {id: '11', file: 'arkand-ep1-11-paman-di-sini.wav', start: 1892,
    text: 'Lentera ini masih menyala... Paman? Apa kau di sini?',
    gaya: 'Ucapkan pelan penuh harap tapi ragu dan sedikit takut, setengah berbisik'},
  {id: '12', file: 'arkand-ep1-12-tidur-sebentar.wav', start: 2040,
    text: 'Mataku berat sekali... Aku tidur sebentar saja... sebentar saja...',
    gaya: 'Ucapkan sangat mengantuk, makin lama makin pelan dan memudar, seperti hampir tertidur'},
  {id: '13', file: 'arkand-ep1-13-siapa-itu.wav', start: 2262,
    text: 'Siapa... itu?',
    gaya: 'Bisikkan dengan sangat ketakutan, napas tertahan'},
];

const DUR = durasi as Record<string, number>; // seconds, from prep-narasi.ts
export const hasAudio = (l: Line) => DUR[l.file] !== undefined;
// frames the line lasts: real audio length, or an estimate (~2.3 words/s + pauses)
export const lineFrames = (l: Line) => {
  if (DUR[l.file] !== undefined) return Math.ceil(DUR[l.file] * 30) + 6;
  const words = l.text.split(/\s+/).length;
  const pauses = (l.text.match(/\.\.\./g) || []).length;
  return Math.round((words / 2.3 + pauses * 0.45 + 0.4) * 30);
};
