// Narration for Arkand episode 1.
// Generate each line in Google AI Studio (Gemini TTS). Speakers: Arkand = Fin, Narator = Arlo, Aldi = Daro.
// save it with the given file name, and put the files in public/narasi/.
// Then run `node scripts/prep-narasi.ts` so the video uses the real lengths.
import durasi from './narasi-durasi.json';

export type Line = {
  id: string;
  file: string; // file name in public/narasi/ (wav from AI Studio)
  start: number; // frame where the line starts
  text: string;
  gaya: string; // style direction for AI Studio
  speaker: 'arkand' | 'narator' | 'aldi';
  caption?: boolean; // default true
};

export const SPEAKER_VOICE = {arkand: 'Fin', narator: 'Arlo', aldi: 'Daro'} as const;

export const NARASI: Line[] = [
  {id: '01', file: 'ARK1-01-melarikan-diri_narator.wav', start: 5,
    text: 'Malam itu, Arkand melarikan diri dari istana... dari kerajaannya sendiri.',
    gaya: 'Bacakan seperti narator film yang dalam dan berwibawa, pelan, misterius dan sedikit muram', speaker: 'narator'},
  {id: '02', file: 'ARK1-02-semoga-tidak-diikuti_arkand.wav', start: 268,
    text: 'Semoga... tidak ada yang mengikutiku.',
    gaya: 'Bisikkan dengan cemas sambil menoleh ke belakang, napas tertahan, suara sedikit gemetar', speaker: 'arkand'},
  {id: '03', file: 'ARK1-03-pesan-ayah_arkand.wav', start: 383,
    text: 'Ayah pernah berpesan... kalau terjadi sesuatu, pergilah ke mansion pamanmu, di pinggir ibukota.',
    gaya: 'Ucapkan dengan sedih dan penuh rindu, seperti mengenang suara ayah yang sudah tiada, pelan dan bergetar', speaker: 'arkand'},
  {id: '04', file: 'ARK1-04-sedikit-lagi_arkand.wav', start: 692,
    text: 'Sedikit lagi, Arkand... sedikit lagi.',
    gaya: 'Ucapkan sambil terengah-engah dan menahan sakit, lalu menyemangati diri sendiri dengan tekad', speaker: 'arkand'},
  {id: '05', file: 'ARK1-05-akhirnya-sampai_arkand.wav', start: 845,
    text: 'Akhirnya... aku sampai. Ini tempat yang diberitahukan Ayah.',
    gaya: 'Ucapkan dengan lega bercampur haru, suara pecah hampir menangis, pelan', speaker: 'arkand'},
  {id: '06', file: 'ARK1-06-terkunci-buka_arkand.wav', start: 1055,
    text: 'Terkunci...? Ayolah... buka! Kumohon... buka!',
    gaya: 'Mulai dengan kaget dan kecewa, lalu teriak putus asa sambil mengerahkan tenaga, suara tegang dan pecah', speaker: 'arkand'},
  {id: '07', file: 'ARK1-07-tenagaku-habis_arkand.wav', start: 1210,
    text: 'Kakiku gemetar... tenagaku hampir habis...',
    gaya: 'Ucapkan lirih hampir menangis, sangat lemah, napas tersengal', speaker: 'arkand'},
  {id: '08', file: 'ARK1-08-gerbang-terbuka_arkand.wav', start: 1372,
    text: 'Gerbangnya... terbuka? Seolah-olah... ada yang mempersilakanku masuk.',
    gaya: 'Ucapkan dengan terkejut lalu bingung dan merinding, setengah berbisik', speaker: 'arkand'},
  {id: '09', file: 'ARK1-09-sedang-diawasi_arkand.wav', start: 1586,
    text: 'Mansion ini sunyi... tapi aku merasa sedang diawasi.',
    gaya: 'Bisikkan dengan tegang dan takut, pelan, seperti takut terdengar seseorang', speaker: 'arkand'},
  {id: '10', file: 'ARK1-10-merasa-aman_arkand.wav', start: 1935,
    text: 'Akhirnya... tempat berteduh. Untuk pertama kalinya malam ini... aku merasa aman.',
    gaya: 'Ucapkan dengan lega dan hangat, menghela napas panjang di awal, pelan dan tenang', speaker: 'arkand'},
  {id: '11', file: 'ARK1-11-paman-di-sini_arkand.wav', start: 2237,
    text: 'Lentera ini masih menyala... Paman? Apa kau di sini?',
    gaya: 'Ucapkan pelan penuh harap tapi ragu dan sedikit takut, setengah berbisik', speaker: 'arkand'},
  {id: '12', file: 'ARK1-12-tidur-sebentar_arkand.wav', start: 2475,
    text: 'Mataku berat sekali... Aku tidur sebentar saja... sebentar saja...',
    gaya: 'Ucapkan sangat mengantuk, makin lama makin pelan dan memudar, seperti hampir tertidur', speaker: 'arkand'},
  {id: '13', file: 'ARK1-13-siapa-itu_arkand.wav', start: 2907,
    text: 'Siapa... itu?',
    gaya: 'Bisikkan dengan sangat ketakutan, napas tertahan', speaker: 'arkand'},
  {id: '14', file: 'ARK1-14-kawan-atau-lawan_narator.wav', start: 2990,
    text: 'Siapakah sosok di gerbang itu...? Kawan... atau lawan?',
    gaya: 'Bacakan seperti narator film yang dalam dan berwibawa, pelan, penuh ketegangan dan misteri', speaker: 'narator', caption: false},
  {id: '15', file: 'ARK1-15-like-share-komen_narator.wav', start: 3173,
    text: 'Kalau kamu suka ceritanya, jangan lupa like, share, dan komen. Sampai jumpa di episode berikutnya!',
    gaya: 'Bacakan dengan hangat, ramah dan bersemangat, seperti narator yang menutup episode', speaker: 'narator', caption: false},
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
