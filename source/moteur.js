/* ============================================================
   MOTEUR : règles complètes et recherche.
   La même fonction sert à la page et au worker qui réfléchit.
   Cases 0x88 : a1 = 0, h1 = 7, a8 = 112. Blancs 1 à 6, noirs 9 à 14.
   Coup : départ | arrivée << 7 | promotion << 14 | drapeau << 17
   (1 = en passant, 2 = roque, 4 = double pas).
   ============================================================ */
const MOTEUR = function () {
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, NOIR = 8;
  const DN = [-33, -31, -18, -14, 14, 18, 31, 33], DB = [-17, -15, 15, 17], DR = [-16, -1, 1, 16], DK = [...DB, ...DR];
  const DIRS = [null, null, DN, DB, DR, DK, DK];
  const de = m => m & 127, vers = m => m >> 7 & 127, promo = m => m >> 14 & 7, drap = m => m >> 17;
  const nomCase = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1), laCase = t => t.charCodeAt(0) - 97 + (t.charCodeAt(1) - 49) * 16;
  let graine = 0x9E3779B9; const alea = () => { graine ^= graine << 13; graine ^= graine >>> 17; graine ^= graine << 5; return graine | 0; };
  const ZA = new Int32Array(16 * 128), ZB = new Int32Array(16 * 128), ZX = new Int32Array(16 + 8 + 1), ZY = new Int32Array(25);
  for (let i = 0; i < ZA.length; i++) { ZA[i] = alea(); ZB[i] = alea(); } for (let i = 0; i < 25; i++) { ZX[i] = alea(); ZY[i] = alea(); }
  const DROITS = new Uint8Array(128).fill(15); DROITS[0] = 13; DROITS[7] = 14; DROITS[4] = 12; DROITS[112] = 7; DROITS[119] = 11; DROITS[116] = 3; // roques : 1 K, 2 Q, 4 k, 8 q

  class Jeu {
    constructor(coups) { this.b = new Int8Array(128); this.raz(); if (coups) for (const c of coups) this.jouer(this.lire(c)); }
    raz() {
      this.b.fill(0); [R, N, B, Q, K, B, N, R].forEach((p, i) => { this.b[i] = p; this.b[16 + i] = P; this.b[96 + i] = P | NOIR; this.b[112 + i] = p | NOIR; });
      this.trait = 0; this.droits = 15; this.ep = -1; this.demi = 0; this.roi = [4, 116]; this.pile = []; this.recalcul();
    }
    fen(f) {
      const [a, t, c, e, h] = f.split(' '); this.b.fill(0); let s = 112;
      for (const x of a) { if (x === '/') s -= 24; else if (x > '0' && x < '9') s += +x; else { const p = ' PNBRQK'.indexOf(x.toUpperCase()); this.b[s] = p | (x > 'Z' ? NOIR : 0); if (p === K) this.roi = x > 'Z' ? [this.roi[0], s] : [s, this.roi[1]]; s++; } }
      this.trait = t === 'b' ? 1 : 0; this.droits = [...'KQkq'].reduce((v, x, i) => v | (c.includes(x) ? 1 << i : 0), 0); this.ep = e && e !== '-' ? laCase(e) : -1; this.demi = +h || 0; this.pile = []; this.recalcul(); return this;
    }
    recalcul() { let a = 0, z = 0; for (let s = 0; s < 120; s++) if (!(s & 136) && this.b[s]) { a ^= ZA[this.b[s] << 7 | s]; z ^= ZB[this.b[s] << 7 | s]; } this.ha = a ^ ZX[this.droits] ^ (this.ep >= 0 ? ZX[16 + (this.ep & 7)] : 0) ^ (this.trait ? ZX[24] : 0); this.hb = z ^ ZY[this.droits] ^ (this.ep >= 0 ? ZY[16 + (this.ep & 7)] : 0) ^ (this.trait ? ZY[24] : 0); }
    // la case s est-elle attaquée par le camp c ?
    attaque(s, c) {
      const b = this.b, k = c << 3, d = c ? 16 : -16; let t = s + d - 1; if (!(t & 136) && b[t] === (P | k)) return true; t = s + d + 1; if (!(t & 136) && b[t] === (P | k)) return true;
      for (const v of DN) { t = s + v; if (!(t & 136) && b[t] === (N | k)) return true; }
      for (const v of DB) { t = s + v; if (!(t & 136) && b[t] === (K | k)) return true; while (!(t & 136)) { const p = b[t]; if (p) { if (p === (B | k) || p === (Q | k)) return true; break; } t += v; } }
      for (const v of DR) { t = s + v; if (!(t & 136) && b[t] === (K | k)) return true; while (!(t & 136)) { const p = b[t]; if (p) { if (p === (R | k) || p === (Q | k)) return true; break; } t += v; } }
      return false;
    }
    echec(c = this.trait) { return this.attaque(this.roi[c], c ^ 1); }
    // coups possibles sans vérifier l'échec laissé
    generer(prises, L = []) {
      const b = this.b, c = this.trait, k = c << 3, av = c ? -16 : 16;
      for (let s = 0; s < 120; s++) {
        if (s & 136) continue; const p = b[s]; if (!p || p >> 3 !== c) continue; const t = p & 7;
        if (t === P) {
          const fin = (s + av) >> 4, der = fin === 0 || fin === 7;
          if (!b[s + av] && (!prises || der)) { if (der) { L.push(s | s + av << 7 | Q << 14, s | s + av << 7 | N << 14); if (!prises) L.push(s | s + av << 7 | R << 14, s | s + av << 7 | B << 14); } else { L.push(s | s + av << 7); if (s >> 4 === (c ? 6 : 1) && !b[s + av * 2]) L.push(s | s + av * 2 << 7 | 4 << 17); } }
          for (const v of [av - 1, av + 1]) { const a = s + v; if (a & 136) continue; if (b[a] ? b[a] >> 3 !== c : false) { if (der) for (const q of [Q, N, R, B]) L.push(s | a << 7 | q << 14); else L.push(s | a << 7); } else if (a === this.ep && !b[a]) L.push(s | a << 7 | 1 << 17); }
        } else {
          const D = DIRS[t], long = t > N && t < K;
          for (const v of D) { let a = s + v; while (!(a & 136)) { const q = b[a]; if (q) { if (q >> 3 !== c) L.push(s | a << 7); break; } if (!prises) L.push(s | a << 7); if (!long) break; a += v; } }
          if (t === K && !prises) {
            const r = c ? 112 : 0, d = this.droits >> (c * 2);
            if (d & 1 && !b[r + 5] && !b[r + 6] && b[r + 7] === (R | k) && !this.attaque(r + 4, c ^ 1) && !this.attaque(r + 5, c ^ 1)) L.push(s | r + 6 << 7 | 2 << 17);
            if (d & 2 && !b[r + 3] && !b[r + 2] && !b[r + 1] && b[r] === (R | k) && !this.attaque(r + 4, c ^ 1) && !this.attaque(r + 3, c ^ 1)) L.push(s | r + 2 << 7 | 2 << 17);
          }
        }
      }
      return L;
    }
    bouge(p, a, b) { this.b[a] = 0; this.b[b] = p; this.ha ^= ZA[p << 7 | a] ^ ZA[p << 7 | b]; this.hb ^= ZB[p << 7 | a] ^ ZB[p << 7 | b]; }
    ote(p, s) { this.b[s] = 0; this.ha ^= ZA[p << 7 | s]; this.hb ^= ZB[p << 7 | s]; }
    // joue le coup ; rend faux (et l'annule) s'il laisse son roi en échec
    jouer(m) {
      const a = m & 127, z = m >> 7 & 127, pr = m >> 14 & 7, f = m >> 17, c = this.trait, p = this.b[a], pris = f === 1 ? P | (c ^ 1) << 3 : this.b[z];
      this.pile.push({ m, pris, droits: this.droits, ep: this.ep, demi: this.demi, ha: this.ha, hb: this.hb });
      if (this.ep >= 0) { this.ha ^= ZX[16 + (this.ep & 7)]; this.hb ^= ZY[16 + (this.ep & 7)]; }
      if (pris) this.ote(pris, f === 1 ? z + (c ? 16 : -16) : z);
      this.bouge(p, a, z);
      if (pr) { this.ote(p, z); const q = pr | c << 3; this.b[z] = q; this.ha ^= ZA[q << 7 | z]; this.hb ^= ZB[q << 7 | z]; }
      if (f === 2) { const r = z & 112, tour = R | c << 3; (z & 7) === 6 ? this.bouge(tour, r + 7, r + 5) : this.bouge(tour, r, r + 3); }
      if ((p & 7) === K) this.roi[c] = z;
      const d = this.droits & DROITS[a] & DROITS[z]; if (d !== this.droits) { this.ha ^= ZX[this.droits] ^ ZX[d]; this.hb ^= ZY[this.droits] ^ ZY[d]; this.droits = d; }
      this.ep = -1; if (f === 4) { const e = (a + z) >> 1, x = P | (c ^ 1) << 3; if ((!(z - 1 & 136) && this.b[z - 1] === x) || (!(z + 1 & 136) && this.b[z + 1] === x)) { this.ep = e; this.ha ^= ZX[16 + (e & 7)]; this.hb ^= ZY[16 + (e & 7)]; } }
      this.demi = pris || (p & 7) === P ? 0 : this.demi + 1; this.trait ^= 1; this.ha ^= ZX[24]; this.hb ^= ZY[24];
      if (this.attaque(this.roi[c], c ^ 1)) { this.annuler(); return false; } return true;
    }
    annuler() {
      const u = this.pile.pop(); if (!u) return 0; const m = u.m, a = m & 127, z = m >> 7 & 127, f = m >> 17, c = this.trait ^= 1; let p = this.b[z]; if (m >> 14 & 7) p = P | c << 3;
      this.b[z] = 0; this.b[a] = p; if (u.pris) this.b[f === 1 ? z + (c ? 16 : -16) : z] = u.pris;
      if (f === 2) { const r = z & 112, t = R | c << 3; if ((z & 7) === 6) { this.b[r + 5] = 0; this.b[r + 7] = t; } else { this.b[r + 3] = 0; this.b[r] = t; } }
      if ((p & 7) === K) this.roi[c] = a; this.droits = u.droits; this.ep = u.ep; this.demi = u.demi; this.ha = u.ha; this.hb = u.hb; return m;
    }
    passe() { this.pile.push({ m: 0, nul: 1, ep: this.ep, ha: this.ha, hb: this.hb, demi: this.demi }); if (this.ep >= 0) { this.ha ^= ZX[16 + (this.ep & 7)]; this.hb ^= ZY[16 + (this.ep & 7)]; this.ep = -1; } this.demi = 0; this.trait ^= 1; this.ha ^= ZX[24]; this.hb ^= ZY[24]; }
    repasse() { const u = this.pile.pop(); this.trait ^= 1; this.ep = u.ep; this.ha = u.ha; this.hb = u.hb; this.demi = u.demi; }
    legaux(s = -1) { return this.generer().filter(m => { if (s >= 0 && de(m) !== s) return false; if (!this.jouer(m)) return false; this.annuler(); return true; }); }
    repet() { let n = 1; for (let i = this.pile.length - 2, k = this.demi; i >= 0 && k >= 2; i -= 2, k -= 2) if (this.pile[i].ha === this.ha && this.pile[i].hb === this.hb) n++; return n; }
    maigre() { // matériel insuffisant
      const l = []; for (let s = 0; s < 120; s++) if (!(s & 136)) { const p = this.b[s] & 7; if (p === P || p === R || p === Q) return false; if (p === N || p === B) l.push([p, this.b[s] >> 3, (s + (s >> 4)) & 1]); }
      return l.length < 2 || (l.length === 2 && l[0][0] === B && l[1][0] === B && l[0][1] !== l[1][1] && l[0][2] === l[1][2]);
    }
    // '' en cours, sinon la raison de la fin
    fin() { if (!this.legaux().length) return this.echec() ? 'mat' : 'pat'; if (this.maigre()) return 'materiel'; if (this.demi >= 100) return 'cinquante'; if (this.repet() >= 3) return 'repetition'; return ''; }
    ecrire(m) { return nomCase(de(m)) + nomCase(vers(m)) + (promo(m) ? ' pnbrqk'[promo(m)] : ''); }
    lire(t) { const a = laCase(t), z = laCase(t.slice(2)), q = t[4] ? ' pnbrqk'.indexOf(t[4]) : 0; return this.legaux(a).find(m => vers(m) === z && promo(m) === q) || 0; }
    // notation française : R D T F C
    noter(m) {
      const p = this.b[de(m)] & 7, L = ' ' + ' CFTDR', prise = this.b[vers(m)] || drap(m) === 1; let t;
      if (drap(m) === 2) t = (vers(m) & 7) === 6 ? 'O-O' : 'O-O-O';
      else if (p === P) t = (prise ? 'abcdefgh'[de(m) & 7] + 'x' : '') + nomCase(vers(m)) + (promo(m) ? '=' + L[promo(m)] : '');
      else { const A = this.legaux().filter(x => vers(x) === vers(m) && de(x) !== de(m) && this.b[de(x)] === this.b[de(m)]); let d = ''; if (A.length) { const col = A.some(x => (de(x) & 7) === (de(m) & 7)), rg = A.some(x => de(x) >> 4 === de(m) >> 4); d = !col ? 'abcdefgh'[de(m) & 7] : !rg ? '' + ((de(m) >> 4) + 1) : nomCase(de(m)); } t = L[p] + d + (prise ? 'x' : '') + nomCase(vers(m)); }
      this.jouer(m); if (this.echec()) t += this.legaux().length ? '+' : '#'; this.annuler(); return t;
    }
    prises() { let n = 0; for (const u of this.pile) if (u.pris) n++; return n; }
    materiel() { const v = [0, 1, 3, 3, 5, 9, 0]; let d = 0; for (let s = 0; s < 120; s++) if (!(s & 136)) d += v[this.b[s] & 7] * (this.b[s] >> 3 ? -1 : 1); return d; }
  }

  /* ---------- évaluation : valeur et place des pièces ---------- */
  const T = { // tables vues par les blancs, 8e rangée en premier
    pm: [0, 0, 0, 0, 0, 0, 0, 0, 98, 134, 61, 95, 68, 126, 34, -11, -6, 7, 26, 31, 65, 56, 25, -20, -14, 13, 6, 21, 23, 12, 17, -23, -27, -2, -5, 12, 17, 6, 10, -25, -26, -4, -4, -10, 3, 3, 33, -12, -35, -1, -20, -23, -15, 24, 38, -22, 0, 0, 0, 0, 0, 0, 0, 0],
    pe: [0, 0, 0, 0, 0, 0, 0, 0, 178, 173, 158, 134, 147, 132, 165, 187, 94, 100, 85, 67, 56, 53, 82, 84, 32, 24, 13, 5, -2, 4, 17, 17, 13, 9, -3, -7, -7, -8, 3, -1, 4, 7, -6, 1, 0, -5, -1, -8, 13, 8, 8, 10, 13, 0, 2, -7, 0, 0, 0, 0, 0, 0, 0, 0],
    nm: [-167, -89, -34, -49, 61, -97, -15, -107, -73, -41, 72, 36, 23, 62, 7, -17, -47, 60, 37, 65, 84, 129, 73, 44, -9, 17, 19, 53, 37, 69, 18, 22, -13, 4, 16, 13, 28, 19, 21, -8, -23, -9, 12, 10, 19, 17, 25, -16, -29, -53, -12, -3, -1, 18, -14, -19, -105, -21, -58, -33, -17, -28, -19, -23],
    ne: [-58, -38, -13, -28, -31, -27, -63, -99, -25, -8, -25, -2, -9, -25, -24, -52, -24, -20, 10, 9, -1, -9, -19, -41, -17, 3, 22, 22, 22, 11, 8, -18, -18, -6, 16, 25, 16, 17, 4, -18, -23, -3, -1, 15, 10, -3, -20, -22, -42, -20, -10, -5, -2, -20, -23, -44, -29, -51, -23, -15, -22, -18, -50, -64],
    bm: [-29, 4, -82, -37, -25, -42, 7, -8, -26, 16, -18, -13, 30, 59, 18, -47, -16, 37, 43, 40, 35, 50, 37, -2, -4, 5, 19, 50, 37, 37, 7, -2, -6, 13, 13, 26, 34, 12, 10, 4, 0, 15, 15, 15, 14, 27, 18, 10, 4, 15, 16, 0, 7, 21, 33, 1, -33, -3, -14, -21, -13, -12, -39, -21],
    be: [-14, -21, -11, -8, -7, -9, -17, -24, -8, -4, 7, -12, -3, -13, -4, -14, 2, -8, 0, -1, -2, 6, 0, 4, -3, 9, 12, 9, 14, 10, 3, 2, -6, 3, 13, 19, 7, 10, -3, -9, -12, -3, 8, 10, 13, 3, -7, -15, -14, -18, -7, -1, 4, -9, -15, -27, -23, -9, -23, -5, -9, -16, -5, -17],
    rm: [32, 42, 32, 51, 63, 9, 31, 43, 27, 32, 58, 62, 80, 67, 26, 44, -5, 19, 26, 36, 17, 45, 61, 16, -24, -11, 7, 26, 24, 35, -8, -20, -36, -26, -12, -1, 9, -7, 6, -23, -45, -25, -16, -17, 3, 0, -5, -33, -44, -16, -20, -9, -1, 11, -6, -71, -19, -13, 1, 17, 16, 7, -37, -26],
    re: [13, 10, 18, 15, 12, 12, 8, 5, 11, 13, 13, 11, -3, 3, 8, 3, 7, 7, 7, 5, 4, -3, -5, -3, 4, 3, 13, 1, 2, 1, -1, 2, 3, 5, 8, 4, -5, -6, -8, -11, -4, 0, -5, -1, -7, -12, -8, -16, -6, -6, 0, 2, -9, -9, -11, -3, -9, 2, 3, -1, -5, -13, 4, -20],
    qm: [-28, 0, 29, 12, 59, 44, 43, 45, -24, -39, -5, 1, -16, 57, 28, 54, -13, -17, 7, 8, 29, 56, 47, 57, -27, -27, -16, -16, -1, 17, -2, 1, -9, -26, -9, -10, -2, -4, 3, -3, -14, 2, -11, -2, -5, 2, 14, 5, -35, -8, 11, 2, 8, 15, -3, 1, -1, -18, -9, 10, -15, -25, -31, -50],
    qe: [-9, 22, 22, 27, 27, 19, 10, 20, -17, 20, 32, 41, 58, 25, 30, 0, -20, 6, 9, 49, 47, 35, 19, 9, 3, 22, 24, 45, 57, 40, 57, 36, -18, 28, 19, 47, 31, 34, 39, 23, -16, -27, 15, 6, 9, 17, 10, 5, -22, -23, -30, -16, -16, -23, -36, -32, -33, -28, -22, -43, -5, -32, -20, -41],
    km: [-65, 23, 16, -15, -56, -34, 2, 13, 29, -1, -20, -7, -8, -4, -38, -29, -9, 24, 2, -16, -20, 6, 22, -22, -17, -20, -12, -27, -30, -25, -14, -36, -49, -1, -27, -39, -46, -44, -33, -51, -14, -14, -22, -46, -44, -30, -15, -27, 1, 7, -8, -64, -43, -16, 9, 8, -15, 36, 12, -54, 8, -28, 24, 14],
    ke: [-74, -35, -18, -18, -11, 15, 4, -17, -12, 17, 14, 17, 17, 38, 23, 11, 10, 17, 23, 15, 20, 45, 44, 13, -8, 22, 24, 27, 26, 33, 26, 3, -18, -4, 21, 24, 27, 23, 9, -11, -19, -3, 11, 21, 23, 16, 7, -9, -27, -11, 4, 13, 14, 4, -5, -17, -53, -34, -21, -11, -28, -14, -24, -43],
  };
  const VM = [0, 82, 337, 365, 477, 1025, 0], VE = [0, 94, 281, 297, 512, 936, 0], PH = [0, 0, 1, 1, 2, 4, 0], MG = new Int16Array(16 * 128), EG = new Int16Array(16 * 128);
  'pnbrqk'.split('').forEach((l, i) => { for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const s = r * 16 + f, a = (7 - r) * 8 + f, n = r * 8 + f, p = i + 1; MG[p << 7 | s] = VM[p] + T[l + 'm'][a]; EG[p << 7 | s] = VE[p] + T[l + 'e'][a]; MG[(p | 8) << 7 | s] = -(VM[p] + T[l + 'm'][n]); EG[(p | 8) << 7 | s] = -(VE[p] + T[l + 'e'][n]); } });
  const LIBRE = [0, 5, 10, 20, 35, 60, 100, 0], fw = new Int8Array(10), fb = new Int8Array(10), bw = new Int8Array(10), bb = new Int8Array(10);
  /* Le caractère joue sur l'envie d'attaquer le roi (feu), de garder une structure saine (mur)
     et d'activer ses pièces (vie). 1 = normal. */
  let car = { feu: 1, mur: 1, vie: 1 };
  function evaluer(j) {
    const b = j.b, kw = j.roi[0], kb = j.roi[1]; let mg = 0, eg = 0, ph = 0, fous = 0, tw = 0, tb = 0, mob = 0; fw.fill(0); fb.fill(0); bw.fill(9); bb.fill(-1);
    for (let s = 0; s < 120; s++) { if (s & 8) { s += 7; continue; } const p = b[s]; if (p === P) { const f = (s & 7) + 1, r = s >> 4; fw[f]++; if (r < bw[f]) bw[f] = r; } else if (p === 9) { const f = (s & 7) + 1, r = s >> 4; fb[f]++; if (r > bb[f]) bb[f] = r; } }
    for (let s = 0; s < 120; s++) {
      if (s & 8) { s += 7; continue; } const p = b[s]; if (!p) continue; mg += MG[p << 7 | s]; eg += EG[p << 7 | s]; const t = p & 7, n = p >> 3, sg = n ? -1 : 1; ph += PH[t];
      if (t === P) {
        const f = (s & 7) + 1, r = s >> 4, F = n ? fb : fw; let x = 0; if (F[f] > 1) x -= 7; if (!F[f - 1] && !F[f + 1]) x -= 13; mg += sg * x * car.mur; eg += sg * x;
        // pion passé
        let ok = true; if (n) { for (let q = f - 1; q <= f + 1; q++) if (bw[q] < r) ok = false; if (ok) { eg -= LIBRE[7 - r] + 6; mg -= LIBRE[7 - r] / 3; } } else { for (let q = f - 1; q <= f + 1; q++) if (bb[q] > r) ok = false; if (ok) { eg += LIBRE[r] + 6; mg += LIBRE[r] / 3; } }
      } else if (t !== K) {
        const kr = n ? kw : kb, d = Math.max(Math.abs((s & 7) - (kr & 7)), Math.abs((s >> 4) - (kr >> 4))); if (n) tb += (7 - d) * PH[t]; else tw += (7 - d) * PH[t];
        if (t === B || t === R) { if (t === B) fous += sg; let c = 0; for (const v of DIRS[t]) { let a = s + v; while (!(a & 136)) { if (b[a]) { if (b[a] >> 3 !== n) c++; break; } c++; a += v; } } mob += sg * (c - (t === B ? 6 : 6)) * (t === B ? 4 : 3); if (t === R) { const f = (s & 7) + 1; if (!(n ? fb : fw)[f]) mg += sg * ((n ? fw : fb)[f] ? 12 : 24); } }
      }
    }
    for (const n of [0, 1]) { const k = n ? kb : kw, f = k & 7, r = k >> 4, sg = n ? -1 : 1; if (n ? r > 5 : r < 2) { const d = n ? -16 : 16, q = P | n << 3; let a = 0; for (let x = -1; x <= 1; x++) { const s = k + d + x; if (!(s & 136) && b[s] !== q && !(!(s + d & 136) && b[s + d] === q)) a -= f > 2 && f < 5 ? 8 : 14; } mg += sg * a * car.mur; } }
    if (Math.abs(fous) > 1) { mg += Math.sign(fous) * 22; eg += Math.sign(fous) * 40; }
    mg += mob * car.vie + (tw * tw - tb * tb) * 0.055 * car.feu; eg += mob;
    ph = Math.min(24, ph); const v = (mg * ph + eg * (24 - ph)) / 24; return (j.trait ? -v : v) + 10 | 0;
  }

  /* ---------- recherche ---------- */
  const MAT = 30000, TB = 1 << 18, tH = new Int32Array(TB), tM = new Int32Array(TB), tS = new Int16Array(TB), tD = new Int8Array(TB), tF = new Uint8Array(TB);
  const his = new Int32Array(16 * 128), tue = new Int32Array(256), maintenant = () => performance.now(); let noeuds = 0, stop = 0, coupe = false;
  const VAL = [0, 100, 320, 330, 500, 950, 20000];
  function ranger(j, L, tt, ply) {
    const b = j.b, S = L.map(m => { if (m === tt) return 1e9; const q = b[m >> 7 & 127], pr = m >> 14 & 7, t = b[m & 127]; if (q) return 1e7 + VAL[q & 7] * 16 - VAL[t & 7] / 16 + pr * 1000; if (pr === Q) return 9e6; if (pr) return -1e6; if (m >> 17 === 1) return 1e7 + 1600; if (m === tue[ply * 2]) return 8e6; if (m === tue[ply * 2 + 1]) return 7e6; return his[t << 7 | m >> 7 & 127]; });
    for (let i = 1; i < L.length; i++) { const m = L[i], s = S[i]; let k = i - 1; while (k >= 0 && S[k] < s) { L[k + 1] = L[k]; S[k + 1] = S[k]; k--; } L[k + 1] = m; S[k + 1] = s; } return L;
  }
  function calme(j, a, b, ply) {
    if ((++noeuds & 1023) === 0 && maintenant() > stop) coupe = true; if (coupe) return 0;
    const ech = ply < 40 && j.echec(); let v = -MAT + ply; if (!ech) { v = evaluer(j); if (v >= b) return v; if (v > a) a = v; } const base = v; let n = 0;
    for (const m of ranger(j, j.generer(!ech), 0, 120)) { if (!ech && !(m >> 14 & 7) && base + VAL[j.b[m >> 7 & 127] & 7] + 180 < a) continue; if (!j.jouer(m)) continue; n++; const s = -calme(j, -b, -a, ply + 1); j.annuler(); if (coupe) return 0; if (s > v) { v = s; if (s > a) a = s; if (a >= b) break; } }
    return v;
  }
  function cherche(j, d, a, b, ply, nul) {
    if (ply && (j.demi >= 100 || j.repet() > 1 || j.maigre())) return 0; const ech = j.echec(); if (ech) d++; if (d <= 0) return calme(j, a, b, ply); if (ply > 60) return evaluer(j);
    if ((++noeuds & 1023) === 0 && maintenant() > stop) coupe = true; if (coupe) return 0;
    const i = j.ha & TB - 1, pv = b - a > 1; let tt = 0; if (tH[i] === j.hb) { tt = tM[i]; if (!pv && tD[i] >= d) { let s = tS[i]; if (s > MAT - 200) s -= ply; else if (s < 200 - MAT) s += ply; if (tF[i] === 0 || (tF[i] === 1 && s >= b) || (tF[i] === 2 && s <= a)) return s; } }
    const ev = ech ? 0 : evaluer(j);
    if (!pv && !ech && d < 4 && ev - 110 * d >= b && Math.abs(b) < MAT - 200) return ev;
    if (!pv && !ech && nul && d > 2 && ev >= b) { let gros = 0; for (let s = 0; s < 120; s++) if (!(s & 136) && j.b[s] >> 3 === j.trait && (j.b[s] & 7) > P && (j.b[s] & 7) < K && j.b[s]) { gros = 1; break; } if (gros) { j.passe(); const s = -cherche(j, d - 3 - (d > 6 ? 1 : 0), -b, -b + 1, ply + 1, false); j.repasse(); if (coupe) return 0; if (s >= b) return s > MAT - 200 ? b : s; } }
    let v = -MAT * 2, best = 0, n = 0; const a0 = a;
    for (const m of ranger(j, j.generer(false), tt, ply)) {
      const q = j.b[m >> 7 & 127] || m >> 14; if (!pv && !ech && d < 3 && n > 3 && !q && ev + 130 * d + 60 < a && Math.abs(a) < MAT - 200) continue;
      if (!j.jouer(m)) continue; n++; let s;
      if (n === 1) s = -cherche(j, d - 1, -b, -a, ply + 1, true);
      else { let r = d > 2 && n > 3 && !q && !ech ? 1 + (n > 9 ? 1 : 0) + (d > 5 && n > 18 ? 1 : 0) : 0; if (r && j.echec()) r = 0; s = -cherche(j, d - 1 - r, -a - 1, -a, ply + 1, true); if (s > a && r) s = -cherche(j, d - 1, -a - 1, -a, ply + 1, true); if (s > a && s < b) s = -cherche(j, d - 1, -b, -a, ply + 1, true); }
      j.annuler(); if (coupe) return 0;
      if (s > v) { v = s; best = m; if (s > a) a = s; if (a >= b) { if (!q) { if (tue[ply * 2] !== m) { tue[ply * 2 + 1] = tue[ply * 2]; tue[ply * 2] = m; } const h = j.b[m & 127] << 7 | m >> 7 & 127; his[h] = Math.min(6e6, his[h] + d * d); } break; } }
    }
    if (!n) return ech ? ply - MAT : 0; if (v < -MAT) v = a0;
    let s = v; if (s > MAT - 200) s += ply; else if (s < 200 - MAT) s -= ply; tH[i] = j.hb; tM[i] = best; tS[i] = s; tD[i] = d; tF[i] = v >= b ? 1 : v > a0 ? 0 : 2; return v;
  }
  // meilleur coup, approfondissement progressif ; `large` : tous les coups reçoivent une note juste
  function reflechir(j, prof, ms, large) {
    coupe = false; noeuds = 0; stop = maintenant() + ms; his.fill(0); tue.fill(0); let L = j.legaux().map(m => ({ m, s: 0 })), garde = L; if (!L.length) return []; if (L.length === 1 && !large) return L;
    for (let d = 1; d <= prof; d++) {
      let a = -MAT * 2; const N = [];
      for (const x of L) { j.jouer(x.m); let s; if (large || !N.length) s = -cherche(j, d - 1, -MAT * 2, large ? MAT * 2 : -a, 1, true); else { s = -cherche(j, d - 1, -a - 1, -a, 1, true); if (s > a && !coupe) s = -cherche(j, d - 1, -MAT * 2, -a, 1, true); } j.annuler(); if (coupe) break; N.push({ m: x.m, s }); if (s > a) a = s; }
      if (coupe) { if (N.length && N[0] && !large) { const t = N.reduce((q, x) => x.s > q.s ? x : q); if (t.m !== garde[0].m) garde = [t, ...garde.filter(x => x.m !== t.m)]; } break; }
      N.forEach((x, i) => { x.o = i; }); N.sort((x, y) => y.s - x.s || x.o - y.o); garde = L = N; reflechir.prof = d; if (Math.abs(L[0].s) > MAT - 100 && d > 3) break; if (maintenant() > stop - ms * 0.45 && !large) break;
    }
    return garde;
  }

  /* ---------- les habitués ---------- */
  const CAR = { neutre: { feu: 1, mur: 1, vie: 1 }, gege: { feu: 2.6, mur: 0.35, vie: 1.2 }, mado: { feu: 0.5, mur: 2.2, vie: 0.8 }, nino: { feu: 1.4, mur: 0.9, vie: 2 } };
  const LIVRE = { // ouvertures préférées, en coups de case à case
    neutre: ['e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6', 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6', 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8'],
    gege: ['e2e4 e7e5 f2f4 e5f4 g1f3 g7g5 h2h4 g5g4 f3e5', 'e2e4 e7e5 f2f4 d7d5 e4d5 e5e4', 'e2e4 c7c5 d2d4 c5d4 c2c3 d4c3 b1c3 b8c6 g1f3 d7d6 f1c4', 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 e4e5 f6d7 f2f4', 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 c6a5', 'd2d4 e7e5 d4e5 b8c6 g1f3 d8e7', 'e2e4 c7c6 d2d4 d7d5 f2f3 d5e4 f3e4 e7e5 g1f3', 'd2d4 g8f6 c2c4 c7c5 d4d5 b7b5 c4b5 a7a6'],
    mado: ['d2d4 d7d5 c1f4 g8f6 e2e3 c7c5 c2c3 b8c6 b1d2 e7e6 g1f3 f8d6 f4g3', 'd2d4 g8f6 c1f4 e7e6 e2e3 c7c5 c2c3', 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 h2h4 h7h6', 'e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2 c6c5', 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 e7e6 e2e3 b8d7', 'd2d4 g7g6 c1f4 f8g7 e2e3 d7d6 g1f3 g8f6'],
    nino: ['c2c4 e7e5 b1c3 g8f6 g2g3 d7d5 c4d5 f6d5 f1g2 d5b6', 'g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1 f8e7 d2d3 e8g8', 'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g7g6 c2c4 f8g7 c1e3', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5', 'e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 g1f3 c8g4', 'c2c4 c7c5 g1f3 g8f6 b1c3 b8c6 g2g3 g7g6'],
  };
  // profondeur, temps, écart toléré (centièmes de pion), chances de laisser passer quelque chose
  const NIVEAU = [{ p: 1, ms: 250, ec: 130, rate: 0.30 }, { p: 3, ms: 500, ec: 55, rate: 0.10 }, { p: 5, ms: 1100, ec: 18, rate: 0.02 }, { p: 30, ms: 2200, ec: 0, rate: 0 }];
  function coupBot(coups, niveau, style) {
    const j = new Jeu(coups), n = NIVEAU[niveau], pref = coups.join(' '); car = CAR[style] || CAR.neutre;
    const l = LIVRE[style] || LIVRE.neutre, suite = l.filter(x => pref ? x.startsWith(pref + ' ') : true).map(x => x.split(' ')[coups.length]).filter(Boolean);
    if (suite.length && coups.length < [3, 6, 12, 14][niveau]) { const m = j.lire(suite[Math.floor(Math.random() * suite.length)]); if (m) return { c: j.ecrire(m), livre: true }; }
    tH.fill(0);
    if (!n.ec) { const R = reflechir(j, n.p, n.ms, false); return { c: j.ecrire(R[0].m), s: R[0].s, prof: reflechir.prof, n: noeuds }; }
    let prof = n.p; if (Math.random() < n.rate) prof = Math.max(1, prof - 2);
    const R = reflechir(j, prof, n.ms, true), best = R[0].s; if (best > MAT - 100 && Math.random() > n.rate) return { c: j.ecrire(R[0].m), s: best };
    // choisit parmi les coups proches du meilleur, avec une hésitation propre au niveau
    const lim = best - n.ec * 2.2; let t = null, q = -1e9; for (const x of R) { if (x.s < lim) continue; const v = x.s + (Math.random() + Math.random() - 1) * n.ec * 1.5; if (v > q) { q = v; t = x; } } return { c: j.ecrire(t.m), s: t.s };
  }
  // conseil au joueur : le moteur au calme, sans caractère
  function conseil(coups, ms = 900) { const j = new Jeu(coups); car = CAR.neutre; tH.fill(0); const R = reflechir(j, 30, ms, false); return R.length ? { c: j.ecrire(R[0].m), s: R[0].s } : null; }
  // relecture : pour chaque position, la note côté blanc et le meilleur coup
  function relire(coups, suivi, ms = 110) {
    const j = new Jeu(); car = CAR.neutre; tH.fill(0);
    for (let i = 0; i <= coups.length; i++) { const f = j.legaux().length ? 0 : j.echec() ? -MAT : 0, R = j.legaux().length ? reflechir(j, 8, ms, false) : [], s = R.length ? R[0].s : f; suivi(i, j.trait ? -s : s, R.length ? j.ecrire(R[0].m) : ''); if (i < coups.length) j.jouer(j.lire(coups[i])); }
  }
  return { Jeu, coupBot, conseil, relire, reflechir, evaluer, de, vers, promo, drap, nomCase, laCase, LIVRE, NIVEAU, noeuds: () => noeuds };
};
if (typeof module !== 'undefined') module.exports = { MOTEUR };
