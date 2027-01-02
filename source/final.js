/* ============================================================
   LE ROI TOMBE : la fin d'une partie d'échecs, jouée par les vraies pièces.
   Le roi perdant vacille, bascule et roule. Gagné : nos pièces font la ronde autour de lui.
   Perdu : ses pions s'approchent, se penchent, et l'un d'eux le pousse du pied.
   Les cases (v.sq) ne changent pas : ranger() remet tout en place ensuite.
   ============================================================ */
const Fin = {
  on: false, p: new BABYLON.Vector3(), c: new BABYLON.Vector3(),
  possible: () => over !== null && over < 2 && !CALME.matches && cfg.cine && !Loc.plat,
  lancer(gagnant) {
    this.sc = null; if (!echecs()) { const s = FINALES[cfg.jeu], perdu = over === 1 && !partie.local; cine.annuler(); const d = s.lancer(gagnant, perdu); if (!d) return 0; this.sc = s; this.on = true; this.t = 0; this.perdu = perdu; this.choc = true; marquer(); if (!xrOn) document.body.classList.add('film'); return d; }
    const roi = vis.find(v => v.type === 6 && v.sq >= 0 && v.noir === (gagnant ^ 1)); if (!roi) return 0;
    const P = partie, perdu = over === 1 && !P.local; cine.annuler(); this.on = true; this.t = -0.5; this.roi = roi; this.perdu = perdu; this.chute = perdu ? 2.0 : 1.35; this.duree = perdu ? 7.6 : 7.0; this.choc = false; this.pousse = 99; this.temps = -1;
    const cote = perdu ? roi.noir : gagnant, n = perdu ? 5 : 8, [rx, rz] = lieu(roi.sq);
    // perdu : les pions d'abord, les plus proches. Gagné : les plus belles pièces
    const L = vis.filter(v => v.sq >= 0 && v !== roi && v.noir === cote).map(v => ({ v, d: Math.hypot(lieu(v.sq)[0] - rx, lieu(v.sq)[1] - rz) })).sort((a, b) => perdu ? (a.v.type !== 1) - (b.v.type !== 1) || a.d - b.d : b.v.type - a.v.type || a.d - b.d).slice(0, n).map(q => q.v);
    const R = this.R = perdu ? 0.098 : Math.max(0.092, L.length * 0.050 / 6.2832), lim = 0.222 - R, cx = this.cx = clamp(rx, -lim, lim), cz = this.cz = clamp(rz, -lim, lim);
    // il tombe là où il y a de la place, de préférence vers le centre et en travers de l'image
    const H = this.H = HAUT[6] * (vivant() ? 0.85 : 1), autres = vis.filter(v => v.sq >= 0 && v !== roi).map(v => [...lieu(v.sq), v]), place = a => { const X = Math.cos(a), Z = Math.sin(a); let m = 1; for (const [x, z] of autres) { const q = clamp((x - rx) * X + (z - rz) * Z, 0, H); m = Math.min(m, Math.hypot(x - rx - X * q, z - rz - Z * q)); } const bx = rx + X * H, bz = rz + Z * H, hors = Math.max(0, Math.abs(bx) - 0.215, Math.abs(bz) - 0.215); return Math.min(m, 0.042) - hors * 3 + 0.010 * Math.abs(X) + 0.008 * (Math.hypot(cx - rx, cz - rz) > 0.01 ? (X * (cx - rx) + Z * (cz - rz)) / Math.hypot(cx - rx, cz - rz) : 0); };
    let mieux = -9; for (let i = 0; i < 48; i++) { const a = i * 0.1309 - 3.1416, q = place(a); if (q > mieux) { mieux = q; this.a0 = a; } } this.s = Math.cos(this.a0) * (cz - rz) - Math.sin(this.a0) * (cx - rx) < 0 ? -1 : 1;
    this.r0 = { x: rx, z: rz }; this.az = (rx > 0.02 ? -1 : 1) * 0.35;
    // places autour du roi, chacun prend la plus proche dans l'ordre du cercle
    const ang = v => { const [x, z] = lieu(v.sq); return Math.atan2(z - cz, x - cx); }; L.sort((a, b) => ang(a) - ang(b));
    const arc = perdu ? 3.5 : 6.2832, pas = perdu ? arc / Math.max(1, L.length - 1) : arc / L.length; let dec = 0;
    if (!perdu && L.length) { let sx = 0, sz = 0; L.forEach((v, i) => { const a = ang(v) - i * pas; sx += Math.cos(a); sz += Math.sin(a); }); dec = Math.atan2(sz, sx); }
    this.L = L.map((v, i) => { const [x0, z0] = lieu(v.sq), a = perdu ? (L.length < 2 ? -1.5708 : -1.5708 - arc / 2 + i * pas) : dec + i * pas, t0 = this.chute + 0.75 + (perdu ? 0.28 : 0.09) * i, d = Math.hypot(cx + Math.cos(a) * R - x0, cz + Math.sin(a) * R - z0), b = Math.max(1, Math.round(d / 0.06)); return { v, a, t0, d: b * (perdu ? 0.24 : 0.17), b, bi: 0, x0, z0, i }; });
    // les autres s'écartent un peu, sans se toucher
    const dedans = new Set(L), A = vis.filter(v => v.sq >= 0 && v !== roi && !dedans.has(v)).map(v => { const [x, z] = lieu(v.sq); return { v, x0: x, z0: z, x, z }; }), M = R + 0.052;
    for (let k = 0; k < 120; k++) { for (let i = 0; i < A.length; i++) { const p = A[i]; for (let j = i + 1; j < A.length; j++) { const q = A[j], dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1e-4, e = (0.043 - d) / 2; if (e > 0) { p.x += dx / d * e; p.z += dz / d * e; q.x -= dx / d * e; q.z -= dz / d * e; } } const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz) || 1e-4; if (d < M) { p.x = cx + dx / d * M; p.z = cz + dz / d * M; } p.x = clamp(p.x, -0.228, 0.228); p.z = clamp(p.z, -0.228, 0.228); } }
    this.A = A; for (const v of [roi, ...L, ...A.map(q => q.v)]) { v.a = v.g = null; v.fin = true; v.tombe = 0; v.px = v.pz = v.roule = v.saut = v.sx = v.tourne = v.e = v.es = 0; } 
    for (const q of A) { q.x1 = q.x; q.z1 = q.z; const X = Math.cos(this.a0), Z = Math.sin(this.a0), w = clamp((q.x0 - rx) * X + (q.z0 - rz) * Z, 0, H); q.tot = Math.hypot(q.x0 - rx - X * w, q.z0 - rz - Z * w) < 0.034; } this.tour = 0;
    for (const q of this.L) { const X = cx + Math.cos(q.a) * R, Z = cz + Math.sin(q.a) * R; if (Math.hypot(q.x0 - cx, q.z0 - cz) < 0.07) q.t0 = this.chute + 0.46; const D = Math.hypot(X - q.x0, Z - q.z0); q.vole = D > 0.03 && [...A.map(o => [o.x, o.z]), [cx, cz]].some(([x, z]) => { const k = clamp(((x - q.x0) * (X - q.x0) + (z - q.z0) * (Z - q.z0)) / (D * D), 0, 1); return Math.hypot(q.x0 + (X - q.x0) * k - x, q.z0 + (Z - q.z0) * k - z) < 0.045; }); if (q.vole) { q.b = 1; q.d = 0.42 + D * 0.9; } }
    if (!xrOn) document.body.classList.add('film'); return this.duree;
  },
  // pose une pièce penchée de « pente » vers la direction « dir », en pivotant sur le bord de son pied
  poser(v, x, y, z, dir, pente, lacet = 0) {
    const r = PIED[v.type], dx = Math.cos(dir), dz = Math.sin(dir), k = r * (1 - Math.cos(pente)), h = y + r * Math.sin(Math.abs(pente)); v.x = x; v.y = h; v.z = z;
    v.m.position.set(x + dx * k, h, z + dz * k); _ax.set(dz, 0, -dx); Q4.RotationAxisToRef(_ax, pente, _q1); Q4.RotationAxisToRef(V3.UpReadOnly, v.ry0 + lacet, _q2); v.m.rotationQuaternion = v.m.rotationQuaternion || new Q4(); _q1.multiplyToRef(_q2, v.m.rotationQuaternion); v.m.scaling.setAll(v.ech || 1);
    const haut = Math.max(0, y - EPA), on = pente < 0.5 && haut < 0.055; if (v.o.isEnabled() !== on) v.o.setEnabled(on); if (on) { v.o.position.set(x + haut * 0.34, EPA + 0.0006, z - haut * 0.3); v.o.scaling.setAll(PIED[v.type] * 2.75 * (1 + haut * 9)); } if (v.r) v.r.setEnabled(false);
  },
  maj(dt) {
    if (!this.on) return; bouge = true; if (this.sc) { this.t += dt; this.sc.maj(this.t, dt); return; } const ral = Math.abs(this.t - this.chute - 0.28) < 0.2 ? 0.45 : 1; this.t += dt * ral; const t = this.t, { roi, perdu, chute, cx, cz, R } = this, u = t - chute;
    /* le roi */
    let pente = 0, dir = this.a0, x = this.r0.x, z = this.r0.z, lacet = 0; const bout = vivant() ? 1.53 : 1.63;
    if (t > 0 && u < 0) { const k = t / chute; pente = Math.abs(Math.sin(t * (perdu ? 6.2 : 8.5))) * 0.17 * k * k + 0.02 * k; if (Math.sin(t * (perdu ? 6.2 : 8.5)) < 0 && k < 0.86) dir += Math.PI; }
    if (u >= 0) {
      const k = Math.min(1, u / 0.46); pente = 0.10 + (bout - 0.10) * k * k * k; if (u > 0.46) { const w = u - 0.46; pente = bout - 0.16 * Math.exp(-w * 7) * Math.abs(Math.sin(w * 15)); }
      if (!this.choc && u >= 0.46) { this.choc = true; this.secousse = 1; marquer(); snd.roi(monde(roi)); pulseAll(0.7, 90); vibre([30, 40, 30]); }
      // couché, il roule sur un arc autour de sa tête, puis se cale
      const w = Math.max(0, u - 0.46), p = Math.max(0, t - this.pousse), roule = 0.42 * this.s * (1 - Math.exp(-2.1 * w) * Math.cos(3.4 * w)) + 0.30 * this.s * Math.exp(-1.6 * p) * Math.sin(4.2 * p), g = lisse(0, 1.1, w), H = this.H / 2 + PIED[6]; dir = this.a0 + roule; lacet = -roule * 9;
      const mx = this.r0.x + Math.cos(this.a0) * H, mz = this.r0.z + Math.sin(this.a0) * H; x = mx + (cx - mx) * g - Math.cos(dir) * H; z = mz + (cz - mz) * g - Math.sin(dir) * H;
      if (u < 0.46) { x = this.r0.x; z = this.r0.z; }
    }
    this.poser(roi, x, EPA, z, dir, pente, lacet);
    /* le choc fait sauter les pièces, plus fort près du roi ; celles qui gênent s'écartent */
    const c = u - 0.46, bond = (v, x, z) => { if (c < 0) return 0; const d = Math.hypot(x - this.r0.x, z - this.r0.z), w = c - d * 0.55; return w > 0 && w < 0.24 ? 0.016 * Math.max(0.15, 1 - d * 2.4) * Math.sin(Math.PI * w / 0.24) : 0; };
    for (const q of this.A) { const k = q.tot ? lisse(-0.34, -0.04, c) : lisse(0.1, 0.8, c), X = q.x0 + (q.x1 - q.x0) * k, Z = q.z0 + (q.z1 - q.z0) * k; this.poser(q.v, X, EPA + bond(q.v, X, Z), Z, 0, 0); }
    /* la ronde, ou les curieux */
    const T0 = Math.max(0, ...this.L.map(q => q.t0 + q.d)) + 0.1, fond = lisse(this.duree + 7, this.duree + 4, t), danse = Math.max(0, t - T0), BAT = 0.42, n = Math.floor(danse / BAT), f = danse / BAT - n; if (!perdu) this.tour = (this.tour || 0) + (danse > 0 ? dt * ral * 0.55 * fond * lisse(0, 0.8, danse) : 0);
    if (!perdu && danse > 0 && n !== this.temps && fond > 0.5 && state === 'jeu') { this.temps = n; const q = this.L.find(q => q.i % 2 === n % 2); if (q && n) for (const d of [0, 0.03]) snd.pose(monde(q.v), 0.8 + d * 6, 0.42, d); }
    for (const q of this.L) {
      const v = q.v, k = clamp((t - q.t0) / q.d, 0, 1), a = q.a + (this.tour || 0), X1 = cx + Math.cos(a) * R, Z1 = cz + Math.sin(a) * R, e = q.vole ? k * k * (3 - 2 * k) : k; let X = q.x0 + (X1 - q.x0) * e, Z = q.z0 + (Z1 - q.z0) * e, y = bond(v, q.x0, q.z0), pen = 0, di = a + Math.PI, la = 0;
      if (k > 0 && k < 1) { const g = Math.hypot(q.x0 - X1, q.z0 - Z1); y += (q.vole ? 0.112 : g > 0.07 ? 0.024 : 0.013) * Math.abs(Math.sin(Math.PI * k * q.b)); const b = Math.floor(k * q.b); if (b !== q.bi) { q.bi = b; snd.pose(monde(v), poids(v), 0.45); } pen = 0.07 * Math.abs(Math.sin(Math.PI * k * q.b)); di = Math.atan2(Z1 - q.z0, X1 - q.x0); }
      else if (k >= 1 && !q.fait) { q.fait = true; snd.pose(monde(v), poids(v), 0.6); }
      if (k >= 1 && !perdu) { const actif = q.i % 2 === n % 2; if (actif) y += 0.020 * Math.sin(Math.PI * f) * fond; pen = 0.13 * Math.sin(Math.PI * f) * fond * (danse > 0 ? 1 : 0); di = a + (actif ? Math.PI : 0); }
      if (k >= 1 && perdu) { // il se penche pour regarder, se redresse, puis l'un d'eux donne un petit coup
        const w = t - q.t0 - q.d - 0.15; pen = 0.42 * lisse(0, 0.45, w) * (1 - 0.45 * lisse(1.5, 1.9, w) + 0.3 * lisse(2.5, 2.9, w)); if (q.i === (this.L.length >> 1)) { const m = T0 + 0.9, h = t - m; if (h > 0 && h < 0.5) { const s = Math.sin(Math.PI * h / 0.5); X += Math.cos(di) * 0.030 * s; Z += Math.sin(di) * 0.030 * s; y += 0.006 * s; } if (h > 0.25 && this.pousse === 99) { this.pousse = t; snd.pose(monde(roi), 1.3, 0.5); } }
      }
      if (cfg.pieces === 'animaux' && v.ry0 !== undefined) { const ve = (perdu ? Math.atan2(-Math.cos(a + Math.PI), -Math.sin(a + Math.PI)) : Math.PI + 0.25 * Math.sin(a)) - v.ry0; la = Math.atan2(Math.sin(ve), Math.cos(ve)) * lisse(0, 1, k); }
      this.poser(v, X, EPA + y, Z, di, pen, la);
    }
    /* la caméra : près du roi, puis elle recule et tourne */
    this.secousse = (this.secousse || 0) * Math.exp(-dt * 7); if (!xrOn) {
      const port = innerWidth < innerHeight, g = lisse(chute + 0.6, chute + 2.0, t), D = (port ? 0.50 : 0.40) + g * ((port ? 0.66 : 0.50) - (port ? 0.50 : 0.40)) * (perdu ? 0.45 : 1), h = (perdu ? 0.62 : 0.66) + g * (perdu ? 0.14 : 0.26), az = this.az * (1 - g * 0.4) + (t + 0.5) * (perdu ? 0.045 : -0.07) * Math.sign(this.az), X = this.r0.x + (cx - this.r0.x) * lisse(0, chute + 0.6, t), Z = this.r0.z + (cz - this.r0.z) * lisse(0, chute + 0.6, t);
      this.c.set(X, H_TABLE + EPA + 0.040 - g * 0.022, Z); this.p.set(X + Math.sin(az) * Math.cos(h) * D, this.c.y + Math.sin(h) * D, Z + Math.cos(az) * Math.cos(h) * D); if (this.secousse > 0.02) { this.p.x += Math.sin(t * 90) * this.secousse * 0.005; this.p.y += Math.sin(t * 130) * this.secousse * 0.005; }
    }
  },
  arreter() { // les pièces restent où elles sont, ranger() les ramène chez elles
    if (!this.on) return; this.on = false; this.tour = 0; if (this.sc) { const s = this.sc, O = s === FINALES.quatre ? Qu : s === FINALES.chicane ? Ch : null; this.sc = null; s.arreter(); if (O) { document.body.classList.remove('film'); O.ranger(true); return; } } document.body.classList.remove('film'); for (const v of vis) if (v.fin) { v.fin = false; v.m.rotationQuaternion = null; v.y = EPA; v.px = v.pz = v.roule = 0; montrer(v); } bouge = true;
  },
};
const _ax = new BABYLON.Vector3(), _q1 = new BABYLON.Quaternion(), _q2 = new BABYLON.Quaternion();
