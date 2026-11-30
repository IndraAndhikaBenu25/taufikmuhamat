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
  {id: '01', file: 'arkand-ep1-01-namaku-arkand.wav', start: 25,
    text: 'Namaku Arkand. Sudah tiga hari aku berjalan... tanpa tujuan, tanpa tempat untuk pulang.',
    gaya: 'Ucapkan dengan suara pria muda yang sangat lelah, pelan dan getir, banyak jeda, seperti bicara pada diri sendiri'},
  {id: '02', file: 'arkand-ep1-02-ibukota-mengusirku.wav', start: 222,
    text: 'Ibukota di belakangku... menutup semua gerbangnya. Dan malam ini, badai pun ikut mengusirku.',
    gaya: 'Ucapkan dengan sedih dan pahit, suara sedikit bergetar menahan tangis, pelan'},
  {id: '03', file: 'arkand-ep1-03-istana-tua.wav', start: 452,
    text: 'Orang-orang bilang, istana tua di pinggir ibukota itu sudah kosong seratus tahun. Tak ada yang berani mendekat.',
    gaya: 'Ucapkan dengan nada misterius dan pelan, setengah berbisik, seperti menceritakan legenda yang menakutkan'},
  {id: '04', file: 'arkand-ep1-04-sedikit-lagi.wav', start: 694,
    text: 'Angin ini... seperti ingin menjatuhkanku. Sedikit lagi, Arkand... sedikit lagi.',
    gaya: 'Ucapkan sambil terengah-engah dan menahan sakit, lalu menyemangati diri sendiri dengan tekad'},
  {id: '05', file: 'arkand-ep1-05-terkunci.wav', start: 864,
    text: 'Terkunci... Rantainya berkarat, tapi masih kuat.',
    gaya: 'Ucapkan dengan kecewa, napas berat, suara jatuh di akhir kalimat'},
  {id: '06', file: 'arkand-ep1-06-ayolah-buka.wav', start: 966,
    text: 'Ayolah... buka! Kumohon... buka!',
    gaya: 'Teriakkan dengan putus asa sambil mengerahkan tenaga, suara tegang dan pecah'},
  {id: '07', file: 'arkand-ep1-07-tenagaku-habis.wav', start: 1060,
    text: 'Kakiku gemetar... tenagaku hampir habis...',
    gaya: 'Ucapkan lirih hampir menangis, sangat lemah, napas tersengal'},
  {id: '08', file: 'arkand-ep1-08-gerbang-terbuka.wav', start: 1222,
    text: 'Gerbangnya... terbuka? Seolah-olah... ada yang mempersilakanku masuk.',
    gaya: 'Ucapkan dengan terkejut lalu bingung dan merinding, setengah berbisik'},
  {id: '09', file: 'arkand-ep1-09-sedang-diawasi.wav', start: 1356,
    text: 'Sunyi. Hanya suara hujan... dan perasaan aneh, bahwa aku sedang diawasi.',
    gaya: 'Bisikkan dengan tegang dan takut, pelan, seperti takut terdengar seseorang'},
  {id: '10', file: 'arkand-ep1-10-merasa-aman.wav', start: 1695,
    text: 'Akhirnya... tempat berteduh. Untuk pertama kalinya malam ini... aku merasa aman.',
    gaya: 'Ucapkan dengan lega dan hangat, menghela napas panjang di awal, pelan dan tenang'},
  {id: '11', file: 'arkand-ep1-11-siapa-menyalakan-lentera.wav', start: 1892,
    text: 'Tapi... siapa yang menyalakan lentera ini?',
    gaya: 'Ucapkan pelan dengan curiga dan sedikit takut, setengah berbisik'},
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
