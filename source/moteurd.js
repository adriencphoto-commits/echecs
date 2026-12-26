/* ============================================================
   DAMES : règles françaises (internationales) et recherche.
   Damier de 100 cases, prise obligatoire et majoritaire, le pion
   prend aussi en arrière, la dame est volante. Même interface que
   les deux autres moteurs. Case = (rang + 1) * 16 + colonne + 1,
   rang 0 du côté des blancs. Codes : 1 pion, 2 dame, + 8 noir.
   Un coup : { de, vers, via, pris, dame }.
   ============================================================ */
const MOTEURD = function () {
  const BORD = 99, DIR = [15, 17, -15, -17], CASES = [], NUM = new Uint8Array(192); // CASES[n - 1] : case numéro n
  for (let R = 0; R < 10; R++) for (let c = R % 2 ? 0 : 1; c < 10; c += 2) { const s = (10 - R) * 16 + c + 1; CASES.push(s); NUM[s] = CASES.length; }
  let graine = 0x1F3A5C7; const alea = () => { graine ^= graine << 13; graine ^= graine >>> 17; graine ^= graine << 5; return graine | 0; };
  const ZA = new Int32Array(192 * 11), ZB = new Int32Array(192 * 11); for (let i = 0; i < ZA.length; i++) { ZA[i] = alea(); ZB[i] = alea(); }
  const pris0 = new Uint8Array(192);
  class Dames {
    constructor(coups) { this.b = new Int8Array(192).fill(BORD); this.raz(); if (coups) for (const c of coups) this.jouer(this.lire(c)); }
    raz() { for (const s of CASES) this.b[s] = 0; for (let n = 0; n < 20; n++) { this.b[CASES[n]] = 9; this.b[CASES[49 - n]] = 1; } this.calme = 0; this.duel = 0; this.trait = 0; this.pile = []; this.ha = this.hb = 0; for (const s of CASES) if (this.b[s]) this.z(s, this.b[s]); this.cles = [this.ha + ':' + this.hb]; }
    z(s, p) { this.ha ^= ZA[s * 11 + p]; this.hb ^= ZB[s * 11 + p]; }
    // toutes les rafles d'une pièce, la case de départ étant libérée
    rafles(s, dame, noir, via, pris, L) {
      const b = this.b; let suite = false; for (const d of DIR) {
        let t = s + d; if (dame) while (b[t] === 0) t += d; const p = b[t]; if (p === BORD || p === 0 || (p >> 3) === noir || pris0[t]) continue; let v = t + d; if (b[v] !== 0) continue; suite = true; pris0[t] = 1; pris.push(t);
        do { via.push(v); this.rafles(v, dame, noir, via, pris, L); via.pop(); v += d; } while (dame && b[v] === 0); pris.pop(); pris0[t] = 0;
      }
      if (!suite && pris.length) { if (pris.length > L.max) { L.max = pris.length; L.length = 0; } if (pris.length === L.max) L.push({ de: L.de, vers: s, via: via.slice(), pris: pris.slice(), dame: false }); }
    }
    coups() {
      const b = this.b, n = this.trait, L = []; L.max = 0;
      for (const s of CASES) { const p = b[s]; if (!p || p >> 3 !== n) continue; b[s] = 0; L.de = s; this.rafles(s, (p & 7) === 2, n, [], [], L); b[s] = p; }
      const haut = n ? 1 : 10; if (L.length) { // deux chemins pour les mêmes prises ne font qu'un coup
        let G = L; if (L.max > 1 && L.length > 1) { const vus = new Set(); G = L.filter(m => { let k = m.de * 192 + m.vers, h = 0; for (const t of m.pris) { k ^= ZA[t * 11]; h ^= ZB[t * 11]; } k += ':' + h; if (vus.has(k)) return false; vus.add(k); return true; }); }
        for (const m of G) m.dame = (b[m.de] & 7) === 1 && m.vers >> 4 === haut; return G; }
      const av = n ? [-15, -17] : [15, 17]; for (const s of CASES) { const p = b[s]; if (!p || p >> 3 !== n) continue; if ((p & 7) === 1) { for (const d of av) if (b[s + d] === 0) L.push({ de: s, vers: s + d, via: null, pris: null, dame: s + d >> 4 === haut }); } else for (const d of DIR) for (let t = s + d; b[t] === 0; t += d) L.push({ de: s, vers: t, via: null, pris: null, dame: false }); }
      return L;
    }
    legaux(s) { const L = this.coups(); return s === undefined ? L : L.filter(m => m.de === s); }
    avance(m) { const b = this.b, p = b[m.de], q = m.dame ? p + 1 : p; m.p = p; b[m.de] = 0; this.z(m.de, p); if (m.pris) { m.c = m.pris.map(t => b[t]); for (const t of m.pris) { this.z(t, b[t]); b[t] = 0; } } b[m.vers] = q; this.z(m.vers, q); this.trait ^= 1; this.ha ^= 0x5A5A5A5; this.hb ^= 0x3C3C3C3; }
    recule(m) { const b = this.b, q = b[m.vers]; this.trait ^= 1; this.ha ^= 0x5A5A5A5; this.hb ^= 0x3C3C3C3; b[m.vers] = 0; this.z(m.vers, q); if (m.pris) m.pris.forEach((t, i) => { b[t] = m.c[i]; this.z(t, m.c[i]); }); b[m.de] = m.p; this.z(m.de, m.p); }
    compte() { const c = [0, 0, 0, 0]; for (const s of CASES) { const p = this.b[s]; if (p) c[(p >> 3) * 2 + (p & 7) - 1]++; } return c; } // pions et dames blancs, puis noirs
    jouer(m) { this.pile.push({ m, calme: this.calme, duel: this.duel }); this.avance(m); this.calme = m.pris || (m.p & 7) === 1 ? 0 : this.calme + 1; const [a, A, c, C] = this.compte(), t = a + A, u = c + C, seul = (t === 1 && A && u <= 3 && C) || (u === 1 && C && t <= 3 && A); this.duel = seul ? (m.pris || m.dame ? 1 : this.duel + 1) : 0; this.cles.push(this.ha + ':' + this.hb); return true; }
    annuler() { const x = this.pile.pop(); this.cles.pop(); this.recule(x.m); this.calme = x.calme; this.duel = x.duel; }
    fin() { if (!this.coups().length) return 'bloque'; const k = this.cles[this.cles.length - 1]; let n = 0; for (const c of this.cles) if (c === k) n++; if (n > 2) return 'repetition'; if (this.calme >= 50) return 'vingtcinq'; if (this.duel) { const [a, A, c, C] = this.compte(); if (this.duel > (a + A + c + C > 3 ? 32 : 10)) return 'finale'; } return null; }
    echec() { return false; } materiel() { const [a, A, c, C] = this.compte(); return a + A * 3 - c - C * 3; }
    ecrire(m) { return NUM[m.de] + (m.pris ? 'x' + m.via.map(s => NUM[s]).join('x') : '-' + NUM[m.vers]); }
    lire(t) { return typeof t === 'string' && t.length < 80 && this.coups().find(m => this.ecrire(m) === t) || null; }
    noter(m) { return NUM[m.de] + (m.pris ? ' x ' : '-') + NUM[m.vers]; }
  }

  /* ---------- recherche ---------- */
  const MAT = 30000, TB = 1 << 18, tH = new Int32Array(TB), tV = new Int16Array(TB), tD = new Int8Array(TB), tF = new Uint8Array(TB), tM = new Int32Array(TB), maintenant = () => performance.now(); let noeuds = 0, stop = 0, coupe = false; const hist = new Int32Array(192 * 192);
  const VAL = new Int16Array(192 * 11); for (const s of CASES) { // position : avancer, tenir le centre, garder sa ligne de dame
    const r = (s >> 4) - 1, f = (s & 15) - 1, c = 4 - Math.abs(f - 4.5), P = (a, bord) => 100 + a * 2 + (a > 6 ? (a - 6) * 9 : 0) + c * (a > 2 && a < 7 ? 2.2 : 1) - (bord ? 2 : 0) + (a === 0 ? 9 : 0); VAL[s * 11 + 1] = P(r, f === 0 || f === 9); VAL[s * 11 + 9] = -P(9 - r, f === 0 || f === 9); const D = 290 + c * 2 + (r === f ? 14 : 0); VAL[s * 11 + 2] = D; VAL[s * 11 + 10] = -D;
  }
  function evaluer(j) {
    const b = j.b; let v = 0, n = 0, g = 0, h = 0; for (let i = 0; i < 50; i++) { const s = CASES[i], p = b[s]; if (!p) continue; n++; v += VAL[s * 11 + p]; const f = (s & 15) - 5.5; if (p === 1) { g += f; if (b[s - 15] === 1) v += 3; if (b[s - 17] === 1) v += 3; } else if (p === 9) { h += f; if (b[s + 15] === 9) v -= 3; if (b[s + 17] === 9) v -= 3; } }
    v -= Math.abs(g) * 0.9; v += Math.abs(h) * 0.9; v = v * (1 + (40 - n) * 0.004); return Math.round(j.trait ? -v : v) + 3;
  }
  function cherche(j, d, a, b, ply) {
    if ((++noeuds & 511) === 0 && maintenant() > stop) coupe = true; if (coupe) return 0; const L = j.coups(); if (!L.length) return ply - MAT; const force = !!L[0].pris; if ((d <= 0 && !force) || ply > 60) return evaluer(j); if (L.length === 1 && ply < 24 && d > 0) d++;
    const i = j.ha & TB - 1; let tt = 0; if (tH[i] === j.hb && tF[i]) { tt = tM[i]; if (tD[i] >= d) { let s = tV[i]; if (s > MAT - 200) s -= ply; else if (s < 200 - MAT) s += ply; if (tF[i] === 1 || (tF[i] === 2 && s >= b) || (tF[i] === 3 && s <= a)) return s; } }
    if (L.length > 1) { for (const m of L) m.o = m.de * 192 + m.vers === tt ? 1e9 : hist[m.de * 192 + m.vers] + (m.dame ? 5e5 : 0); L.sort((x, y) => y.o - x.o); }
    let v = -MAT * 2, best = 0; const a0 = a; let k = 0; for (const m of L) { j.avance(m); let s; if (k++ && d > 2 && b - a > 1) { s = -cherche(j, d - 1, -a - 1, -a, ply + 1); if (s > a && s < b) s = -cherche(j, d - 1, -b, -a, ply + 1); } else s = -cherche(j, d - 1, -b, -a, ply + 1); j.recule(m); if (coupe) return 0; if (s > v) { v = s; best = m.de * 192 + m.vers; if (s > a) a = s; if (a >= b) { if (!m.pris) hist[best] = Math.min(4e5, hist[best] + d * d); break; } } }
    let s = v; if (s > MAT - 200) s += ply; else if (s < 200 - MAT) s -= ply; tH[i] = j.hb; tV[i] = s; tD[i] = clampD(d); tM[i] = best; tF[i] = v >= b ? 2 : v > a0 ? 1 : 3; return v;
  }
  const clampD = d => d < -20 ? -20 : d > 100 ? 100 : d;
  function reflechir(j, prof, ms, large) { // note de chaque coup, le meilleur d'abord
    coupe = false; noeuds = 0; stop = maintenant() + ms; hist.fill(0); let L = j.coups().map(m => ({ m, s: 0 })), garde = L; if (L.length < 2) return L.map(x => { j.avance(x.m); x.s = -evaluer(j); j.recule(x.m); return x; });
    for (let d = 1; d <= prof; d++) {
      let a = -MAT * 2; const N = []; for (const x of L) { j.avance(x.m); const vu = j.cles.includes(j.ha + ':' + j.hb); let s = -cherche(j, d - 1, -MAT * 2, large ? MAT * 2 : -a, 1); j.recule(x.m); if (coupe) break; if (vu && Math.abs(s) < 2000) s = Math.round(s * 0.5); N.push({ m: x.m, s }); if (s > a) a = s; }
      if (coupe) { if (N.length && !large) { const t = N.reduce((q, x) => x.s > q.s ? x : q); garde = [t, ...garde.filter(x => x.m !== t.m)]; } break; } N.forEach((x, i) => { x.o = i; }); N.sort((x, y) => y.s - x.s || x.o - y.o); garde = L = N; reflechir.prof = d; if (Math.abs(L[0].s) > MAT - 200) break;
    } return garde;
  }

  /* ---------- les habitués ---------- */
  const NIVEAU = [{ p: 1, ms: 300, ec: 70 }, { p: 4, ms: 600, ec: 24 }, { p: 7, ms: 1300, ec: 7 }, { p: 60, ms: 2400, ec: 0 }];
  function gout(j, m, style) { const n = j.trait, r = (m.vers >> 4) - 1, a = n ? 9 - r : r, c = 4 - Math.abs((m.vers & 15) - 5.5); return style === 'gege' ? a * 1.8 : style === 'mado' ? (9 - a) * 1.4 + c : style === 'nino' ? (m.pris ? 0 : c * 1.2) + (((m.de * 7 + m.vers) % 5) * 1.6) : c; }
  function coupBot(coups, niveau, style) {
    const j = new Dames(coups), n = NIVEAU[niveau]; tF.fill(0); const R = reflechir(j, n.p, n.ms, n.ec > 0), best = R[0].s; if (!n.ec || R.length === 1) return { c: j.ecrire(R[0].m), s: best, prof: reflechir.prof, n: noeuds };
    let q = -1e9, u = R[0]; for (const x of R) { if (x.s < best - n.ec * 2.2) continue; const v = x.s + (Math.random() + Math.random() - 1) * n.ec * 1.5 + gout(j, x.m, style) * [2, 1.5, 0.8][niveau]; if (v > q) { q = v; u = x; } } return { c: j.ecrire(u.m), s: u.s, prof: reflechir.prof };
  }
  function conseil(coups, ms = 900) { const j = new Dames(coups); tF.fill(0); const R = reflechir(j, 60, ms, false); return R.length ? { c: j.ecrire(R[0].m), s: R[0].s } : null; }
  function relire(coups, suivi, ms = 110) { const j = new Dames(); tF.fill(0); for (let i = 0; i <= coups.length; i++) { const f = j.fin(), R = f ? [] : reflechir(j, 14, ms, false), s = R.length ? R[0].s : f === 'bloque' ? -MAT : 0; suivi(i, j.trait ? -s : s, R.length ? j.ecrire(R[0].m) : ''); if (i < coups.length) j.jouer(j.lire(coups[i])); } }
  return { Dames, CASES, NUM, coupBot, conseil, relire, reflechir, NIVEAU };
};
if (typeof module !== 'undefined') module.exports = { MOTEURD };
