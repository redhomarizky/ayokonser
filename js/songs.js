/**
 * Pro Rhythm/Dance Stage Data — Verified official embeddable BTS live concerts,
 * real 16:9 YouTube key-art thumbnails, intensity ratings, and Rhythm Hive / Just Dance rank grades.
 */

export const ARMY_BIASES = [
  { id: 'ot7', label: 'OT7', fullName: 'OT7 · All Members', color: '#A855F7' },
  { id: 'rm', label: 'RM', fullName: 'Kim Namjoon', color: '#38BDF8' },
  { id: 'jin', label: 'JIN', fullName: 'Kim Seokjin', color: '#F472B6' },
  { id: 'suga', label: 'SUGA', fullName: 'Min Yoongi', color: '#818CF8' },
  { id: 'jhope', label: 'J-HOPE', fullName: 'Jung Hoseok', color: '#FB923C' },
  { id: 'jimin', label: 'JIMIN', fullName: 'Park Jimin', color: '#FACC15' },
  { id: 'v', label: 'V', fullName: 'Kim Taehyung', color: '#34D399' },
  { id: 'jk', label: 'JK', fullName: 'Jeon Jungkook', color: '#C084FC' }
];

const OT7_FANCHANT = 'KIM NAMJOON · KIM SEOKJIN · MIN YOONGI · JUNG HOSEOK · PARK JIMIN · KIM TAEHYUNG · JEON JUNGKOOK · BTS!';

export const PRESET_CONCERTS = [
  {
    id: 'run-bts-busan',
    videoId: 'Cb70gcTVvYI',
    title: 'Run BTS',
    subtitle: '달려라 방탄',
    stage: 'Yet To Come in BUSAN',
    channel: 'BANGTANTV',
    bpm: 150,
    difficulty: 4, // 1..4 bars (Just Dance style)
    diffLabel: 'EXTREME',
    durationHint: 235,
    cues: [
      { start: 8, end: 22, type: 'chant', badge: 'FANCHANT OT7', headline: 'SAMBUT PANGGUNG BUSAN', subtext: OT7_FANCHANT },
      { start: 28, end: 44, type: 'jump', badge: 'BEAT DROP', headline: 'HANDS UP · LOMPAT!', subtext: 'Angkat kedua tangan tinggi di zona atas kamera — bikin j-hope bilang JOSJIS!' },
      { start: 52, end: 68, type: 'sing', badge: 'SING ALONG', headline: 'CHORUS VOCAL SURGE', subtext: 'Warga +62 mana suaranya?! Keluarkan vokalmu ke mikrofon!' },
      { start: 74, end: 82, type: 'jumbotron', badge: 'JUMBOTRON CAM', headline: 'STRIKE A POSE!', subtext: 'Tahan pose terbaikmu selama hitungan mundur 3-2-1!' },
      { start: 92, end: 112, type: 'wave', badge: 'PURPLE OCEAN', headline: 'LIGHTSTICK WAVE', subtext: 'Ayunkan tangan kiri & kanan secara ritmis mengikuti tempo!' },
      { start: 122, end: 140, type: 'chant', badge: 'CROWD ROAR', headline: 'MAKE SOME NOISE!', subtext: 'Teriak "BTS!" atau "BORAHAE!" sekuat tenaga ke mikrofon!' },
      { start: 152, end: 170, type: 'jump', badge: 'DANCE BREAK', headline: 'ALL-OUT OVERDRIVE', subtext: 'ARMY belum capek kan?! Lompat & gerak seaktif mungkin!' },
      { start: 178, end: 186, type: 'jumbotron', badge: 'ENCORE CAM', headline: 'FINALE SNAPSHOT!', subtext: 'Senyum & pose terbaik untuk kartu hasil akhirmu!' },
      { start: 194, end: 218, type: 'sing', badge: 'FINALE CHORUS', headline: 'APOBANGPO FINALE', subtext: 'Nyanyi & sorak sampai detik terakhir untuk rank EX!' }
    ]
  },
  {
    id: 'bts-2-0-iheart',
    videoId: 'xnfSjN6bBg8',
    title: '2.0',
    subtitle: 'iHeartRadio Music Festival 2026',
    stage: 'iHeartRadio 2026 Stage CAM',
    channel: 'BANGTANTV',
    bpm: 132,
    difficulty: 4,
    diffLabel: 'EXTREME',
    durationHint: 220,
    cues: [
      { start: 8, end: 22, type: 'chant', badge: 'FESTIVAL ROAR', headline: 'WELCOME TO 2.0 ERA!', subtext: OT7_FANCHANT },
      { start: 28, end: 44, type: 'jump', badge: 'BEAT DROP', headline: 'HANDS UP · FESTIVAL JUMP!', subtext: 'Angkat kedua tangan tinggi & lompat bareng crowd iHeartRadio!' },
      { start: 52, end: 68, type: 'sing', badge: 'SING ALONG', headline: 'CHORUS VOCAL SURGE', subtext: 'Keluarkan vokal penuh semangat ke mikrofon!' },
      { start: 76, end: 84, type: 'jumbotron', badge: 'STAGE CAM', headline: 'FESTIVAL POSE!', subtext: 'Tahan pose paling kerenmu selama hitungan 3-2-1!' },
      { start: 94, end: 112, type: 'wave', badge: 'PURPLE OCEAN', headline: 'ARMY BOMB WAVE', subtext: 'Ayunkan tangan kiri-kanan kompak mengikuti tempo!' },
      { start: 122, end: 140, type: 'chant', badge: 'CROWD ROAR', headline: 'MAKE SOME NOISE!', subtext: 'Teriak "BTS!" sekuat tenaga bareng stadion!' },
      { start: 150, end: 170, type: 'jump', badge: 'CLIMAX BREAK', headline: 'ALL-OUT OVERDRIVE!', subtext: 'Lompat & gerak maksimal sampai klimaks panggung!' },
      { start: 178, end: 186, type: 'jumbotron', badge: 'FINALE CAM', headline: 'CLOSING SNAPSHOT!', subtext: 'Pose penutup panggung 2.0 untuk memory pass!' }
    ]
  },
  {
    id: 'mic-drop-fya-iheart',
    videoId: '1Vhd4z5hum4',
    title: 'MIC Drop + FYA',
    subtitle: 'iHeartRadio Music Festival 2026',
    stage: 'iHeartRadio 2026 Stage CAM',
    channel: 'BANGTANTV',
    bpm: 170,
    difficulty: 4,
    diffLabel: 'EXTREME',
    durationHint: 260,
    cues: [
      { start: 8, end: 24, type: 'chant', badge: 'FANCHANT OT7', headline: 'MIC DROP INTRO ROAR', subtext: OT7_FANCHANT },
      { start: 30, end: 48, type: 'jump', badge: 'HIP-HOP DROP', headline: 'DID YOU SEE MY BAG?!', subtext: 'Hentakkan tangan & badan tinggi di zona atas kamera!' },
      { start: 56, end: 72, type: 'sing', badge: 'SING ALONG', headline: 'MIC DROP · CHORUS!', subtext: 'Teriak "MIC DROP! BAM!" sekuat tenaga ke mikrofon!' },
      { start: 80, end: 88, type: 'jumbotron', badge: 'SWAG CAM', headline: 'MIC DROP POSE!', subtext: 'Tahan pose paling swag selama 3 detik!' },
      { start: 102, end: 122, type: 'wave', badge: 'CROWD BOUNCE', headline: 'FESTIVAL BOUNCE WAVE', subtext: 'Ayunkan tangan kiri-kanan kompak bareng ribuan ARMY!' },
      { start: 134, end: 154, type: 'chant', badge: 'FYA TRANSITION', headline: 'FYA CROWD ROAR!', subtext: 'Keluarkan sorakan terbesar untuk medley FYA!' },
      { start: 168, end: 192, type: 'jump', badge: 'DANCE BREAK', headline: 'FINAL FYA OVERDRIVE!', subtext: 'Full power! Lompat & gerak tanpa henti di klimaks!' },
      { start: 204, end: 212, type: 'jumbotron', badge: 'FINALE CAM', headline: 'ENDING SNAPSHOT!', subtext: 'Pose penutup legendaris untuk memory pass!' }
    ]
  },
  {
    id: 'fire-busan',
    videoId: 'mDqZcHjeKfI',
    title: 'FIRE (Burning Up)',
    subtitle: '불타오르네',
    stage: 'Yet To Come in BUSAN',
    channel: 'Prime Video',
    bpm: 126,
    difficulty: 4,
    diffLabel: 'EXTREME',
    durationHint: 210,
    cues: [
      { start: 8, end: 22, type: 'chant', badge: 'BULTAOREUNE!', headline: 'FIRE OPENING ROAR', subtext: 'Teriak "BULTAOREUNE — FIRE!!" sekuat tenaga ke mikrofon!' },
      { start: 28, end: 44, type: 'jump', badge: 'BEAT DROP', headline: 'BOW WOW WOW · LOMPAT!', subtext: 'Angkat kedua tangan tinggi & lompat mengikuti hentakan bass!' },
      { start: 52, end: 68, type: 'sing', badge: 'SING ALONG', headline: 'SSAK DA BULTAEWORA!', subtext: 'Keluarkan vokal maksimal di chorus pertama!' },
      { start: 76, end: 84, type: 'jumbotron', badge: 'JUMBOTRON CAM', headline: 'FIRE POSE!', subtext: 'Tahan pose paling membara selama hitungan 3-2-1!' },
      { start: 94, end: 112, type: 'wave', badge: 'ARMY BOMB', headline: 'BLAZING WAVE', subtext: 'Ayunkan lightstick kiri & kanan cepat mengikuti tempo FIRE!' },
      { start: 122, end: 140, type: 'chant', badge: 'FANCHANT OT7', headline: 'STADIUM CHANT!', subtext: OT7_FANCHANT },
      { start: 150, end: 170, type: 'jump', badge: 'DANCE BREAK', headline: '3:33 OVERDRIVE!', subtext: 'Bagian paling ikonik — gerak & lompat habis-habisan!' },
      { start: 178, end: 186, type: 'jumbotron', badge: 'FINALE CAM', headline: 'ENCORE SNAPSHOT!', subtext: 'Pose penutup panggung FIRE untuk kartu hasilmu!' }
    ]
  },
  {
    id: 'dynamite-busan',
    videoId: 'cq7ivv1LbvI',
    title: 'Dynamite',
    subtitle: 'Yet To Come in BUSAN',
    stage: 'Yet To Come in BUSAN',
    channel: 'Prime Video',
    bpm: 114,
    difficulty: 3,
    diffLabel: 'HYPE',
    durationHint: 210,
    cues: [
      { start: 10, end: 24, type: 'wave', badge: 'PURPLE OCEAN', headline: 'BUSAN DISCO WAVE', subtext: 'Ayunkan lightstick kiri-kanan menyambut intro Dynamite Busan!' },
      { start: 32, end: 48, type: 'sing', badge: 'SING ALONG', headline: 'SHINING THROUGH THE CITY!', subtext: 'Nyanyi chorus keras-keras ke mikrofon!' },
      { start: 56, end: 72, type: 'jump', badge: 'HANDS UP', headline: 'LIGHT IT UP · JUMP!', subtext: 'Angkat tangan tinggi di zona atas saat beat meledak!' },
      { start: 78, end: 86, type: 'jumbotron', badge: 'SPOTLIGHT CAM', headline: 'BUSAN POSE!', subtext: 'Senyum & pose terbaik untuk Jumbotron Stadion Busan!' },
      { start: 96, end: 114, type: 'wave', badge: 'STADIUM SWAY', headline: 'CROWD GROOVE WAVE', subtext: 'Ayunkan tangan kiri-kanan ritmis mengikuti groove!' },
      { start: 124, end: 142, type: 'chant', badge: 'FANCHANT OT7', headline: 'ARMY CHANT SURGE!', subtext: OT7_FANCHANT },
      { start: 152, end: 170, type: 'jump', badge: 'KEY CHANGE', headline: 'CLIMAX PARTY JUMP!', subtext: 'Nada naik — lompat penuh energi sampai selesai!' },
      { start: 176, end: 184, type: 'jumbotron', badge: 'FINALE CAM', headline: 'FINAL SNAPSHOT!', subtext: 'Pose penutup konser Busan untuk tiket hasil akhirmu!' }
    ]
  },
  {
    id: 'save-me-im-fine-mcountdown',
    videoId: 't3ot5h9c8MI',
    title: 'Save Me + I\'m Fine',
    subtitle: 'M COUNTDOWN Special Stage',
    stage: 'M COUNTDOWN Stage',
    channel: 'BANGTANTV',
    bpm: 140,
    difficulty: 3,
    diffLabel: 'HYPE',
    durationHint: 315,
    cues: [
      { start: 12, end: 28, type: 'wave', badge: 'SAVE ME INTRO', headline: 'PURPLE OCEAN WAVE', subtext: 'Ayunkan tangan kiri-kanan lembut mengikuti melodi Save Me!' },
      { start: 38, end: 58, type: 'sing', badge: 'SING ALONG', headline: 'GIVE ME YOUR HAND · SAVE ME!', subtext: 'Nyanyikan chorus Save Me dengan penuh penghayatan ke mikrofon!' },
      { start: 72, end: 88, type: 'chant', badge: 'FANCHANT OT7', headline: 'TRANSITION ROAR!', subtext: OT7_FANCHANT },
      { start: 96, end: 104, type: 'jumbotron', badge: 'JUMBOTRON CAM', headline: 'SAVE ME / I\'M FINE POSE!', subtext: 'Tahan pose terbaikmu saat transisi menuju I\'m Fine!' },
      { start: 122, end: 144, type: 'jump', badge: 'DRUM & BASS', headline: 'I\'M FINE · BEAT DROP!', subtext: 'Tempo naik drastis — angkat tangan tinggi & lompat!' },
      { start: 162, end: 184, type: 'sing', badge: 'CHORUS SURGE', headline: 'I\'M FEELING JUST FINE!', subtext: 'Keluarkan vokal maksimal di chorus I\'m Fine!' },
      { start: 204, end: 226, type: 'wave', badge: 'ARMY BOMB', headline: 'HIGH-SPEED WAVE', subtext: 'Ayunkan lightstick cepat kiri-kanan mengikuti beat drum & bass!' },
      { start: 248, end: 270, type: 'jump', badge: 'CLIMAX BREAK', headline: 'ALL-OUT FINALE!', subtext: 'Lompat & gerak penuh energi sampai klimaks lagu!' },
      { start: 282, end: 290, type: 'jumbotron', badge: 'FINALE CAM', headline: 'ENDING FAIRY SNAPSHOT!', subtext: 'Pose ending fairy terbaikmu untuk memory pass!' }
    ]
  },
  {
    id: 'fake-love-comeback',
    videoId: 'Hoz5OQjXEA8',
    title: 'FAKE LOVE',
    subtitle: 'BTS COMEBACK SHOW',
    stage: 'BTS Comeback Show Stage',
    channel: 'BANGTANTV',
    bpm: 155,
    difficulty: 4,
    diffLabel: 'EXTREME',
    durationHint: 245,
    cues: [
      { start: 10, end: 24, type: 'chant', badge: 'OPENING CHANT', headline: 'FAKE LOVE STAGE ROAR', subtext: OT7_FANCHANT },
      { start: 32, end: 48, type: 'wave', badge: 'DARK PURPLE WAVE', headline: 'MYSTIC LIGHTSTICK WAVE', subtext: 'Ayunkan tangan kiri-kanan dramatis mengikuti intro FAKE LOVE!' },
      { start: 56, end: 74, type: 'sing', badge: 'SING ALONG', headline: 'I\'M SO SICK OF THIS FAKE LOVE!', subtext: 'Nyanyikan chorus paling ikonik ini sekuat tenaga ke mikrofon!' },
      { start: 82, end: 90, type: 'jumbotron', badge: 'JUMBOTRON CAM', headline: 'DRAMATIC POSE!', subtext: 'Tahan pose paling dramatis selama 3 detik!' },
      { start: 102, end: 120, type: 'jump', badge: 'CHORUS DROP', headline: 'LOVE YOU SO BAD · HANDS UP!', subtext: 'Angkat kedua tangan tinggi di zona atas kamera!' },
      { start: 132, end: 150, type: 'chant', badge: 'FANCHANT OT7', headline: 'STADIUM FANCHANT!', subtext: OT7_FANCHANT },
      { start: 162, end: 184, type: 'jump', badge: 'DANCE BREAK', headline: 'FINAL CLIMAX OVERDRIVE!', subtext: 'Full power! Gerak & lompat di klimaks FAKE LOVE!' },
      { start: 192, end: 200, type: 'jumbotron', badge: 'FINALE CAM', headline: 'ENDING SNAPSHOT!', subtext: 'Pose penutup legendaris untuk tiket konsermu!' }
    ]
  },
  {
    id: 'ptd-global-citizen',
    videoId: 'DYvrG_X5l8k',
    title: 'Permission to Dance',
    subtitle: 'Global Citizen Live',
    stage: 'Seoul Sungnyemun Stage',
    channel: 'BANGTANTV',
    bpm: 125,
    difficulty: 2,
    diffLabel: 'FEEL GOOD',
    durationHint: 235,
    cues: [
      { start: 10, end: 26, type: 'wave', badge: 'OPENING WAVE', headline: 'WAVE TO THE STAGE', subtext: 'Ayunkan lightstick kiri & kanan menyambut panggung!' },
      { start: 34, end: 52, type: 'sing', badge: 'SING ALONG', headline: 'CHORUS SING-ALONG', subtext: 'Keluarkan vokal ceriamu ke mikrofon di chorus pertama!' },
      { start: 60, end: 76, type: 'jump', badge: 'DANCE BREAK', headline: 'HANDS UP · DANCE!', subtext: 'Gerakkan tangan tinggi di zona atas penuh semangat!' },
      { start: 84, end: 92, type: 'jumbotron', badge: 'JUMBOTRON CAM', headline: 'LIVE ON SCREEN!', subtext: 'Berikan pose hati atau peace sign dalam 3 detik!' },
      { start: 104, end: 124, type: 'wave', badge: 'PURPLE OCEAN', headline: 'STADIUM WAVE', subtext: 'Ciptakan gelombang stadion yang kompak kiri dan kanan!' },
      { start: 134, end: 152, type: 'chant', badge: 'FANCHANT OT7', headline: 'CROWD CHANT!', subtext: OT7_FANCHANT },
      { start: 162, end: 182, type: 'jump', badge: 'FINAL PARTY', headline: 'JUMP & CELEBRATE!', subtext: 'Lompat bebas penuh energi di pesta penutup!' },
      { start: 188, end: 196, type: 'jumbotron', badge: 'ENCORE CAM', headline: 'ENCORE SNAPSHOT!', subtext: 'Pose terbaikmu untuk penutup konser!' }
    ]
  }
];

export function getYouTubeThumbUrl(videoId) {
  return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
}

export function parseYouTubeVideoId(rawInput) {
  const input = (rawInput || '').trim();
  if (!input) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;

  try {
    const url = new URL(input.startsWith('http') ? input : `https://${input}`);
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
      const segments = url.pathname.split('/').filter(Boolean);
      const markerIdx = segments.findIndex((s) => ['embed', 'live', 'shorts', 'v'].includes(s));
      if (markerIdx !== -1 && segments[markerIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(segments[markerIdx + 1])) {
        return segments[markerIdx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function generateDynamicCues(durationSec) {
  const total = Math.max(60, Math.min(durationSec || 210, 900));
  const templates = [
    { type: 'chant', badge: 'FANCHANT OT7', headline: 'OPENING CROWD CHANT', subtext: OT7_FANCHANT },
    { type: 'wave', badge: 'PURPLE OCEAN', headline: 'LIGHTSTICK WAVE', subtext: 'Ayunkan tangan kiri & kanan secara ritmis di depan kamera!' },
    { type: 'sing', badge: 'SING ALONG', headline: 'CHORUS VOCAL SURGE', subtext: 'Keluarkan suaramu ke mikrofon untuk menaikkan Rank!' },
    { type: 'jumbotron', badge: 'JUMBOTRON CAM', headline: 'STRIKE A POSE!', subtext: 'Tahan pose konser terbaikmu sebelum foto otomatis!' },
    { type: 'jump', badge: 'BEAT DROP', headline: 'HANDS UP · LOMPAT!', subtext: 'Penuhi area atas kamera dengan gerakan penuh energi!' },
    { type: 'chant', badge: 'CROWD ROAR', headline: 'MAKE SOME NOISE!', subtext: 'Teriak "BTS!" atau "BORAHAE!" sekuat tenaga!' },
    { type: 'wave', badge: 'MIKROKOSMOS', headline: 'STADIUM SWAY', subtext: 'Ayunkan tangan kiri-kanan mengikuti alunan musik.' },
    { type: 'jumbotron', badge: 'FINALE CAM', headline: 'CLOSING SNAPSHOT!', subtext: 'Pose terbaikmu untuk kartu hasil konser!' }
  ];

  const cues = [];
  const count = Math.min(templates.length, Math.max(4, Math.floor(total / 26)));
  const usableStart = 8;
  const usableEnd = Math.max(usableStart + 30, total - 12);
  const step = (usableEnd - usableStart) / count;

  for (let i = 0; i < count; i++) {
    const tpl = templates[i % templates.length];
    const start = Math.round(usableStart + i * step);
    const len = tpl.type === 'jumbotron' ? 8 : Math.min(18, Math.max(12, Math.round(step * 0.65)));
    cues.push({
      start,
      end: Math.min(Math.round(total - 2), start + len),
      ...tpl
    });
  }
  return cues;
}

/**
 * Rhythm Hive / Just Dance style live Rank Grade from 0..100 score.
 */
export function getRankGrade(score) {
  if (score >= 95) return { grade: 'EX', label: 'MEGASTAR · BORAHAE LEGEND', color: '#FF2D8B' };
  if (score >= 86) return { grade: 'SS', label: 'SUPERSTAR · VETERAN ARMY', color: '#2CE8FF' };
  if (score >= 74) return { grade: 'S', label: 'CERTIFIED ARMY', color: '#FFB800' };
  if (score >= 55) return { grade: 'A', label: 'RISING ARMY', color: '#A855F7' };
  if (score >= 25) return { grade: 'B', label: 'BABY ARMY', color: '#38A3FF' };
  return { grade: 'C', label: 'ROOKIE · WARM UP', color: '#94A3B8' };
}

export function evaluateArmyTier(totalScore, breakdown) {
  const rank = getRankGrade(totalScore);
  let title;
  let quote;

  if (totalScore >= 95) {
    title = 'BORAHAE LEGEND · PRESIDEN ARMY';
    quote = 'JOSJIS & GACORRR! Misi, gerakan, teriakan, dan combo sempurna — member BTS pasti auto notice kamu di baris depan!';
  } else if (totalScore >= 86) {
    title = 'HARDCORE VETERAN ARMY';
    quote = 'Stamina solid, fanchant menggelegar, misi & gerak sinkron! Kamu siap jadi komandan Purple Ocean satu tribun.';
  } else if (totalScore >= 74) {
    title = 'CERTIFIED ARMY';
    quote = 'Lolos uji VIP Soundcheck! Kombinasi misi, gerakan, dan vokalmu sudah menyatu dengan atmosfer panggung.';
  } else if (totalScore >= 55) {
    title = 'RISING ARMY';
    quote = 'Mulai panas nih! Tambah gerakan aktif dan teriakan fanchant saat misi berlangsung buat tembus Rank S ke atas.';
  } else if (totalScore >= 25) {
    title = 'BABY ARMY';
    quote = 'Vibe konsernya sudah masuk! Tuntaskan misi sambil bergerak + bernyanyi supaya skor melesat ke Rank A.';
  } else {
    title = 'ROOKIE · CALON OLENG';
    quote = 'Baru mampir lewat FYP nih warga +62 — ikuti misi panggung secara beruntun dijamin langsung naik level!';
  }

  const { motion, mission, vocal, combo } = breakdown;
  let persona = 'OT7 ALL-ROUNDER';
  if (totalScore < 25) {
    persona = 'FRONT-ROW OBSERVER';
  } else if (vocal >= motion + 12 && vocal >= mission + 8) {
    persona = 'MAIN VOCAL TRIBUN';
  } else if (motion >= vocal + 12 && motion >= 60) {
    persona = 'HUMAN LIGHTSTICK';
  } else if (mission >= 75 && mission >= motion) {
    persona = 'MISSION COMMANDER';
  } else if (combo >= 75) {
    persona = 'FEVER CAPTAIN';
  }

  return { ...rank, title, quote, persona };
}
