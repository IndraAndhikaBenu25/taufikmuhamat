// THE FILM: draws frame t (a pure function of t). Seven shots, cut on bar lines.
(function () {
  const U = globalThis.U, G = globalThis.G, Ch = globalThis.Ch, S = globalThis.SCORE, Studio = globalThis.Studio, Shots = globalThis.Shots, Subs = globalThis.Subs;
  const { T, BEAT, ev, clock } = S;
  const { clamp, lerp, ease, pulse } = U;
  const W = G.W, H = G.H;
  const CX = W / 2;
  const F = 'Inter';

  const HERO = { skin: '#E9B98F', hair: '#2A1E1A', hairStyle: 'short', outfit: 'hoodie', shirt: '#4F7CAC', bottoms: 'pants', shorts: '#2F3B52', build: 'regular' };
  globalThis.CAST = { hero: HERO };

  const title = (str, x, y, size, color, o = {}) => G.text(globalThis.__ctx, str, x, y, { size, fam: F, weight: 800, color, align: 'center', boil: 0, ...o });
  const popIn = (t, t0, d = 0.3) => ease.outBack(clamp((t - t0) / d), 2.2);
  const lastOf = (list, t) => { let k = -1; for (let i = 0; i < list.length; i++) if (list[i] <= t) k = i; return k; };

  function vgrad(ctx, a, b) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, a); g.addColorStop(1, b);
    ctx.fillStyle = g; ctx.fillRect(-W, -H, W * 3, H * 3);
  }
  function dust(ctx, t, color, seed) {
    for (let i = 0; i < 26; i++) {
      const x = G.rnd(seed, i, 1) * W, y = (G.rnd(seed, i, 2) * H - t * 12 * (0.5 + G.rnd(seed, i, 3))) % H;
      ctx.fillStyle = color; ctx.globalAlpha = 0.25 + 0.35 * G.rnd(seed, i, 4);
      ctx.beginPath(); ctx.arc(x, (y + H) % H, 3 + 4 * G.rnd(seed, i, 5), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---------- 1. the room at night ----------
  function kamar(ctx, t, s) {
    vgrad(ctx, '#1E2547', '#2C3463');
    dust(ctx, t, '#8E9BD6', 11);
    ctx.save(); ctx.translate(CX, 1000); ctx.scale(1.04, 1.04); ctx.translate(-CX, -760);
    // window with the moon
    G.rrect(ctx, 90, 430, 330, 400, 18, { fill: '#33407A', stroke: '#5B6AA8', lw: 10 });
    ctx.fillStyle = '#F6E7B8'; ctx.beginPath(); ctx.arc(300, 540, 48, 0, 7); ctx.fill();
    ctx.fillStyle = '#33407A'; ctx.beginPath(); ctx.arc(322, 524, 44, 0, 7); ctx.fill();
    G.line(ctx, [[255, 430], [255, 830]], { color: '#5B6AA8', lw: 10 }); G.line(ctx, [[90, 630], [420, 630]], { color: '#5B6AA8', lw: 10 });
    // floor
    ctx.fillStyle = '#171C38'; ctx.fillRect(-W, 1330, W * 3, H * 2);
    // desk + laptop with the homework
    G.rrect(ctx, 560, 1080, 470, 28, 8, { fill: '#8A5A3C' });
    G.rrect(ctx, 600, 1108, 22, 222, 4, { fill: '#6E452D' }); G.rrect(ctx, 970, 1108, 22, 222, 4, { fill: '#6E452D' });
    G.poly(ctx, [[650, 1080], [700, 860], [990, 860], [960, 1080]], { fill: '#C9D1E6' });
    G.poly(ctx, [[668, 1066], [712, 876], [976, 876], [946, 1066]], { fill: '#F4F6FB' });
    G.text(ctx, 'TUGAS', 740, 930, { size: 34, fam: F, weight: 800, color: '#2C3463', boil: 0 });
    for (let i = 0; i < 4; i++) G.rrect(ctx, 735 - i * 6, 955 + i * 26, 170, 10, 5, { fill: '#C9D1E6' });
    // sticky note that pulses
    const sp = 1 + 0.08 * pulse(t, Math.floor(t / BEAT) * BEAT, 6);
    ctx.save(); ctx.translate(925, 900); ctx.rotate(0.12); ctx.scale(sp, sp);
    G.rrect(ctx, -55, -45, 110, 90, 6, { fill: '#F26B5B' });
    G.text(ctx, 'BESOK!', 0, 10, { size: 26, fam: F, weight: 800, color: '#fff', align: 'center', boil: 0 });
    ctx.restore();
    // chair + the hero, scrolling, lit by the phone
    G.rrect(ctx, 250, 1110, 230, 26, 8, { fill: '#3F4A80' });
    G.rrect(ctx, 260, 1136, 18, 194, 4, { fill: '#323B68' }); G.rrect(ctx, 452, 1136, 18, 194, 4, { fill: '#323B68' });
    const glow = ctx.createRadialGradient(470, 840, 10, 470, 840, 260);
    glow.addColorStop(0, 'rgba(140,200,255,0.35)'); glow.addColorStop(1, 'rgba(140,200,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(200, 580, 540, 520);
    const blink = (t % 3.1) < 0.12 ? 1 : 0;
    Ch.person(ctx, { x: 370, y: 1112, pose: 'sit', s: 1.25, gesture: 'phone', eyes: 'normal', look: 0.6, lookY: 0.6, blink, mouth: t > T(1) ? 'smile' : 'flat', style: HERO, headRot: -0.05 });
    ctx.restore();
  }

  // ---------- 2. the clock runs ----------
  function jam(ctx, t, s) {
    vgrad(ctx, '#F3B26B', '#E8875A');
    const k = lastOf(S.ticks, t);
    const since = k >= 0 ? t - S.ticks[k] : 1;
    // falling calendar pages, one per tick
    for (let i = 0; i <= k; i++) {
      const a = t - S.ticks[i];
      const x = CX + (G.rnd(5, i, 1) - 0.5) * 700, y = 1180 + a * a * 900, r = (G.rnd(5, i, 2) - 0.5) * a * 3;
      if (y > H + 200) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(r);
      G.rrect(ctx, -70, -80, 140, 160, 10, { fill: '#FFF7EA' }); G.rrect(ctx, -70, -80, 140, 40, 10, { fill: '#D9534F' });
      G.text(ctx, String(20 + i), 0, 50, { size: 64, fam: F, weight: 800, color: '#3A2A22', align: 'center', boil: 0 });
      ctx.restore();
    }
    // the clock, which jolts on every tick
    const jolt = 1 + 0.05 * Math.exp(-since * 14);
    ctx.save(); ctx.translate(CX, 980); ctx.scale(jolt, jolt);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.arc(14, 18, 330, 0, 7); ctx.fill();
    G.ellipse(ctx, 0, 0, 330, 330, { fill: '#3A2A22' });
    G.ellipse(ctx, 0, 0, 300, 300, { fill: '#FFF7EA' });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; G.line(ctx, [[Math.sin(a) * 250, -Math.cos(a) * 250], [Math.sin(a) * 280, -Math.cos(a) * 280]], { color: '#3A2A22', lw: i % 3 ? 8 : 16 }); }
    const step = k + 1 + ease.outBack(clamp(since / 0.15), 3) - 1; // hands jump forward on each tick
    const minute = (Math.max(0, step) / 4) * Math.PI * 2 * 0.75;
    const hour = Math.PI * 2 * (10 / 12) + minute / 12 * 4;
    G.line(ctx, [[0, 0], [Math.sin(hour) * 150, -Math.cos(hour) * 150]], { color: '#3A2A22', lw: 22 });
    G.line(ctx, [[0, 0], [Math.sin(minute) * 230, -Math.cos(minute) * 230]], { color: '#D9534F', lw: 14 });
    G.ellipse(ctx, 0, 0, 20, 20, { fill: '#3A2A22' });
    ctx.restore();
    // bells
    for (const sx of [-1, 1]) { ctx.save(); ctx.translate(CX + sx * 230, 720); ctx.rotate(sx * 0.6 + Math.sin(t * 40) * 0.05 * Math.exp(-since * 8)); G.ellipse(ctx, 0, 0, 80, 60, { fill: '#3A2A22' }); ctx.restore(); }
  }

  // ---------- 3. inside the head ----------
  function blob(ctx, x, y, r, color, eyes, label, t, seed) {
    const wob = Math.sin(t * 5 + seed) * 0.03;
    ctx.save(); ctx.translate(x, y); ctx.scale(1 + wob, 1 - wob);
    G.ellipse(ctx, 0, 0, r, r * 0.92, { fill: color });
    const ex = r * 0.32, ey = -r * 0.1, er = r * 0.16;
    for (const sx of [-1, 1]) {
      G.ellipse(ctx, sx * ex, ey, er, er * (eyes === 'scared' ? 1.25 : 1), { fill: '#fff' });
      G.ellipse(ctx, sx * ex + (eyes === 'scared' ? 0 : sx * -er * 0.2), ey + (eyes === 'scared' ? er * 0.25 : 0), er * 0.5, er * 0.5, { fill: '#1B1B2F' });
    }
    if (eyes === 'scared') { G.line(ctx, [[-r * 0.3, r * 0.42], [-r * 0.15, r * 0.34], [0, r * 0.42], [r * 0.15, r * 0.34], [r * 0.3, r * 0.42]], { color: '#1B1B2F', lw: 8 }); for (const sx of [-1, 1]) G.line(ctx, [[sx * ex - er, ey - er * 1.7], [sx * ex + er, ey - er * 1.3 - (sx > 0 ? 0 : er * 0.6)]], { color: '#1B1B2F', lw: 8 }); }
    else { G.line(ctx, [[-r * 0.2, r * 0.4], [r * 0.2, r * 0.4]], { color: '#1B1B2F', lw: 8 }); for (const sx of [-1, 1]) G.line(ctx, [[sx * ex - er, ey - er * 1.5], [sx * ex + er, ey - er * 1.5]], { color: '#1B1B2F', lw: 8 }); }
    ctx.restore();
    G.text(ctx, label, x, y + r + 64, { size: 46, fam: F, weight: 800, color: '#3A2A3A', align: 'center', boil: 0 });
  }
  function otak(ctx, t, s) {
    vgrad(ctx, '#2D2F5E', '#493A72');
    // the head silhouette
    G.ellipse(ctx, CX, 1000, 470, 520, { fill: '#F1C9A5' });
    G.ellipse(ctx, CX, 1000, 420, 470, { fill: '#F8E0C8' });
    // fear grows in the second bar and shoves logic aside
    const grow = ease.inOutQuad(clamp((t - T(5)) / (BEAT * 2)));
    const shake = t > T(5) ? Math.sin(t * 50) * 6 : 0;
    blob(ctx, CX + 170 + grow * 90, 960 + grow * 120, 120 - grow * 30, '#5B8DEF', 'calm', 'Logika', t, 1);
    blob(ctx, CX - 170 - grow * 30 + shake, 960 - grow * 40, 120 + grow * 90, '#EF5B5B', 'scared', 'Rasa takut', t, 2);
    // the fears it shouts (one per beat)
    const words = ['Ribet!', 'Takut gagal!', 'Bosen!', 'Nanti aja!'];
    words.forEach((w, i) => {
      const tw = T(5, i); const p = popIn(t, tw);
      if (p <= 0) return;
      const x = CX + (i % 2 ? 250 : -250), y = 1460 + i * 80 - (i % 2) * 40;
      ctx.save(); ctx.translate(x, y); ctx.scale(p, p); ctx.rotate((i % 2 ? 1 : -1) * 0.08);
      const ww = G.measure(ctx, w, 44, F, 800) + 50;
      G.rrect(ctx, -ww / 2, -50, ww, 74, 37, { fill: '#fff' });
      G.text(ctx, w, 0, 2, { size: 44, fam: F, weight: 800, color: '#D9534F', align: 'center', boil: 0 });
      ctx.restore();
    });
  }

  // ---------- 4. the phone and its little rewards ----------
  function hp(ctx, t, s) {
    vgrad(ctx, '#1B2142', '#262D57');
    dust(ctx, t, '#6F7BB8', 23);
    const k = lastOf(S.notifs, t);
    const since = k >= 0 ? t - S.notifs[k] : 1;
    const bump = 1 + 0.06 * Math.exp(-since * 12);
    // glow
    const g = ctx.createRadialGradient(CX, 1000, 40, CX, 1000, 520);
    g.addColorStop(0, `rgba(255,170,110,${0.35 + 0.25 * Math.exp(-since * 6)})`); g.addColorStop(1, 'rgba(255,170,110,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 400, W, 1200);
    ctx.save(); ctx.translate(CX, 1000); ctx.scale(bump * 1.35, bump * 1.35);
    G.rrect(ctx, -190, -340, 380, 680, 56, { fill: '#14182E' });
    G.rrect(ctx, -165, -310, 330, 620, 40, { fill: '#FFE3C7' });
    // feed cards scroll
    for (let i = 0; i < 6; i++) {
      const y = -280 + ((i * 170 - (t - T(6)) * 220) % 1020 + 1020) % 1020 - 120;
      if (y < -300 || y > 230) continue;
      G.rrect(ctx, -140, y, 280, 140, 18, { fill: i % 2 ? '#FFC9A3' : '#FFD7B8' });
    }
    ctx.restore();
    // badge counter
    if (k >= 0) {
      const p = 1 + 0.4 * Math.exp(-since * 14);
      ctx.save(); ctx.translate(CX + 256 * bump, 1000 - 459 * bump); ctx.scale(p, p);
      G.ellipse(ctx, 0, 0, 62, 62, { fill: '#F4733C' });
      G.text(ctx, String(k + 1), 0, 22, { size: 60, fam: F, weight: 800, color: '#fff', align: 'center', boil: 0 });
      ctx.restore();
    }
    // a heart / like / smile flies out on every chime
    const icons = ['heart', 'like', 'heart', 'star'];
    S.notifs.forEach((tn, i) => {
      const a = t - tn; if (a < 0 || a > 1.6) return;
      const ang = -Math.PI / 2 + (G.rnd(31, i, 1) - 0.5) * 2.2;
      const d = 330 + a * 300;
      const x = CX + Math.cos(ang) * d * 0.9, y = 1000 + Math.sin(ang) * d * 0.7 - a * 120;
      const sc = popIn(t, tn, 0.25) * (1 - clamp((a - 1.1) / 0.5));
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
      const kind = icons[i % icons.length];
      if (kind === 'heart') { ctx.fillStyle = '#F25C7A'; G.heart(ctx, 0, 0, 1.6); }
      else if (kind === 'star') G.star(ctx, 0, 0, 46, { fill: '#FFD23F' });
      else { G.ellipse(ctx, 0, 0, 52, 52, { fill: '#4F8CF7' }); G.text(ctx, '+1', 0, 16, { size: 44, fam: F, weight: 800, color: '#fff', align: 'center', boil: 0 }); }
      ctx.restore();
    });
  }

  // ---------- 5. "Solusinya?" ----------
  function tanya(ctx, t, s) {
    vgrad(ctx, '#121528', '#1D2140');
    const frozen = Math.min(t, ev.breath); // the world holds its breath
    const p = popIn(frozen, T(8), 0.35);
    ctx.save(); ctx.translate(CX, 980); ctx.scale(p, p); ctx.rotate(Math.sin(frozen * 6) * 0.04);
    G.text(ctx, '?', 0, 120, { size: 420, fam: F, weight: 800, color: '#FFD23F', align: 'center', boil: 0 });
    ctx.restore();
    G.text(ctx, 'Terus solusinya?', CX, 1360, { size: 78, fam: F, weight: 800, color: '#fff', align: 'center', boil: 0, alpha: clamp((t - T(8) - 0.15) / 0.3) });
    if (t >= ev.breath) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- 6. just start for 5 minutes ----------
  function mulai(ctx, t, s) {
    vgrad(ctx, '#FFF4DC', '#FFE1B0');
    G.rays(ctx, CX, 800, { n: 18, r0: 200, r1: 1400, color: 'rgba(255,200,120,0.35)', lw: 70, spin: (t - ev.drop) * 0.25 });
    // the timer: 5:00 counting down (fast, it's a cartoon)
    const left = Math.max(0, 300 - (t - ev.drop) * 18);
    const mm = Math.floor(left / 60), ss = Math.floor(left % 60);
    const beatP = pulse(t, ev.drop + Math.floor((t - ev.drop) / BEAT) * BEAT, 8);
    ctx.save(); ctx.translate(CX, 720); const sc = popIn(t, ev.drop, 0.4) * (1 + 0.03 * beatP); ctx.scale(sc, sc);
    G.ellipse(ctx, 0, 0, 230, 230, { fill: '#2F8F6A' });
    ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 24; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 200, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / 300)); ctx.stroke();
    G.text(ctx, `${mm}:${String(ss).padStart(2, '0')}`, 0, 38, { size: 110, fam: F, weight: 800, color: '#fff', align: 'center', boil: 0 });
    ctx.restore();
    // the checklist card
    const cardIn = ease.outCubic(clamp((t - ev.drop - 0.1) / 0.4));
    ctx.save(); ctx.translate(0, (1 - cardIn) * 500);
    G.rrect(ctx, 130, 1020, W - 260, 430, 30, { fill: '#fff' });
    S.checkItems.forEach((item, i) => {
      const y = 1100 + i * 94;
      const done = t >= S.checks[i];
      const p = done ? ease.outBack(clamp((t - S.checks[i]) / 0.25), 3) : 0;
      G.rrect(ctx, 180, y - 36, 56, 56, 12, { fill: done ? '#2F8F6A' : '#fff', stroke: '#2F8F6A', lw: 6 });
      if (p > 0) G.line(ctx, [[192, y - 8], [204 + 2 * p, y + 4 * p], [204 + 26 * p, y - 22 * p]], { color: '#fff', lw: 9 });
      G.text(ctx, item, 270, y + 6, { size: 46, fam: F, weight: done ? 800 : 600, color: done ? '#2A2A2A' : '#9A9A9A', boil: 0 });
    });
    ctx.restore();
  }

  // ---------- 7. end card ----------
  function akhir(ctx, t, s) {
    vgrad(ctx, '#2F8F6A', '#1F6B50');
    dust(ctx, t, '#9FE0C3', 41);
    const w1 = popIn(t, ev.end, 0.35), w2 = popIn(t, ev.end + BEAT, 0.35), w3 = popIn(t, ev.end + BEAT * 2.5, 0.35);
    const line = (str, y, p, size, color) => { if (p <= 0) return; ctx.save(); ctx.translate(CX, y); ctx.scale(p, p); G.text(ctx, str, 0, 0, { size, fam: F, weight: 800, color, align: 'center', boil: 0 }); ctx.restore(); };
    line('Yang berat itu', 760, w1, 84, '#FFFFFF');
    line('MULAI-nya,', 880, w2, 120, '#FFD23F');
    line('bukan ngerjainnya.', 1000, w2, 84, '#FFFFFF');
    if (w3 > 0) {
      ctx.save(); ctx.translate(CX, 1230); ctx.scale(w3, w3);
      G.rrect(ctx, -330, -58, 660, 96, 48, { fill: '#FFFFFF' });
      G.text(ctx, 'Simpan biar gak lupa', 0, 8, { size: 44, fam: F, weight: 800, color: '#1F6B50', align: 'center', boil: 0 });
      ctx.restore();
    }
  }

  const draw = Shots.film([
    { at: 0, draw: kamar, cam: Shots.push(1.0, 1.08) },
    { at: T(2), draw: jam, cam: Shots.push(1.0, 1.05) },
    { at: T(4), draw: otak, cam: Shots.push(1.02, 1.08) },
    { at: T(6), draw: hp, cam: Shots.push(1.0, 1.06) },
    { at: T(8), draw: tanya },
    { at: ev.drop, draw: mulai, in: 'flash', cam: Shots.shake(14, ev.drop) },
    { at: ev.end, draw: akhir, cam: Shots.push(1.0, 1.04) },
  ], { end: S.DURATION });

  Studio.film({
    draw(ctx, t) {
      globalThis.__ctx = ctx;
      draw(ctx, t);
      Subs.draw(ctx, t, S.subtitles, { style: 'box', size: 62, y: S.SAFE.y + 230 });
    },
    post: { paper: 0.15, vignette: 0.25, grain: 0.04 },
  });
})();
