/* ============================================================
   FINALES : la fin des dames, de quatre à la suite et de chicane, jouée
   par les vrais objets. Même principe que les échecs (voir final.js) :
   Fin tient l'horloge et la caméra, chaque scène bouge ses pièces.
   lancer() rend la durée avant le menu, 0 pour garder la fin ordinaire.
   ============================================================ */
// éloigne des pièces d'un cercle, sans qu'elles se touchent ni sortent du plateau
function ecarter(A, cx, cz, M, D, B = 0.228) {
  for (let k = 0; k < 120; k++) for (let i = 0; i < A.length; i++) { const p = A[i]; for (let j = i + 1; j < A.length; j++) { const q = A[j], dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1e-4, e = (D - d) / 2; if (e > 0) { p.x += dx / d * e; p.z += dz / d * e; q.x -= dx / d * e; q.z -= dz / d * e; } } const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz) || 1e-4; if (d < M) { p.x = cx + dx / d * M; p.z = cz + dz / d * M; } p.x = clamp(p.x, -B, B); p.z = clamp(p.z, -B, B); } return A;
}
const bosse = k => 4 * k * (1 - k), rebondir = (w, h, n = 3) => { let d = 0.16; for (let i = 0; i < n; i++) { if (w < d) return h * bosse(w / d); w -= d; d *= 0.62; h *= 0.35; } return 0; };
const vise = (c, x, y, z, D, h, az) => { Fin.c.set(x, H_TABLE + y, z); Fin.p.set(x + Math.sin(az) * Math.cos(h) * D, Fin.c.y + Math.sin(h) * D, z + Math.cos(az) * Math.cos(h) * D); };
const debout = () => innerWidth < innerHeight;

const FINALES = {
  /* ---------- dames : la tour de pions. Gagné, elle tient. Perdu, elle s'écroule et un pion s'en va en roulant. ---------- */
  dames: {
    lancer(gagnant, perdu) {
      const cote = perdu ? gagnant ^ 1 : gagnant, tous = vis.filter(v => v.noir === cote).sort((a, b) => (a.sq < 0) - (b.sq < 0) || Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)), n = Math.min(perdu ? 8 : 10, tous.length); if (n < 3) return 0;
      const L = tous.slice(0, n).sort((a, b) => a.maille - b.maille); let y = EPA; const r = k => (Math.sin(k * 12.9898 + 4.1) * 43758.5453 % 1 + 1) % 1; this.perdu = perdu;
      this.T = L.map((v, i) => { const h = ED * (v.maille || 1), q = { v, i, h, y, x0: v.x, y0: v.y, z0: v.z, dx: (r(i) - 0.5) * (perdu ? 0.0075 : 0.0022), dz: (r(i + 40) - 0.5) * (perdu ? 0.006 : 0.0022), t0: 0.5 + i * (perdu ? 0.27 : 0.25), d: 0.46, la: r(i + 9) * 6.28 }; y += h; return q; }); this.haut = y - EPA; this.fini = 0.5 + (n - 1) * (perdu ? 0.27 : 0.25) + 0.5; this.casse = this.fini + 1.0;
      if (perdu) this.T.forEach((q, i) => { const a = 1.5708 + (r(i + 21) - 0.5) * 2.6, u = (i + 1) / n; q.vx = Math.cos(a) * (0.05 + 0.20 * u) + 0.05 * u; q.vz = Math.sin(a) * (0.04 + 0.17 * u); q.bx = (0.030 * Math.pow(u, 2)); });
      const pris = new Set(L), A = ecarter(vis.filter(v => v.sq >= 0 && !pris.has(v)).map(v => ({ v, x0: v.x, z0: v.z, x: v.x, z: v.z })), 0, 0, perdu ? 0.15 : 0.085, 0.0395); this.A = A; for (const q of [...this.T, ...A]) { q.v.a = q.v.route = null; q.v.fin = true; } return perdu ? 7.2 : 6.6;
    },
    maj(t, dt) {
      const { perdu, fini, casse, T } = this, c = t - casse;
      for (const q of this.A) { const k = lisse(0, 0.5, t), moi = !perdu && q.v.noir === T[0].v.noir, w = t - fini - Math.hypot(q.x, q.z) * 1.6, s = moi && w > 0 && state === 'jeu' ? 0.018 * Math.max(0, Math.sin(w * 7.5)) * lisse(3.4, 2.4, w) : 0; Fin.poser(q.v, q.x0 + (q.x - q.x0) * k, EPA + s, q.z0 + (q.z - q.z0) * k, 0, 0); }
      const choc = T.reduce((m, q) => { const w = t - q.t0 - q.d; return w > 0 && w < 0.3 ? Math.max(m, Math.exp(-w * 12)) : m; }, 0), pend = perdu && c < 0 ? 0.020 * lisse(-1.3, 0, c) * Math.sin(t * 6.5) : 0.0022 * Math.sin(t * 5) * Math.exp(-Math.max(0, t - fini));
      for (const q of T) {
        const v = q.v, k = clamp((t - q.t0) / q.d, 0, 1), f = (q.y - EPA) / Math.max(0.03, this.haut); let X = q.dx + pend * f * f * 2.2, Z = q.dz, Y = q.y - (t > q.t0 + q.d ? choc * 0.0006 : 0), pen = 0, dir = 0;
        if (k < 1) { const u = k * k * (3 - 2 * k); X = q.x0 + (X - q.x0) * u; Z = q.z0 + (Z - q.z0) * u; Y = q.y0 + (q.y - q.y0) * u + (0.05 + (q.y - EPA) * 0.7) * bosse(k); pen = k > 0 ? 6.2832 * u : 0; dir = Math.atan2(-q.z0, -q.x0); this.libre(v, X, Y, Z, dir, pen, q.la * u, q.h); continue; }
        if (!q.pose) { q.pose = true; snd.pose(monde(v), 0.75 + q.i * 0.05, 0.9); pulseAll(0.12, 10); }
        if (perdu && c > 0) { this.chute(q, c, dt); continue; }
        // gagné : le dernier fait la pirouette au sommet
        if (!perdu && q === T[T.length - 1]) { const w = (t - fini - 0.35) % 1.5, o = t - fini - 0.35 > 0 && t < fini + 6 && w < 0.56; if (o) { const g = w / 0.56; this.libre(v, X, Y + 0.075 * bosse(g), Z, t, 6.2832 * g, q.la + g * 3, q.h); q.saute = true; continue; } if (q.saute) { q.saute = false; if (state === 'jeu') snd.pose(monde(v), 0.8, 0.8); } }
        Fin.poser(v, X, Y, Z, 0, 0, q.la);
      }
      if (perdu && c > 0 && !this.bruit) { this.bruit = true; for (let i = 0; i < T.length; i++) snd.pose(V(0, EPA, 0), 0.7 + Math.random() * 0.5, 0.9, 0.12 + i * 0.055); snd.roi(V(0, EPA, 0)); pulseAll(0.6, 110); vibre([20, 30, 20, 30, 40]); }
      const p = debout(), g = lisse(0, fini, t), b = perdu ? lisse(0, 1, c) : 0; vise(0, 0, EPA + this.haut * 0.45 * (1 - b), b * 0.03, (p ? 0.62 : 0.50) - g * 0.06 + b * 0.10, 0.50 + b * 0.35, -0.35 + t * 0.08);
    },
    // un disque autour de son centre
    libre(v, x, y, z, dir, pente, lacet, h) { Fin.poser(v, x, y, z, dir, 0, lacet); const dx = Math.cos(dir), dz = Math.sin(dir), s = Math.sin(pente) * h / 2, c = Math.cos(pente) * h / 2; _ax.set(dz, 0, -dx); Q4.RotationAxisToRef(_ax, pente, _q1); Q4.RotationAxisToRef(V3.UpReadOnly, v.ry0 + lacet, _q2); _q1.multiplyToRef(_q2, v.m.rotationQuaternion); v.m.position.set(x - dx * s, y + h / 2 - c, z - dz * s); const o = y - EPA < 0.055 && Math.abs(pente % 3.1416) < 0.6; if (v.o.isEnabled() !== o) v.o.setEnabled(o); },
    chute(q, c, dt) {
      const r = PIED[q.v.type], n = this.T.length, X0 = q.dx + q.bx, roule = q.i >= n - 2; // les deux du haut partent sur la tranche
      const tf = Math.sqrt(Math.max(0.0005, 2 * (q.y - EPA) / 3.2)), a = Math.atan2(q.vz, q.vx), V0 = Math.hypot(q.vx, q.vz);
      if (c < tf) { const k = c / tf; return this.libre(q.v, X0 + q.vx * c, q.y - 1.6 * c * c + (roule ? r * k * k : 0), q.dz + q.vz * c, a, (roule ? 1.5708 : 6.2832 * Math.round(q.i / 4)) * k, q.la, q.h); }
      const w = c - tf; if (!q.touche) { q.touche = true; snd.pose(V(q.v.x, EPA, q.v.z), 0.8, 0.5); }
      if (!roule) { const g = 1 - Math.exp(-w * 5), L = V0 * tf + V0 * 0.22 * g, pen = 0.16 * Math.exp(-w * 4) * Math.abs(Math.sin(w * 22)); return Fin.poser(q.v, clamp(X0 + Math.cos(a) * L, -0.225, 0.225), EPA + rebondir(w, 0.010, 2), clamp(q.dz + Math.sin(a) * L, -0.225, 0.225), a, pen, q.la); }
      // il roule en courbe, ralentit, tourne sur lui-même et se couche
      const s = q.i === n - 1 ? 1 : -1, D = q.i === n - 1 ? 2.1 : 1.3, u = clamp(w / D, 0, 1), L = 0.34 * (u - u * u / 2) * (q.i === n - 1 ? 1 : 0.7), K = s * 13, b0 = s > 0 ? 0.25 : 2.9, x1 = X0 + q.vx * tf, z1 = q.dz + q.vz * tf, b = b0 + K * L * (0.5 + u), X = clamp(x1 + (Math.sin(b0 + K * L) - Math.sin(b0)) / K, -0.225, 0.225), Z = clamp(z1 - (Math.cos(b0 + K * L) - Math.cos(b0)) / K, -0.225, 0.225), couche = lisse(0.55, 1, u), fin = clamp((w - D) / 0.5, 0, 1), pen = 1.5708 - s * 0 - 0.35 * couche - (1.5708 - 0.35) * (fin * fin), tour = fin > 0 ? 5 * fin : 0;
      const dir = b + 1.5708 + tour; this.libre(q.v, X, EPA + (r - q.h / 2) * Math.sin(pen) + Math.max(0, q.h / 2 * Math.cos(pen) - q.h / 2), Z, dir, fin >= 1 ? 0 : pen, q.la + L / r, q.h); if (fin >= 1 && !q.fini) { q.fini = true; snd.pose(V(X, EPA, Z), 0.7, 0.7); }
    },
    arreter() { this.bruit = false; },
  },

  /* ---------- quatre à la suite : la grille se vide. Gagné, les quatre rebondissent dedans. Perdu, notre dernier jeton hésite et tombe. ---------- */
  quatre: {
    lancer(gagnant, perdu) {
      const l = partie.j.ligne(); if (!l) return 0; if (!Qu.fete) Qu.feter(); Qu.film = null; this.perdu = perdu; const J = Qu.J.filter(t => t.cell >= 0), S = new Set(l), col = s => s % 7; this.T0 = 1.5; this.vide = false;
      this.H = J.filter(t => S.has(t.cell)).sort((a, b) => col(a.cell) - col(b.cell)).map((t, i) => ({ t, x: Qu.cx(col(t.cell)), y: celY(t.cell / 7 | 0), i, c: col(t.cell) })); this.R = J.filter(t => !S.has(t.cell)); this.D = null;
      if (perdu) { const M = this.R.filter(t => t.camp === (gagnant ^ 1)).sort((a, b) => Math.abs(col(a.cell) - 3) * 2 - (a.cell / 7 | 0) - Math.abs(col(b.cell) - 3) * 2 + (b.cell / 7 | 0)); this.D = M[0] || null; if (this.D) { this.R = this.R.filter(t => t !== this.D); this.dx = this.D.x; this.dy = this.D.y; } }
      const X = this.H.reduce((s, q) => s + q.x, 0) / this.H.length, Y = this.H.reduce((s, q) => s + q.y, 0) / this.H.length; this.X = X; this.Y = Y; return perdu && this.D ? 7.4 : 6.6;
    },
    maj(t) {
      const { T0, H, perdu } = this, u = t - T0;
      if (u > 0 && !this.vide) { // la barre s'ouvre, tout le reste dégringole
        this.vide = true; Qu.vide = 1.9; if (state !== 'accueil') snd.vidage(V(GL / 2, GY, 0)); const o = [0, 0]; for (const q of this.R) { const s = q.camp === partie.camp ? 1 : -1, k = 0.05 + (q.y - GY) * 1.1 + Math.random() * 0.10; q.vr = (Math.random() - 0.5) * 9; q.cell = -1; q.rang = o[q.camp]++; const r = Qu.rail(q); q.q = Qu.net ? [{ x: q.x, y: q.y, z: 0, ry: 0, d: 0.01, delai: k }, { chute: true, x: q.x, y: -0.45, sourd: true }] : [{ x: q.x, y: q.y, z: 0, ry: 0, d: 0.01, delai: k }, { chute: true, x: q.x, y: 0.0155 + RJ * 0.5, sourd: true, fuite: s }, { ...r, d: 0.4, h: 0.05, delai: Math.random() * 0.25 }]; }
        for (const q of [...H.map(h => h.t), this.D]) if (q) { q.fin = true; q.q = []; } Qu.fete = null; Qu.eteindre(); this.B = -1;
      }
      if (u > 0) for (const q of H) {
        const T = q.t, P = 0.78, w = u - 0.35 - (q.c % 7) * 0.13; let y = q.y, rz = 0; if (!perdu && w > 0) { const k = w / P, n = Math.floor(k), f = k - n, e = lisse(9, 6, t), A = PAS4 * 2.7 * e; y += A * bosse(f); rz = (q.c % 2 ? -1 : 1) * (n + f * f * (3 - 2 * f)) * 3.1416 * (e > 0.02 ? 1 : 0); if (n !== q.n && n > 0 && e > 0.3 && state === 'jeu') snd.jeton(V(q.x, q.y, 0), 0.5, 3); q.n = n; if (e <= 0.02) rz = Math.round(rz / 6.2832) * 6.2832; }
        else if (perdu && w > 0) rz = 0.14 * Math.sin(w * 5) * lisse(5, 3.5, w); T.x = q.x; T.z = 0; T.y = y; T.ry = T.rx = 0; T.rz = rz; T.ech = 1; Qu.montrer(T);
      }
      if (u > 0 && this.D) { // il regarde à gauche, à droite, puis descend d'étage en étage
        const T = this.D, w = u - 1.5; let y = this.dy, rz = 0, sx = 0; if (w < 0) { const g = lisse(-0.8, -0.5, w) * lisse(0, -0.05, w); rz = 0.5 * Math.sin((w + 0.8) * 7.8) * g; sx = 0.0012 * Math.sin(t * 60) * lisse(-0.25, 0, w); } else { const n = Math.floor(w / 0.42), f = (w / 0.42) % 1, bas = this.dy - (n + lisse(0.55, 1, f)) * PAS4; y = bas; rz = 0.25 * Math.sin(w * 9) * (bas > GY ? 1 : 0); if (n !== this.B) { if (this.B >= 0 && y > GY - 0.02) snd.jeton(V(T.x, y, 0), 0.5, 1); this.B = n; } if (y < GY + 0.01) { const z = this.sort = this.sort || t, s = t - z; y = GY + 0.01 - 0.25 * s - 3.7 * s * s; rz = s * 4; if (!Qu.net && y < 0.0155 + RJ) { y = 0.0155 + RJ; rz = 0.5; if (!this.tombe) { this.tombe = true; snd.jeton(V(T.x, y, 0), 0.9); } } y = Math.max(y, -0.5); } }
        T.x = this.dx + sx; T.y = y; T.z = 0; T.rx = T.ry = 0; T.rz = rz; T.ech = 1; Qu.montrer(T);
      }
      const p = debout(), g = lisse(T0 - 0.3, T0 + 0.9, t), D = (p ? 0.66 : 0.46) + g * (p ? 0.20 : 0.14), a = (this.X > 0.01 ? -1 : 1) * 0.34 * Math.cos(t * 0.45), cx = this.X * (1 - g * 0.7), cy = this.Y + (GY + GH * 0.48 - this.Y) * g; vise(0, cx, cy, 0, D, 0.10, a);
    },
    arreter() { this.sort = 0; this.tombe = false; for (const t of Qu.J) { t.fin = false; t.q = []; } },
  },

  /* ---------- chicane : les barrières. Gagné, elles tombent en dominos autour du pion. Perdu, elles l'enferment et il regarde par-dessus. ---------- */
  chicane: {
    lancer(gagnant, perdu) {
      this.perdu = perdu; Ch.fete = 0; const B = Ch.B, moi = perdu ? gagnant ^ 1 : gagnant, P = this.P = Ch.P[moi], O = this.O = Ch.P[moi ^ 1]; this.px = P.x; this.pz = P.z; this.ox = O.x; this.oz = O.z; for (const t of [...B, P, O]) { t.q = []; t.leve = 0; t.fin = true; t.pose = 0; }
      if (!perdu) {
        const R = 0.100, n = B.length, st = 6.2832 / (n + 1.6), a0 = -1.1; this.st = st; this.L = B.slice().sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x)).map((t, i) => { const a = a0 + i * st; return { t, i, a, x0: t.x, y0: t.y, z0: t.z, r0: t.ry, x: Math.cos(a) * R, z: Math.sin(a) * R, t0: 0.55 + i * 0.075, d: 0.5 }; });
        this.fx = Math.hypot(O.x, O.z) < 0.17 ? 0.21 * Math.sign(O.x || 1) : O.x; this.fz = Math.hypot(O.x, O.z) < 0.17 ? -0.21 : O.z; this.D = 0.55 + n * 0.075 + 0.75; return 7.2;
      }
      const C = this.C = [clamp(P.x, -0.17, 0.17), clamp(P.z, -0.15, 0.17)], H = LMUR / 2 + EMUR / 2 + 0.0015, cote = [[0, -1, 0], [1, 0, 1], [-1, 0, 1], [0, 1, 0]], libre = B.slice(); this.L = cote.map(([x, z, v], i) => { const X = C[0] + x * H, Z = C[1] + z * H; libre.sort((a, b) => Math.hypot(a.x - X, a.z - Z) - Math.hypot(b.x - X, b.z - Z)); const t = libre.shift(); return { t, i, x0: t.x, y0: t.y, z0: t.z, r0: t.ry, x: X, z: Z, ry: v * 1.5708, t0: 1.1 + i * 0.62, d: 0.55 }; });
      let k = 0; this.G = libre.map(t => { const g = Math.hypot(t.x - C[0], t.z - C[1]) < 0.105, o = { t, x0: t.x, y0: t.y, z0: t.z, r0: t.ry, x1: t.x, y1: t.y, z1: t.z, r1: t.ry }; if (g) { o.x1 = (k++ % 5 - 2) * 0.0975; o.z1 = -0.315 - Math.floor((k - 1) / 5) * 0.022; o.y1 = 0; o.r1 = 0; } return o; });
      const d = Math.hypot(O.x - C[0], O.z - C[1]); this.fx = d < 0.10 ? C[0] + (O.x - C[0] || 0.1) / (d || 1) * 0.11 : O.x; this.fz = d < 0.10 ? C[1] + (O.z - C[1] || 0.05) / (d || 1) * 0.11 : O.z; this.fx = clamp(this.fx, -0.225, 0.225); this.fz = clamp(this.fz, -0.225, 0.225); return 7.2;
    },
    // barrière penchée d'un angle autour de son arête, vers le côté s
    mur(t, x, y, z, ry, angle, s) { const c = Math.cos(ry), n = Math.sin(ry), tx = n, tz = c, e = EMUR / 2; t.m.rotationQuaternion = t.m.rotationQuaternion || new Q4(); _ax.set(c, 0, -n); Q4.RotationAxisToRef(_ax, angle * s, _q1); Q4.RotationAxisToRef(V3.UpReadOnly, ry, _q2); _q1.multiplyToRef(_q2, t.m.rotationQuaternion); const k = e * (1 - Math.cos(angle)) * s, h = e * Math.sin(Math.abs(angle)); t.x = x; t.y = y; t.z = z; t.m.position.set(x + tx * k, y + h, z + tz * k); },
    pion(t, x, y, z, dir = 0, pen = 0, la = 0) { const r = 0.0135, dx = Math.cos(dir), dz = Math.sin(dir), k = r * (1 - Math.cos(pen)); t.x = x; t.y = y; t.z = z; t.m.rotationQuaternion = t.m.rotationQuaternion || new Q4(); _ax.set(dz, 0, -dx); Q4.RotationAxisToRef(_ax, pen, _q1); Q4.RotationAxisToRef(V3.UpReadOnly, la, _q2); _q1.multiplyToRef(_q2, t.m.rotationQuaternion); t.m.position.set(x + dx * k, y + r * Math.sin(Math.abs(pen)), z + dz * k); },
    vol(q, t, x, y, z, ry, h) { const k = clamp((t - q.t0) / q.d, 0, 1), u = k * k * (3 - 2 * k), dr = Math.atan2(Math.sin(2 * (ry - q.r0)), Math.cos(2 * (ry - q.r0))) / 2; this.mur(q.t, q.x0 + (x - q.x0) * u, q.y0 + (y - q.y0) * u + h * bosse(k), q.z0 + (z - q.z0) * u, k < 1 ? ry - dr * (1 - u) : ry, 0, 1); if (k >= 1 && !q.t.pose) { q.t.pose = 1; snd.pose(Ch.monde(q.t), 1.35, 0.7); pulseAll(0.15, 14); } return k; },
    sauts(x0, z0, x1, z1, k, n, h) { const b = (k * n) % 1; return [x0 + (x1 - x0) * k, EPA + (k < 1 && k > 0 ? h * bosse(b) : 0), z0 + (z1 - z0) * k]; },
    maj(t) {
      const p = debout(); if (!this.perdu) {
        const { D, L } = this, n = L.length, k = clamp((t - 0.2) / 1.1, 0, 1), [x, y, z] = this.sauts(this.px, this.pz, 0, 0, k, Math.max(2, Math.round(Math.hypot(this.px, this.pz) / 0.07)), 0.030), ko = lisse(0, 0.5, t); this.pion(this.O, this.ox + (this.fx - this.ox) * ko, EPA + (ko < 1 ? 0.03 * bosse(ko) : 0), this.oz + (this.fz - this.oz) * ko);
        if (k > 0 && k < 1) { const b = Math.floor(k * 4); if (b !== this.nb) { this.nb = b; snd.pose(V(x, y, z), 0.85, 0.6); } }
        // trois vagues : elles tombent, se relèvent, retombent
        const vague = 0.062, dur = n * vague + 0.35, w = t - D; let saut = 0; if (w > 0) { const c = Math.sin(w * 5.2); saut = 0.040 * Math.max(0, c) * lisse(8, 6, t); } if (t > D - 0.32 && w <= 0) saut = 0.055 * bosse((w + 0.32) / 0.32); this.pion(this.P, x, y + saut, z, t * 2, 0, t * 2.4); if (w > 0 && !this.boum) { this.boum = true; snd.pose(V(0, EPA, 0), 1.6, 1); pulseAll(0.5, 50); }
        for (const q of L) { const ry = -q.a; if (this.vol(q, t, q.x, EPA, q.z, ry, 0.075) < 1) continue; let a = 0; if (w > 0) { const f = w - q.i * vague, der = q.i === n - 1, max = der ? 1.5708 : 1.24, r = w - dur - 0.9 - (n - 1 - q.i) * 0.045; if (f > 0) { const g = clamp(f / 0.26, 0, 1); a = max * g * g; if (g >= 1) a -= (der ? 0.10 : 0.03) * Math.exp(-(f - 0.26) * 9) * Math.abs(Math.sin((f - 0.26) * 20)); if (f > 0.10 && q.t.pose === 1) { q.t.pose = 2; if (q.i % 2 === 0 || der) snd.pose(Ch.monde(q.t), 1.1 - q.i * 0.02, der ? 1 : 0.6); } } if (r > 0) a *= 1 - lisse(0, 0.34, r); const f2 = w - dur - 0.9 - n * 0.045 - 0.5 - q.i * vague; if (f2 > 0) { const g = clamp(f2 / 0.26, 0, 1); a = max * g * g; if (f2 > 0.10 && q.t.pose === 2) { q.t.pose = 3; if (q.i % 2 === 0 && state === 'jeu') snd.pose(Ch.monde(q.t), 1, 0.5); } } } this.mur(q.t, q.x, EPA, q.z, ry, a, -1); }
        const g = lisse(0, 1.6, t); vise(0, this.px * (1 - g) * 0.6, EPA + 0.015, this.pz * (1 - g) * 0.6, (p ? 0.68 : 0.52) - 0.05 * lisse(D, D + 2, t), 0.72 - 0.12 * lisse(D - 0.5, D + 1, t), 0.3 - t * 0.09); return;
      }
      const [cx, cz] = this.C, kp = lisse(0, 0.7, t), fini = 1.1 + 3 * 0.62 + 0.55, w = t - fini, ko = lisse(0.1, 0.7, t); for (const q of this.G) { const u = lisse(0, 0.7, t); this.mur(q.t, q.x0 + (q.x1 - q.x0) * u, q.y0 + (q.y1 - q.y0) * u + (q.x1 !== q.x0 ? 0.08 * bosse(u) : 0), q.z0 + (q.z1 - q.z0) * u, q.r0 + (q.r1 - q.r0) * u, 0, 1); }
      for (const q of this.L) this.vol(q, t, q.x, EPA, q.z, q.ry, 0.10);
      // il sursaute à chaque barrière, saute pour voir, puis s'accoude
      let y = EPA + (kp < 1 ? 0.02 * bosse(kp) : 0), dir = 1.5708, pen = 0, X = this.px + (cx - this.px) * kp, Z = this.pz + (cz - this.pz) * kp; for (const q of this.L) { const s = t - q.t0 - q.d; if (s > 0 && s < 0.2) { y += 0.010 * bosse(s / 0.2); dir = Math.atan2(cz - q.z, cx - q.x); pen = 0.16 * bosse(s / 0.2); } }
      if (w > 0.25) { const s = (w - 0.25) / 0.46, n = Math.floor(s), f = s - n; if (n < 3) { y += [0.030, 0.045, 0.060][n] * bosse(f); if (n !== this.nb) { this.nb = n; if (n) snd.pose(V(X, EPA, Z), 0.85, 0.8); } } else { const a = lisse(0, 0.5, w - 1.63 - 0.1); if (!this.boum) { this.boum = true; snd.pose(V(X, EPA, Z), 0.85, 0.8); } Z += 0.021 * a; dir = 1.5708 + 0.5 * Math.sin((w - 1.7) * 1.9) * a; pen = 0.30 * a + 0.03 * Math.sin(w * 3) * a; } } this.pion(this.P, X, y, Z, dir, pen);
      const ow = t - 1.2, os = ow > 0 ? 0.022 * Math.max(0, Math.sin(ow * 6)) * lisse(7, 5.5, t) : 0; this.pion(this.O, this.ox + (this.fx - this.ox) * ko, EPA + os, this.oz + (this.fz - this.oz) * ko);
      const g = lisse(0, 1.4, t); vise(0, cx, EPA + 0.016, cz, (p ? 0.56 : 0.44) - 0.10 * lisse(fini, fini + 1.6, t) , 0.62 - 0.14 * lisse(fini, fini + 1.5, t), (cx > 0.02 ? -1 : 1) * (0.42 - t * 0.05));
    },
    arreter() { this.boum = false; this.nb = -1; for (const t of [...Ch.B, ...Ch.P]) { t.fin = false; t.q = []; t.leve = 0; if (t.m.rotationQuaternion) { t.m.rotationQuaternion = null; t.m.rotation.set(0, t.ry, 0); } } },
  },
};
