/* ============================================================
   SONS : tout est synthétisé, placé là où ça se passe.
   ============================================================ */
class Son {
  constructor() { this.on = true; }
  init() {
    if (this.ctx) { this.ctx.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.ctx = new A(); this.charger();
    this.out = c.createDynamicsCompressor(); this.out.connect(c.destination); const n = c.sampleRate, b = this.noise = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  /* sons enregistrés du dossier sons/ (créés avec ElevenLabs) ; si un fichier manque, le son synthétisé joue à sa place */
  charger() { this.e = {}; for (const n of ['hamster', 'terrier', 'baleine', 'elephant', 'girafe', 'capybara', 'lapin', 'chamois', 'pingouin', 'marmotte', 'chinchilla', 'ours']) fetch('sons/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => b && this.ctx.decodeAudioData(b)).then(b => { if (b) { this.e[n] = b; if (this.charge) this.charge(n); } }).catch(() => { }); }
  jouer(n, o, g = 1, r = 1) { const b = this.e[n], c = this.ctx; if (!b) return false; const s = c.createBufferSource(), a = c.createGain(); s.buffer = b; s.playbackRate.value = r; a.gain.value = g; s.connect(a).connect(o); s.start(); return true; }
  get ok() { return this.ctx && this.on; }
  lieu(v) { const p = this.ctx.createPanner(); p.panningModel = 'equalpower'; p.refDistance = 0.8; p.rolloffFactor = 0.7; if (p.positionX) { p.positionX.value = v.x; p.positionY.value = v.y; p.positionZ.value = v.z; } else p.setPosition(v.x, v.y, v.z); p.connect(this.out); setTimeout(() => p.disconnect(), 4000); return p; }
  listener(p, f, u) { if (!this.ctx) return; const l = this.ctx.listener; if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upX.value = u.x; l.upY.value = u.y; l.upZ.value = u.z; } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); } }
  tone(dst, f, dur, g, type = 'sine', f1, delay = 0) { const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.002); a.gain.exponentialRampToValueAtTime(1e-4, t + dur); o.connect(a).connect(dst); o.start(t); o.stop(t + dur + 0.02); }
  burst(dst, f, q, dur, g, delay = 0) { const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.0015); a.gain.exponentialRampToValueAtTime(1e-4, t + dur); s.connect(b).connect(a).connect(dst); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02); }
  pose(v, poids = 1, fort = 1, delay = 0) { // feutre et bois plein : un « toc » mat, plus grave pour les grosses pièces
    if (!this.ok) return; const p = this.lieu(v), r = (0.95 + Math.random() * 0.1) / (0.8 + poids * 0.25); this.tone(p, 330 * r, 0.075, 0.55 * fort, 'triangle', 185 * r, delay); this.tone(p, 790 * r, 0.03, 0.16 * fort, 'sine', 560, delay); this.burst(p, 1350 * r, 0.8, 0.028, 0.75 * fort, delay); this.burst(p, 300, 0.7, 0.07, 0.4 * fort, delay);
  }
  prise(v, w) { this.pose(v, 1.2, 1.15); this.pose(w || v, 0.8, 0.5, 0.42); }
  leve(v) { if (this.ok) this.burst(this.lieu(v), 2400, 0.7, 0.05, 0.10); }
  clac(v) { if (!this.ok) return; const p = this.lieu(v); this.burst(p, 2900, 1.4, 0.02, 0.6); this.tone(p, 1250, 0.03, 0.18, 'triangle', 800); this.burst(p, 1500, 1, 0.03, 0.4, 0.045); }
  tac(v, haut) { if (this.ok) this.burst(this.lieu(v), haut ? 3900 : 3300, 6, 0.018, 0.10); }
  cloche(v) { if (!this.ok) return; const p = this.lieu(v); this.burst(p, 3000, 1, 0.012, 0.4); for (const [f, a, d] of [[2093, 0.22, 1.9], [2101, 0.14, 1.7], [4310, 0.10, 1.1], [6580, 0.06, 0.6], [1046, 0.05, 0.9]]) this.tone(p, f, d, a); }
  echec(v) { if (!this.ok) return; const p = this.lieu(v); this.tone(p, 587, 0.22, 0.13, 'triangle'); this.tone(p, 698, 0.32, 0.13, 'triangle', 0, 0.11); }
  roi(v) { if (!this.ok) return; const p = this.lieu(v); for (const [d, g] of [[0, 1], [0.13, 0.45], [0.21, 0.22], [0.27, 0.1]]) { this.tone(p, 260, 0.09, 0.6 * g, 'triangle', 150, d); this.burst(p, 1100, 0.7, 0.04, 0.8 * g, d); } }
  jeton(v, fort = 1, h = 0) { // bakélite sur laiton, plus clair quand la colonne est haute
    if (!this.ok) return; const p = this.lieu(v), r = (0.96 + Math.random() * 0.08) * (1 + h * 0.05); this.burst(p, 3100 * r, 1.6, 0.018, 0.55 * fort); this.tone(p, 1480 * r, 0.05, 0.20 * fort, 'triangle', 1120 * r); this.tone(p, 2750 * r, 0.09, 0.05 * fort, 'sine'); this.burst(p, 420, 0.8, 0.06, 0.45 * fort);
  }
  note(i) { if (this.ok) { const f = [523, 659, 784, 1047, 1175, 1319, 1568][i] || 1568; this.tone(this.out, f, 0.55, 0.12, 'triangle'); this.tone(this.out, f * 2, 0.3, 0.04, 'sine'); } }
  tick(hi) { if (this.ok) this.tone(this.out, hi ? 1180 : 820, 0.05, 0.06, 'triangle'); }
  cri(v, t, noir) { // petit cri de l'animal, tout doux
    if (!this.ok) return; const p = this.lieu(v), r = 0.94 + Math.random() * 0.12; if (this.jouer([['', 'hamster', 'terrier', 'baleine', 'elephant', 'girafe', 'capybara'], ['', 'lapin', 'chamois', 'pingouin', 'marmotte', 'chinchilla', 'ours']][noir ? 1 : 0][t], p, 1, r)) return; const T = (a, b, d, g, k, w) => this.tone(p, a * r, d, g, k || 'triangle', b * r, w || 0);
    if (t === 1) { T(1500, 2300, 0.07, 0.10, 'sine'); T(1900, 1500, 0.06, 0.07, 'sine', 0.08); }
    else if (t === 2 && !noir) { T(420, 230, 0.10, 0.22, 'sawtooth'); this.burst(p, 900, 0.8, 0.07, 0.30); } else if (t === 2) { T(620, 540, 0.05, 0.10, 'square'); T(640, 520, 0.05, 0.10, 'square', 0.08); T(600, 480, 0.09, 0.10, 'square', 0.16); }
    else if (t === 3 && !noir) { T(260, 520, 0.32, 0.20, 'sine'); T(520, 330, 0.30, 0.16, 'sine', 0.28); } else if (t === 3) { T(410, 520, 0.11, 0.13, 'sawtooth'); T(560, 380, 0.22, 0.13, 'sawtooth', 0.13); }
    else if (t === 4 && !noir) { T(330, 620, 0.16, 0.13, 'sawtooth'); T(620, 560, 0.22, 0.12, 'sawtooth', 0.13); } else if (t === 4) { for (const k of [0, 0.09, 0.18]) T(2300 + k * 900, 2700, 0.06, 0.07, 'sine', k); }
    else if (t === 5) { T(noir ? 1250 : 520, noir ? 1700 : 640, 0.12, 0.10, 'sine'); T(noir ? 1500 : 640, noir ? 1100 : 480, 0.16, 0.09, 'sine', 0.12); }
    else { T(noir ? 170 : 240, noir ? 110 : 300, 0.30, 0.26, noir ? 'sawtooth' : 'triangle'); if (!noir) T(300, 210, 0.24, 0.2, 'triangle', 0.24); }
  }
  boing(v) { if (this.ok) { const p = this.lieu(v); this.tone(p, 190, 0.16, 0.22, 'sine', 420); this.burst(p, 700, 0.8, 0.04, 0.35); } }
  final(q) { if (this.ok) (q === 0 ? [392, 494, 587, 784] : q === 1 ? [392, 349, 311, 262] : [392, 440, 392, 440]).forEach((f, i) => this.tone(this.out, f, 0.4, 0.13, 'triangle', 0, i * 0.14)); }
}
