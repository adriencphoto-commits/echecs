/* ============================================================
   QUATRE À LA SUITE : règles et recherche.
   Même interface que le moteur d'échecs, pour partager la partie,
   la pendule, la relecture et la liaison à deux.
   Case = rangée * 7 + colonne, rangée 0 en bas. Un coup = une colonne.
   ============================================================ */
const MOTEUR4 = function () {
  const LIGNES = [], PAR = Array.from({ length: 42 }, () => []);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    if (c + dc * 3 > 6 || r + dr * 3 > 5 || r + dr * 3 < 0) continue; const L = [0, 1, 2, 3].map(k => (r + dr * k) * 7 + c + dc * k); for (const s of L) PAR[s].push(LIGNES.length); LIGNES.push(L);
  }
  const NL = LIGNES.length, ORDRE = [3, 2, 4, 1, 5, 0, 6];
  let graine = 0x2545F491; const alea = () => { graine ^= graine << 13; graine ^= graine >>> 17; graine ^= graine << 5; return graine | 0; };
  const ZA = new Int32Array(84), ZB = new Int32Array(84); for (let i = 0; i < 84; i++) { ZA[i] = alea(); ZB[i] = alea(); }
  class Quatre {
    constructor(coups, miroir) { this.b = new Int8Array(42); this.h = new Int8Array(7); this.n = [new Int8Array(NL), new Int8Array(NL)]; this.miroir = miroir ? 1 : 0; this.raz(); if (coups) for (const c of coups) this.jouer(this.lire(c)); }
    raz() { this.b.fill(0); this.h.fill(0); this.n[0].fill(0); this.n[1].fill(0); this.trait = 0; this.pile = []; this.ha = this.hb = 0; }
    jouer(c) { const s = this.h[c] * 7 + c, t = this.trait; this.b[s] = t + 1; this.h[c]++; for (const l of PAR[s]) this.n[t][l]++; const z = t * 42 + s; this.ha ^= ZA[z]; this.hb ^= ZB[z]; this.pile.push({ m: c, s }); this.trait = t ^ 1; return true; }
    annuler() { const { m: c, s } = this.pile.pop(), t = this.trait ^= 1; this.b[s] = 0; this.h[c]--; for (const l of PAR[s]) this.n[t][l]--; const z = t * 42 + s; this.ha ^= ZA[z]; this.hb ^= ZB[z]; }
    legaux() { const L = []; for (const c of ORDRE) if (this.h[c] < 6) L.push(c); return L; }
    // poser dans la colonne c ferait-il quatre pour le camp t ?
    gagne(c, t) { const s = this.h[c] * 7 + c, n = this.n[t]; for (const l of PAR[s]) if (n[l] === 3) return true; return false; }
    ligne() { // cases alignées par le dernier coup
      const d = this.pile[this.pile.length - 1]; if (!d) return null; const n = this.n[this.trait ^ 1], L = new Set(); for (const l of PAR[d.s]) if (n[l] === 4) LIGNES[l].forEach(s => L.add(s)); return L.size ? [...L] : null;
    }
    fin() { return this.ligne() ? 'aligne' : this.pile.length === 42 ? 'plein' : null; }
    echec() { return false; } materiel() { return 0; }
    lire(t) { const c = typeof t === 'string' && /^[1-7]$/.test(t) ? +t - 1 : -1; return c >= 0 && this.h[c] < 6 ? c : null; }
    ecrire(c) { return '' + (c + 1); }
    noter(c) { return 'colonne ' + (this.miroir ? 7 - c : c + 1); } // comptée depuis la gauche du joueur
  }

  /* ---------- recherche ---------- */
  const MAT = 30000, TB = 1 << 19, tH = new Int32Array(TB), tV = new Int16Array(TB), tD = new Int8Array(TB), tF = new Uint8Array(TB), tM = new Int8Array(TB), maintenant = () => performance.now(); let noeuds = 0, stop = 0, coupe = false, car = null;
  // valeur pour le camp au trait. Une ligne de trois compte plus si son trou tombe sur une bonne rangée :
  // impaire pour celui qui commence, paire pour l'autre, car c'est lui qui la remplira en fin de partie.
  function evaluer(j) {
    let v = 0; const a = j.n[0], b = j.n[1], B = j.b;
    for (let l = 0; l < NL; l++) {
      const x = a[l], y = b[l]; if (x ? y : !y) continue; const n = x || y, L = LIGNES[l]; let s = 0;
      if (n === 1) s = 1; else if (n === 2) s = 6; else { let t = 0; while (B[L[t]]) t++; const r = L[t] / 7 | 0; s = x ? (r & 1 ? 20 : 48) : (r & 1 ? 44 : 20); if (r - j.h[L[t] % 7] > 0) s += 6; }
      v += x ? s : -s;
    } for (let r = 0; r < 6; r++) { const q = B[r * 7 + 3]; if (q) v += q === 1 ? 5 : -5; } return j.trait ? -v : v;
  }
  function cherche(j, d, a, b, ply) {
    if ((++noeuds & 1023) === 0 && maintenant() > stop) coupe = true; if (coupe) return 0; if (j.pile.length === 42) return 0;
    const t = j.trait, h = j.h; let force = -1, menaces = 0; for (let c = 0; c < 7; c++) { if (h[c] > 5) continue; if (j.gagne(c, t)) return MAT - ply - 1; if (j.gagne(c, t ^ 1)) { menaces++; force = c; } }
    if (menaces > 1) return ply + 2 - MAT; if (d <= 0 && force < 0) return evaluer(j);
    const i = j.ha & TB - 1; let tt = -1; if (tH[i] === j.hb && tF[i]) { tt = tM[i]; if (tD[i] >= d) { let s = tV[i]; if (s > MAT - 100) s -= ply; else if (s < 100 - MAT) s += ply; if (tF[i] === 1 || (tF[i] === 2 && s >= b) || (tF[i] === 3 && s <= a)) return s; } }
    let v = -MAT * 2, best = -1; const a0 = a;
    for (let k = -1; k < 7; k++) {
      let c; if (force >= 0) { if (k > -1) break; c = force; } else if (k < 0) { if (tt < 0 || h[tt] > 5) continue; c = tt; } else { c = ORDRE[k]; if (c === tt || h[c] > 5) continue; }
      j.jouer(c); const s = -cherche(j, d - 1, -b, -a, ply + 1); j.annuler(); if (coupe) return 0; if (s > v) { v = s; best = c; if (s > a) a = s; if (a >= b) break; }
    }
    let s = v; if (s > MAT - 100) s += ply; else if (s < 100 - MAT) s -= ply; tH[i] = j.hb; tV[i] = s; tD[i] = Math.min(d, 100); tM[i] = best; tF[i] = v >= b ? 2 : v > a0 ? 1 : 3; return v;
  }
  function reflechir(j, prof, ms, large) { // note de chaque colonne, la meilleure d'abord
    coupe = false; noeuds = 0; stop = maintenant() + ms; let L = j.legaux().map(m => ({ m, s: 0 })), garde = L; if (!L.length) return []; prof = Math.min(prof, 42 - j.pile.length);
    for (let d = 1; d <= prof; d++) {
      let a = -MAT * 2; const N = [];
      for (const x of L) { let s; if (j.gagne(x.m, j.trait)) s = MAT - 1; else { j.jouer(x.m); s = -cherche(j, d - 1, -MAT * 2, large ? MAT * 2 : -a, 1); j.annuler(); } if (coupe) break; N.push({ m: x.m, s }); if (s > a) a = s; }
      if (coupe) { if (N.length && !large) { const t = N.reduce((q, x) => x.s > q.s ? x : q); garde = [t, ...garde.filter(x => x.m !== t.m)]; } break; }
      N.forEach((x, i) => { x.o = i; }); N.sort((x, y) => y.s - x.s || x.o - y.o); garde = L = N; reflechir.prof = d; if (Math.abs(L[0].s) > MAT - 100 && !large) break; if (large && L.every(x => Math.abs(x.s) > MAT - 100)) break;
    }
    return garde;
  }

  /* ---------- les habitués ---------- */
  // profondeur, temps, hésitation, chance de ne pas voir une menace
  const NIVEAU = [{ p: 1, ms: 300, ec: 26, rate: 0.30 }, { p: 4, ms: 500, ec: 11, rate: 0.05 }, { p: 9, ms: 1200, ec: 4, rate: 0 }, { p: 42, ms: 2400, ec: 0, rate: 0 }];
  // goût pour une colonne : attaque, défense, centre, bords
  function gout(j, c, style) {
    const s = j.h[c] * 7 + c, t = j.trait, moi = j.n[t], lui = j.n[t ^ 1]; let at = 0, df = 0; for (const l of PAR[s]) { if (!lui[l]) at += moi[l] * moi[l] + 0.2; if (!moi[l]) df += lui[l] * lui[l]; }
    return style === 'gege' ? at * 2.2 : style === 'mado' ? df * 2.2 : style === 'nino' ? at + (c !== 3 ? 3 : 0) + (at > 4 && df > 2 ? 4 : 0) : (at + df) * 0.6;
  }
  function coupBot(coups, niveau, style) {
    const j = new Quatre(coups), n = NIVEAU[niveau], t = j.trait, L = j.legaux(); const rate = Math.random() < n.rate;
    for (const c of L) if (j.gagne(c, t)) return { c: j.ecrire(c), s: MAT }; if (!rate) for (const c of L) if (j.gagne(c, t ^ 1)) return { c: j.ecrire(c), s: 0 };
    if (coups.length < 2 && niveau > 1) return { c: '4' }; tF.fill(0);
    if (!n.ec) { const R = reflechir(j, n.p, n.ms, false); return { c: j.ecrire(R[0].m), s: R[0].s, prof: reflechir.prof, n: noeuds }; }
    const R = reflechir(j, rate ? 1 : n.p, n.ms, true), best = R[0].s; let q = -1e9, u = R[0]; if (best > MAT - 100) return { c: j.ecrire(u.m), s: best };
    for (const x of R) { if (x.s < best - n.ec * 2.4) continue; const v = x.s + (Math.random() + Math.random() - 1) * n.ec * 1.6 + gout(j, x.m, style) * [1.6, 1, 0.45, 0][niveau]; if (v > q) { q = v; u = x; } } return { c: j.ecrire(u.m), s: u.s, prof: reflechir.prof };
  }
  function conseil(coups, ms = 900) { const j = new Quatre(coups); tF.fill(0); const R = reflechir(j, 42, ms, false); return R.length ? { c: j.ecrire(R[0].m), s: R[0].s } : null; }
  function relire(coups, suivi, ms = 110) {
    const j = new Quatre(); tF.fill(0);
    for (let i = 0; i <= coups.length; i++) { const f = j.fin(), R = f ? [] : reflechir(j, 12, ms, false), s = R.length ? R[0].s : f === 'aligne' ? -MAT : 0; suivi(i, j.trait ? -s : s, R.length ? j.ecrire(R[0].m) : ''); if (i < coups.length) j.jouer(j.lire(coups[i])); }
  }
  return { Quatre, coupBot, conseil, relire, reflechir, evaluer, NIVEAU, noeuds: () => noeuds };
};
if (typeof module !== 'undefined') module.exports = { MOTEUR4 };
