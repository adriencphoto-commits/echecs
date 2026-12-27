/* ============================================================
   CHICANE : règles et recherche. Damier de 9 cases sur 9, un pion
   et dix barrières chacun. À son tour, on avance d'une case ou on
   pose une barrière, sans jamais fermer tout passage. Même interface
   que les autres moteurs. Case = rang * 9 + colonne, rang 0 du côté
   des blancs. Un coup est un nombre : 1 + case pour le pion,
   100 + croisement pour une barrière couchée (elle sépare deux rangs),
   200 + croisement pour une barrière debout. Croisement = rang * 8 + colonne.
   ============================================================ */
const MOTEURC = function () {
  const L9 = 'abcdefghi', LOIN = 255; let graine = 0x2B7E151; const alea = () => { graine ^= graine << 13; graine ^= graine >>> 17; graine ^= graine << 5; return graine | 0; };
  const ZA = new Int32Array(300 + 162 + 22), ZB = new Int32Array(300 + 162 + 22); for (let i = 0; i < ZA.length; i++) { ZA[i] = alea(); ZB[i] = alea(); }
  const file = new Uint8Array(81);
  class Chicane {
    constructor(coups) { this.p = [0, 0]; this.r = [10, 10]; this.X = new Uint8Array(64); this.hb = new Uint8Array(81); this.vb = new Uint8Array(81); this.raz(); if (coups) for (const c of coups) this.jouer(this.lire(c)); }
    raz() { this.p[0] = 4; this.p[1] = 76; this.r[0] = this.r[1] = 10; this.X.fill(0); this.hb.fill(0); this.vb.fill(0); this.trait = 0; this.pile = []; this.ha = this.hb2 = 0; this.cles = [this.cle()]; } // hb, vb : passage fermé au-dessus, à droite d'une case
    cle() { return this.p[0] + ',' + this.p[1] + ',' + this.trait + ',' + this.X.join(''); }
    // distance de chaque case au bord visé par un camp, sans compter les pions
    champ(c, D = new Uint8Array(81)) {
      const { hb, vb } = this; D.fill(LOIN); let a = 0, b = 0; const r0 = c ? 0 : 72; for (let i = 0; i < 9; i++) { D[r0 + i] = 0; file[b++] = r0 + i; }
      while (a < b) { const s = file[a++], d = D[s] + 1, f = s % 9; if (s < 72 && !hb[s] && D[s + 9] === LOIN) { D[s + 9] = d; file[b++] = s + 9; } if (s > 8 && !hb[s - 9] && D[s - 9] === LOIN) { D[s - 9] = d; file[b++] = s - 9; } if (f < 8 && !vb[s] && D[s + 1] === LOIN) { D[s + 1] = d; file[b++] = s + 1; } if (f && !vb[s - 1] && D[s - 1] === LOIN) { D[s - 1] = d; file[b++] = s - 1; } }
      return D;
    }
    ouvert(s, k) { return k === 0 ? s < 72 && !this.hb[s] : k === 1 ? s % 9 < 8 && !this.vb[s] : k === 2 ? s > 8 && !this.hb[s - 9] : s % 9 > 0 && !this.vb[s - 1]; } // haut, droite, bas, gauche
    pas(c = this.trait) { // cases où le pion peut aller : tout droit, par-dessus l'autre, ou de biais si le saut est bouché
      const s = this.p[c], o = this.p[c ^ 1], V = [9, 1, -9, -1], L = []; for (let k = 0; k < 4; k++) { if (!this.ouvert(s, k)) continue; const t = s + V[k]; if (t !== o) { L.push(t); continue; } if (this.ouvert(t, k)) { L.push(t + V[k]); continue; } for (const q of [k + 1 & 3, k + 3 & 3]) if (this.ouvert(t, q)) L.push(t + V[q]); } return [...new Set(L)];
    }
    libre(m) { const v = m >= 200, i = m - (v ? 200 : 100), r = i >> 3, c = i & 7, s = r * 9 + c; return !this.X[i] && (v ? !this.vb[s] && !this.vb[s + 9] : !this.hb[s] && !this.hb[s + 1]); } // place libre, sans croiser ni chevaucher
    mur(m, q) { const v = m >= 200, i = m - (v ? 200 : 100), s = (i >> 3) * 9 + (i & 7); this.X[i] = q ? v ? 2 : 1 : 0; if (v) this.vb[s] = this.vb[s + 9] = q; else this.hb[s] = this.hb[s + 1] = q; }
    passe(m) { this.mur(m, 1); const ok = this.champ(0)[this.p[0]] < LOIN && this.champ(1)[this.p[1]] < LOIN; this.mur(m, 0); return ok; } // chacun garde un chemin
    // '' si la barrière peut se poser ici, sinon la raison
    refus(m) { return !this.r[this.trait] ? 'vide' : !this.libre(m) ? 'occupe' : !this.passe(m) ? 'ferme' : ''; }
    arrive() { return this.p[0] > 71 ? 0 : this.p[1] < 9 ? 1 : -1; }
    coups() { if (this.arrive() >= 0) return []; const L = this.pas().map(s => s + 1); if (this.r[this.trait]) for (let i = 0; i < 64; i++) for (const b of [100, 200]) if (!this.refus(b + i)) L.push(b + i); return L; }
    legaux() { return this.pas().map(s => s + 1); }
    legal(m) { return this.arrive() >= 0 ? false : m < 100 ? this.pas().includes(m - 1) : !this.refus(m); }
    avance(m) { const c = this.trait; if (m < 100) { const a = this.p[c], b = m - 1; this.ha ^= ZA[300 + c * 81 + a] ^ ZA[300 + c * 81 + b]; this.hb2 ^= ZB[300 + c * 81 + a] ^ ZB[300 + c * 81 + b]; this.p[c] = b; } else { this.mur(m, 1); const k = 462 + c * 11 + --this.r[c]; this.ha ^= ZA[m] ^ ZA[k]; this.hb2 ^= ZB[m] ^ ZB[k]; } this.trait ^= 1; this.ha ^= 0x5A5A5A5; this.hb2 ^= 0x3C3C3C3; }
    recule(m, de) { this.trait ^= 1; this.ha ^= 0x5A5A5A5; this.hb2 ^= 0x3C3C3C3; const c = this.trait; if (m < 100) { const b = m - 1; this.ha ^= ZA[300 + c * 81 + de] ^ ZA[300 + c * 81 + b]; this.hb2 ^= ZB[300 + c * 81 + de] ^ ZB[300 + c * 81 + b]; this.p[c] = de; } else { const k = 462 + c * 11 + this.r[c]++; this.mur(m, 0); this.ha ^= ZA[m] ^ ZA[k]; this.hb2 ^= ZB[m] ^ ZB[k]; } }
    jouer(m) { this.pile.push({ m, de: this.p[this.trait], c: this.trait }); this.avance(m); this.cles.push(this.cle()); return true; }
    annuler() { const x = this.pile.pop(); this.cles.pop(); this.recule(x.m, x.de); }
    fin() { if (this.arrive() >= 0) return 'arrive'; if (!this.pas().length && !this.coups().length) return 'coince'; const k = this.cles[this.cles.length - 1]; let n = 0; for (const c of this.cles) if (c === k) n++; return n > 2 ? 'repetition' : null; }
    echec() { return false; } materiel() { return 0; }
    reste(c) { return this.champ(c)[this.p[c]]; } // pas qui restent
    ecrire(m) { if (m < 100) return L9[(m - 1) % 9] + (((m - 1) / 9 | 0) + 1); const i = m % 100; return L9[i & 7] + ((i >> 3) + 1) + (m >= 200 ? 'v' : 'h'); }
    lire(t) { const q = typeof t === 'string' && /^([a-i])([1-9])([hv]?)$/.exec(t); if (!q) return null; const f = L9.indexOf(q[1]), r = +q[2] - 1; if (q[3] && (f > 7 || r > 7)) return null; const m = q[3] ? (q[3] === 'v' ? 200 : 100) + r * 8 + f : r * 9 + f + 1; return this.legal(m) ? m : null; }
    noter(m) { return m < 100 ? this.ecrire(m) : 'barrière ' + this.ecrire(m).slice(0, 2); }
  }

  /* ---------- recherche ---------- */
  const MAT = 30000, TB = 1 << 17, tH = new Int32Array(TB), tV = new Int16Array(TB), tD = new Int8Array(TB), tF = new Uint8Array(TB), tM = new Int16Array(TB), maintenant = () => performance.now(); let noeuds = 0, stop = 0, coupe = false; const hist = new Int32Array(300);
  const F = Array.from({ length: 80 }, () => [new Uint8Array(81), new Uint8Array(81)]); // distances, par profondeur
  function evaluer(j, D) { // un pas d'avance vaut 100
    const c = j.trait, a = D[c][j.p[c]], b = D[c ^ 1][j.p[c ^ 1]], ra = j.r[c], rb = j.r[c ^ 1]; let v = (b - a) * 100 + 50; const val = r => r * 80 + Math.min(r, 3) * 16; v += val(ra) - val(rb); if (!rb && a <= b) v += 500 + (b - a) * 60; if (!ra && b < a) v -= 500 + (a - b) * 60; return v;
  }
  const VOIS = [9, 1, -9, -1];
  // barrières qui coupent un plus court chemin de l'adversaire : les seules qui peuvent le retarder
  function coupures(j, D, c, L) {
    let s = j.p[c]; const d = D[c]; for (let n = 0; d[s] > 0 && n < 12; n++) { let k = 0; for (; k < 4; k++) if (j.ouvert(s, k) && d[s + VOIS[k]] === d[s] - 1) break; if (k > 3) break; const f = s % 9, r = s / 9 | 0; if (k === 0 || k === 2) { const R = k ? r - 1 : r; if (f < 8) L.push(100 + R * 8 + f); if (f) L.push(100 + R * 8 + f - 1); } else { const C = k === 1 ? f : f - 1; if (r < 8) L.push(200 + r * 8 + C); if (r) L.push(200 + (r - 1) * 8 + C); } s += VOIS[k]; }
  }
  function cherche(j, d, a, b, ply) {
    if ((++noeuds & 255) === 0 && maintenant() > stop) coupe = true; if (coupe) return 0; if (j.arrive() >= 0) return ply - MAT; const D = F[ply], c = j.trait; if (d <= 0) return evaluer(j, D);
    if (D[c][j.p[c]] === 1 && j.pas().some(s => D[c][s] === 0)) return MAT - ply - 1;
    const i = j.ha & TB - 1; let tt = 0; if (tH[i] === j.hb2 && tF[i]) { tt = tM[i]; if (tD[i] >= d) { let s = tV[i]; if (s > MAT - 200) s -= ply; else if (s < 200 - MAT) s += ply; if (tF[i] === 1 || (tF[i] === 2 && s >= b) || (tF[i] === 3 && s <= a)) return s; } }
    const L = []; for (const s of j.pas()) L.push(s + 1); const np = L.length; if (j.r[c]) coupures(j, D, c ^ 1, L); if (!L.length) return evaluer(j, D); const O = L.map((m, k) => m === tt ? 1e9 : hist[m] + (k < np ? (D[c][j.p[c]] - D[c][m - 1]) * 4000 : 0));
    let v = -MAT * 2, best = 0, vus = 0; const a0 = a;
    for (let n = 0; n < L.length; n++) {
      let k = n; for (let q = n + 1; q < L.length; q++) if (O[q] > O[k]) k = q; const m = L[k]; L[k] = L[n]; O[k] = O[n]; L[n] = m; const de = j.p[c], E = F[ply + 1];
      if (m >= 100) { if (!j.libre(m)) continue; j.avance(m); j.champ(0, E[0]); j.champ(1, E[1]); if (E[0][j.p[0]] === LOIN || E[1][j.p[1]] === LOIN) { j.recule(m, de); continue; } } else { j.avance(m); E[0].set(D[0]); E[1].set(D[1]); }
      let s; if (vus++ && d > 1 && b - a > 1) { s = -cherche(j, d - 1, -a - 1, -a, ply + 1); if (s > a && s < b) s = -cherche(j, d - 1, -b, -a, ply + 1); } else s = -cherche(j, d - 1, -b, -a, ply + 1); j.recule(m, de); if (coupe) return 0;
      if (s > v) { v = s; best = m; if (s > a) a = s; if (a >= b) { hist[m] = Math.min(4e5, hist[m] + d * d * 16); break; } }
    }
    if (!vus) return evaluer(j, D); let s = v; if (s > MAT - 200) s += ply; else if (s < 200 - MAT) s -= ply; tH[i] = j.hb2; tV[i] = s; tD[i] = Math.min(d, 100); tM[i] = best; tF[i] = v >= b ? 2 : v > a0 ? 1 : 3; return v;
  }
  function essai(j, m, d, a, b) { const de = j.p[j.trait]; j.avance(m); j.champ(0, F[1][0]); j.champ(1, F[1][1]); const s = -cherche(j, d, a, b, 1); j.recule(m, de); return s; }
  function reflechir(j, prof, ms, large) { // note de chaque coup, le meilleur d'abord
    coupe = false; noeuds = 0; stop = maintenant() + ms; hist.fill(0); let L = j.coups().map(m => ({ m, s: 0 })), garde = L; if (!L.length) return [];
    for (let d = 1; d <= prof; d++) {
      let a = -MAT * 2; const N = []; for (const x of L) { let s = essai(j, x.m, d - 1, -MAT * 2, large ? MAT * 2 : -a); if (coupe) break; if (x.m < 100 && Math.abs(s) < 2000) { const de = j.p[j.trait]; j.avance(x.m); const k = j.cle(); j.recule(x.m, de); if (j.cles.includes(k)) s -= 60; } N.push({ m: x.m, s }); if (s > a) a = s; }
      if (coupe) { if (N.length && !large) { const t = N.reduce((q, x) => x.s > q.s ? x : q); garde = [t, ...garde.filter(x => x.m !== t.m)]; } break; }
      N.forEach((x, i) => { x.o = i; }); N.sort((x, y) => y.s - x.s || x.o - y.o); garde = L = N; if (d === 2) L = N.filter((x, i) => i < 34 || x.m < 100); reflechir.prof = d; if (Math.abs(L[0].s) > MAT - 200) break;
    } return garde;
  }

  /* ---------- les habitués ---------- */
  const NIVEAU = [{ p: 1, ms: 300, ec: 85 }, { p: 2, ms: 600, ec: 34 }, { p: 5, ms: 1200, ec: 7 }, { p: 40, ms: 2400, ec: 0 }];
  function gout(j, m, style) { const mur = m >= 100, c = j.trait, av = mur ? 0 : j.champ(c)[j.p[c]] - j.champ(c)[m - 1]; return style === 'gege' ? av * 30 : style === 'mado' ? (mur ? 26 : 0) : style === 'nino' ? (m >= 200 ? 24 : mur ? 8 : 0) + (m % 5) * 3 : av * 8; }
  function coupBot(coups, niveau, style) {
    const j = new Chicane(coups), n = NIVEAU[niveau]; tF.fill(0); const c = j.trait, P = j.pas();
    if (coups.length < 6 && j.r[0] + j.r[1] === 20 && Math.random() < 0.85) { const D = j.champ(c), s = P.find(s => D[s] < D[j.p[c]]); if (s !== undefined) return { c: j.ecrire(s + 1), s: 0 }; } // on se rapproche avant de fermer
    const R = reflechir(j, n.p, n.ms, n.ec > 0), best = R[0].s; if (!n.ec || R.length === 1 || best > MAT - 200) return { c: j.ecrire(R[0].m), s: best, prof: reflechir.prof, n: noeuds };
    let q = -1e9, u = R[0]; for (const x of R) { if (x.s < best - n.ec * 2.2) continue; const v = x.s + (Math.random() + Math.random() - 1) * n.ec * 1.5 + gout(j, x.m, style) * [1.5, 1, 0.5][niveau]; if (v > q) { q = v; u = x; } } return { c: j.ecrire(u.m), s: u.s, prof: reflechir.prof };
  }
  function conseil(coups, ms = 900) { const j = new Chicane(coups); tF.fill(0); const R = reflechir(j, 40, ms, false); return R.length ? { c: j.ecrire(R[0].m), s: R[0].s } : null; }
  function relire(coups, suivi, ms = 110) { const j = new Chicane(); tF.fill(0); for (let i = 0; i <= coups.length; i++) { const f = j.fin(), R = f ? [] : reflechir(j, 6, ms, false), s = R.length ? R[0].s : f === 'arrive' ? -MAT : 0; suivi(i, j.trait ? -s : s, R.length ? j.ecrire(R[0].m) : ''); if (i < coups.length) j.jouer(j.lire(coups[i])); } }
  return { Chicane, coupBot, conseil, relire, reflechir, NIVEAU, noeuds: () => noeuds };
};
if (typeof module !== 'undefined') module.exports = { MOTEURC };
