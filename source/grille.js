/* ============================================================
   LA GRILLE : quatre à la suite, façon bistrot. Deux plaques de fer
   émaillé percées et cerclées de laiton, cadre et porte-jetons en
   acajou, jetons de bakélite ou d'animaux en relief.
   La grille se dresse en travers de la table, z = 0.
   ============================================================ */
const PAS4 = 0.046, RJ = 0.0205, EJ = 0.0038, GY = 0.050, GB = 0.010; // pas des trous, rayon et demi-épaisseur d'un jeton, bas de la plaque, bordure
const GL = PAS4 * 7 + GB * 2, GH = PAS4 * 6 + GB * 2, ZP0 = 0.0052, ZP1 = 0.0082, RT = 0.0181, HAUT4 = GY + GH;
const RAIL = { z: 0.178, y: 0.0262, pas: 0.0084 };
const celX = c => (c - 3) * PAS4, celY = r => GY + GB + (r + 0.5) * PAS4;

/* Peinture en relief : une pile de galets, chacun donne couleur et bosse.
   Rend la couleur et la carte des normales d'une face de jeton. */
function peindre(scene, nom, N, fond, galets, bord) {
  const H = new Float32Array(N * N), A = new Uint8ClampedArray(N * N * 4), n = noiseGrid(64), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), G = galets.map(g => ({ ...g, k: hex(g.c), co: Math.cos(g.a || 0), si: Math.sin(g.a || 0) }));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N * 2 - 1, y = 1 - (j + 0.5) / N * 2, r = Math.hypot(x, y); let [c, h] = fond(x, y, r, n);
    if (r < bord) for (const g of G) {
      const X = (g.s ? Math.abs(x) : x) - g.x, Y = y - g.y, u = (X * g.co + Y * g.si) / g.rx, v = (-X * g.si + Y * g.co) / g.ry, e = g.e || 2, d = e === 2 ? Math.hypot(u, v) : Math.pow(Math.pow(Math.abs(u), e) + Math.pow(Math.abs(v), e), 1 / e), f = g.f || 0.06; if (d > 1) continue;
      const a = lisse(1, 1 - f, d) * (g.o === undefined ? 1 : g.o), dome = Math.sqrt(Math.max(0, 1 - d * d)), poil = g.p ? 1 + (n(x * 34 * (g.px || 1) + 90, y * 34 / (g.px || 1) + 90, 64, 64) - 0.5) * g.p : 1, t = (0.80 + 0.24 * dome) * poil;
      c = c.map((q, k) => q + (Math.min(255, g.k[k] * t) - q) * a); h += (g.h || 0) * dome * (g.p ? 0.9 + 0.1 * poil : 1);
    }
    const o = j * N + i; H[o] = h; A[o * 4] = c[0]; A[o * 4 + 1] = c[1]; A[o * 4 + 2] = c[2]; A[o * 4 + 3] = 255;
  }
  const tex = (s, f) => texFrom(scene, nom + s, N, N, g => { const im = g.createImageData(N, N); f(im.data); g.putImageData(im, 0, 0); });
  return [tex('c', d => d.set(A)), tex('n', d => { const at = (i, j) => H[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const dx = (at(i + 1, j) - at(i - 1, j)) * N / 4, dy = (at(i, j - 1) - at(i, j + 1)) * N / 4, l = Math.hypot(dx, dy, 1), o = (j * N + i) * 4; d[o] = 127.5 - dx / l * 127.5; d[o + 1] = 127.5 - dy / l * 127.5; d[o + 2] = 127.5 + 127.5 / l; d[o + 3] = 255; } })];
}
const NOIR4 = '#17100c';
const CAPY = [ // capybara, un yuzu sur la tête
  { s: 1, x: 0.36, y: 0.47, rx: 0.115, ry: 0.13, a: -0.3, c: '#8a5c34', h: 0.10 }, { s: 1, x: 0.365, y: 0.465, rx: 0.06, ry: 0.075, a: -0.3, c: '#4a2f1b', h: -0.05 },
  { x: 0, y: 0.06, rx: 0.47, ry: 0.54, e: 2.9, c: '#c08a4f', h: 0.20, p: 0.50, px: 2.6, f: 0.08 }, { x: 0, y: -0.27, rx: 0.53, ry: 0.42, e: 3.2, c: '#a87642', h: 0.20, p: 0.45, px: 2.4, f: 0.09 },
  { s: 1, x: 0.40, y: -0.13, rx: 0.12, ry: 0.08, c: '#f08d68', o: 0.6, f: 0.8 },
  { x: 0, y: -0.10, rx: 0.29, ry: 0.13, e: 2.6, c: '#5a3a24', h: 0.07, f: 0.22 }, { s: 1, x: 0.145, y: -0.10, rx: 0.062, ry: 0.036, a: 0.6, c: NOIR4, h: -0.06 },
  { x: 0, y: -0.30, rx: 0.016, ry: 0.12, c: '#4a2c1a', h: -0.03 }, { s: 1, x: 0.105, y: -0.43, rx: 0.12, ry: 0.024, a: 0.32, c: '#3a2114', h: -0.03 },
  { s: 1, x: 0.325, y: 0.215, rx: 0.098, ry: 0.092, c: '#6d4526', h: 0.02 }, { s: 1, x: 0.325, y: 0.205, rx: 0.078, ry: 0.074, c: NOIR4, h: 0.05 }, { s: 1, x: 0.315, y: 0.275, rx: 0.110, ry: 0.050, a: -0.10, c: '#ad7a44', h: 0.03 },
  { x: -0.300, y: 0.215, rx: 0.025, ry: 0.025, c: '#ffffff' }, { x: 0.350, y: 0.215, rx: 0.025, ry: 0.025, c: '#ffffff' },
  { x: 0, y: 0.60, rx: 0.170, ry: 0.145, c: '#ff9f1c', h: 0.17 }, { x: -0.05, y: 0.645, rx: 0.05, ry: 0.034, c: '#ffd98c', o: 0.7, f: 0.8 }, { x: 0.07, y: 0.722, rx: 0.085, ry: 0.034, a: 0.5, c: '#4c9a44', h: 0.04 }];
const TERRIER = [ // border terrier, sourcils et barbe en bataille
  { x: 0, y: 0.05, rx: 0.52, ry: 0.55, e: 2.3, c: '#d09a5c', h: 0.22, p: 0.60, px: 2.2, f: 0.10 }, { s: 1, x: 0.40, y: -0.12, rx: 0.17, ry: 0.30, a: 0.25, c: '#c08a50', h: 0.08, p: 0.7, px: 2.4, f: 0.3 },
  { x: 0, y: 0.40, rx: 0.10, ry: 0.24, c: '#d9ab72', o: 0.6, f: 0.9, p: 0.6 },
  { x: 0, y: -0.33, rx: 0.36, ry: 0.36, c: '#8f6640', h: 0.14, p: 0.8, px: 2.4, f: 0.16 }, { s: 1, x: 0.17, y: -0.40, rx: 0.17, ry: 0.25, a: -0.30, c: '#6a472b', h: 0.08, p: 0.9, px: 2.2, f: 0.25 },
  { x: 0, y: -0.545, rx: 0.085, ry: 0.115, c: '#e8788a', h: 0.05 }, { x: 0, y: -0.52, rx: 0.010, ry: 0.07, c: '#b84f63', h: -0.02 }, { s: 1, x: 0.10, y: -0.42, rx: 0.115, ry: 0.030, a: 0.34, c: '#2a1a10', h: -0.03 },
  { x: 0, y: -0.175, rx: 0.135, ry: 0.105, e: 2.4, c: '#1c1512', h: 0.11 }, { x: -0.035, y: -0.13, rx: 0.05, ry: 0.022, c: '#8d8580', o: 0.75, f: 0.8 }, { s: 1, x: 0.062, y: -0.195, rx: 0.030, ry: 0.024, c: '#000000', h: -0.03 }, { x: 0, y: -0.32, rx: 0.012, ry: 0.07, c: '#2a1a10', h: -0.02 },
  { s: 1, x: 0.215, y: 0.105, rx: 0.098, ry: 0.092, c: '#5a3b22', h: 0.02 }, { s: 1, x: 0.215, y: 0.10, rx: 0.080, ry: 0.080, c: NOIR4, h: 0.06 }, { x: -0.190, y: 0.130, rx: 0.026, ry: 0.026, c: '#ffffff' }, { x: 0.240, y: 0.130, rx: 0.026, ry: 0.026, c: '#ffffff' },
  { s: 1, x: 0.235, y: 0.225, rx: 0.135, ry: 0.050, a: -0.30, c: '#efcb9a', h: 0.07, p: 0.7, px: 2, f: 0.35 },
  { s: 1, x: 0.455, y: 0.36, rx: 0.165, ry: 0.225, a: -0.42, e: 2.2, c: '#4a3021', h: 0.12, p: 0.4, f: 0.12 }, { s: 1, x: 0.40, y: 0.50, rx: 0.16, ry: 0.07, a: -0.55, c: '#6b4830', h: 0.03, f: 0.6 }];
const TEINTE4 = [['#f4e0a8', '#dcbf7c', '#fff4d0'], ['#b9231f', '#7d1013', '#dc5140']];
function textureJeton(scene, camp, animaux) {
  const [a, b, c] = TEINTE4[camp].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), or = [222, 176, 92], mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
  const fond = (x, y, r, n) => { // bakélite marbrée, filet doré, rosace gravée
    const u = n(x * 3 + 9, y * 3 + 9, 64, 64), w = n(x * 5 + u * 5 + 20, y * 5 + 20, 64, 64); let k = mix(a, w > 0.5 ? c : b, Math.pow(Math.abs(w - 0.5) * 2, 1.6) * 0.75), h = 0; const f = 1 - lisse(0.010, 0.022, Math.abs(r - 0.755)); k = mix(k, or, f); h -= 0.02 * f;
    if (!animaux && r < 0.72) {
      const t = Math.atan2(y, x), p = Math.abs(Math.cos(t * 2)), e = 0.20 + 0.46 * Math.pow(p, 5), q = Math.abs(Math.sin(t * 2)), e2 = 0.14 + 0.27 * Math.pow(q, 4), s1 = lisse(0.035, -0.01, r - e), s2 = lisse(0.035, -0.01, r - e2);
      h += 0.055 * s1 * (1 - r) * 1.5 - 0.05 * (1 - lisse(0.0, 0.03, Math.abs(((t * 2 / Math.PI + 4.5) % 1) - 0.5) * r)) * s1 * 0.0 + 0.03 * s2; k = mix(k, camp ? [226, 178, 96] : [150, 34, 34], Math.max(s1, s2 * 0.85) * 0.92); const o = 1 - lisse(0.010, 0.024, Math.abs(r - 0.655)); h -= 0.035 * o; k = mix(k, b, o * 0.7);
    } else if (animaux && r < 0.735) k = mix(k, camp ? [120, 14, 22] : [250, 238, 204], 0.55);
    return [k, h];
  };
  return peindre(scene, 'jeton' + camp + animaux, 512, fond, animaux ? camp ? TERRIER : CAPY : [], 0.74);
}
function meshJeton(scene) { // tourné autour de z, même dessin des deux côtés
  const R = RJ * 1000, e = EJ * 1000, demi = [[[0, e - 0.9], [R * 0.76, e - 0.9]], [[R * 0.76, e - 0.9], [R * 0.785, e - 0.35], [R * 0.83, e]], [[R * 0.83, e], [R * 0.93, e], [R * 0.975, e - 0.45], [R, e - 1.4]], [[R, e - 1.4], [R, 0]]], pos = [], nor = [], uv = [], ind = [];
  for (const s of [1, -1]) { const m = tourner(scene, 't', demi, { tour: 34, patine: 0, troue: true }), p = m.getVerticesData('position'), n = m.getVerticesData('normal'), i0 = pos.length / 3; for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 2], z = p[i + 1] * s; pos.push(x, y, z); nor.push(n[i], n[i + 2], n[i + 1] * s); uv.push(0.5 + s * x / (2 * RJ) * 0.995, 0.5 + y / (2 * RJ) * 0.995); } for (const k of m.getIndices()) ind.push(i0 + k); m.dispose(); }
  return maille(scene, 'jeton', pos, ind, nor, uv);
}

function buildGrille(scene, table) {
  const B = BABYLON, MB = B.MeshBuilder, { pbr, mats, lum, soft, sg } = table, root = new B.TransformNode('grille', scene); root.parent = table.top;
  const poser = (m, mat, x = 0, y = 0, z = 0, par = root) => { m.material = mat; m.parent = par; m.position.set(x, y, z); m.isPickable = false; return m; }, ombre = m => { sg.addShadowCaster(m, false); return m; }, { mAcajou, mLaiton } = mats;
  // la plaque émaillée
  const tw = 1536, th = Math.round(tw * GH / GL), tEmail = texFrom(scene, 'email4', tw, th, (g, w, h) => dessineEmail(g, w, h));
  function dessineEmail(g, w, h) {
    const k = w / GL, n = noiseGrid(256), im = g.createImageData(w, h), d = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = n(x / 90, y / 90, 256, 256) * 0.6 + n(x / 22, y / 22, 256, 256) * 0.4, t = 0.88 + q * 0.20, o = (y * w + x) * 4; d[o] = 22 * t; d[o + 1] = 98 * t; d[o + 2] = 71 * t; d[o + 3] = 255; } g.putImageData(im, 0, 0);
    const X = c => (GB + c * PAS4) * k, Y = r => h - (GB + r * PAS4) * k; g.strokeStyle = '#e3bd6d'; g.lineWidth = 0.0011 * k; const m = 0.0042 * k; g.strokeRect(m, m, w - 2 * m, h - 2 * m); g.lineWidth = 0.0005 * k; g.strokeRect(m * 1.55, m * 1.55, w - 3.1 * m, h - 3.1 * m);
    for (let c = 0; c <= 7; c++) for (let r = 0; r <= 6; r++) { // étoile entre les trous, demi-étoile sur les bords
      const x = X(c), y = Y(r), R = 0.0092 * k, q = 0.0021 * k; g.save(); g.beginPath(); g.rect(m * 1.8, m * 1.8, w - 3.6 * m, h - 3.6 * m); g.clip(); g.translate(x, y); g.fillStyle = '#e3bd6d'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 4, l = i & 1 ? q : R; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0 + (i & 1 ? Math.cos(a) * q : Math.cos(a) * R), Math.sin(a) * l); } g.closePath(); g.fill();
      g.fillStyle = '#0f4a36'; g.beginPath(); g.arc(0, 0, 0.0017 * k, 0, 7); g.fill(); g.fillStyle = '#f7e3ad'; g.beginPath(); g.arc(0, 0, 0.0009 * k, 0, 7); g.fill(); g.restore(); }
  }
  const mEmail = pbr('email4', '#ffffff', 0, 0.13, tEmail); mEmail.enableSpecularAntiAliasing = true;
  { const pos = [], nor = [], uv = [], ind = [], N = 32, V = (x, y, z, n) => { pos.push(x, y, z); nor.push(...n); uv.push(x / GL + 0.5, (y - GY) / GH); return pos.length / 3 - 1; }, Q = (a, b, c, d) => ind.push(a, b, c, a, c, d);
    for (const s of [1, -1]) for (const z of [ZP1 * s, ZP0 * s]) { const n = [0, 0, Math.abs(z) === ZP1 ? s : -s], h = PAS4 / 2;
      for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) { const cx = celX(c), cy = celY(r); let p = null; for (let i = 0; i <= N; i++) { const a = i / N * 6.283185, co = Math.cos(a), si = Math.sin(a), m = h / Math.max(Math.abs(co), Math.abs(si)), q = [V(cx + co * m, cy + si * m, z, n), V(cx + co * RT, cy + si * RT, z, n)]; if (p) Q(p[0], q[0], q[1], p[1]); p = q; } }
      const x0 = -GL / 2, x1 = GL / 2, y0 = GY, y1 = GY + GH; for (const [a, b, c, d] of [[x0, y0, x1, y0 + GB], [x0, y1 - GB, x1, y1], [x0, y0 + GB, x0 + GB, y1 - GB], [x1 - GB, y0 + GB, x1, y1 - GB]]) Q(V(a, b, z, n), V(c, b, z, n), V(c, d, z, n), V(a, d, z, n)); }
    for (const s of [1, -1]) { const x0 = -GL / 2, x1 = GL / 2, y1 = GY + GH, y0 = GY; for (const [n, L] of [[[0, 1, 0], [[x0, y1], [x1, y1]]], [[0, -1, 0], [[x0, y0], [x1, y0]]]]) Q(...[[0, ZP0], [1, ZP0], [1, ZP1], [0, ZP1]].map(([i, z]) => V(L[i][0], L[i][1], z * s, n))); }
    const m = ombre(poser(maille(scene, 'plaques', pos, ind, nor, uv), mEmail)); m.receiveShadows = true; }
  // un cerclage de laiton par trou, de chaque côté, en une seule pièce
  const anneau = (prof, tour) => { const m = tourner(scene, 'a', prof, { tour, patine: 0, troue: true }), r = { p: m.getVerticesData('position'), n: m.getVerticesData('normal'), i: m.getIndices() }; m.dispose(); return r; };
  const graver = (nom, A, L) => { const pos = [], nor = [], ind = []; for (const [x, y, z, s] of L) { const o = pos.length / 3; for (let i = 0; i < A.p.length; i += 3) { pos.push(x + A.p[i], y + A.p[i + 2], z + A.p[i + 1] * s); nor.push(A.n[i], A.n[i + 2], A.n[i + 1] * s); } for (const k of A.i) ind.push(o + k); } return maille(scene, nom, pos, ind, nor); };
  { const L = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const s of [1, -1]) L.push([celX(c), celY(r), ZP1 * s, s]); const q = RT * 1000; poser(graver('cerclages', anneau([[[q + 2.5, 0], [q + 1.8, 1.3], [q + 0.5, 1.3], [q - 0.5, 0.4]], [[q - 0.5, 0.4], [q - 0.5, -2.8]]], 30), L), mLaiton); }
  // verre fumé au fond de chaque trou, visible du seul côté du joueur : le décor derrière ne se confond plus avec un jeton
  { const m = lum('fume4', '#06120d', 0.74); m.zOffset = 0; m.backFaceCulling = true; for (const s of [1, -1]) { const w = GL / 2 - 0.004, y0 = GY + 0.004, y1 = GY + GH - 0.004, z = -s * (ZP0 - 0.0003); poser(maille(scene, 'fume', [-w, y0, z, w, y0, z, w, y1, z, -w, y1, z], [0, 1, 2, 0, 2, 3], [0, 0, s, 0, 0, s, 0, 0, s, 0, 0, s]), m).alphaIndex = 1000; } }
  // cadre : montants tournés, baguettes, barre de vidage
  const xm = GL / 2 + 0.0085; for (const s of [-1, 1]) {
    const h = (GY + GH) * 1000 + 6, c = tourner(scene, 'montant', [[[13, 15], [14, 17], [13, 21]], [[10.5, 21], [12.5, 26], [12.5, 30], [9.5, 36]], [[9.5, 36], [8.2, 60], [8.2, h - 40], [9.5, h - 14]], [[9.5, h - 14], [12, h - 9], [12, h - 4], [10, h]]], { tour: 26, patine: 0 }); ombre(poser(c, mAcajou, s * xm));
    const f = tourner(scene, 'pomme', [[[10.5, h], [11, h + 1.5], [8, h + 3]], [[5, h + 3], [4.2, h + 5], [5, h + 7]], [[5, h + 7], [9.2, h + 11], [9.6, h + 15.5], [6.4, h + 21], [2.4, h + 23.5], [0, h + 26]]], { tour: 26, patine: 0 }); ombre(poser(f, mLaiton, s * xm));
    for (const y of [38, h - 17]) { const b = tourner(scene, 'bague', [[[9.4, 0], [10.4, 0.5], [10.4, 2.5], [9.4, 3]]], { tour: 26, patine: 0 }); poser(b, mLaiton, s * xm, y / 1000); }
    const t = MB.CreateBox('joue', { width: 0.006, height: GH, depth: ZP0 * 2 }, scene); poser(t, mAcajou, s * (GL / 2 - 0.003), GY + GH / 2, 0); }
  const barre = new B.TransformNode('barre', scene); barre.parent = root; { const yb = GY + GB + PAS4 / 2 - RJ - 0.0026; ombre(poser(MB.CreateBox('b', { width: GL + 0.044, height: 0.0052, depth: 0.0088 }, scene), mLaiton, 0.012, yb, 0, barre)); const k = tourner(scene, 'bouton', [[[4, 0], [4.4, 3]], [[4.4, 3], [8.5, 5.5], [9.5, 10], [7, 14.5], [0, 16]]], { tour: 24, patine: 0 }); k.rotation.z = -Math.PI / 2; ombre(poser(k, mLaiton, GL / 2 + 0.032, yb, 0, barre)); }
  // socle : moulure d'acajou, dessus marqueté
  const sw = 0.452, sd = 0.150; ombre(poser(plaque(scene, 'socle4', sw, sd, 0.020, [[[0.004, 0], [0.004, 0.002]], [[0, 0.002], [0, 0.006], [0.002, 0.0095]], [[0.0045, 0.0105], [0.0050, 0.0130], [0.0075, 0.0155]]], { sansDessus: true }), mAcajou)).receiveShadows = true;
  const tSocle = texFrom(scene, 'socle4', 1536, 512, (g, w, h) => dessineSocle(g, w, h)); function dessineSocle(g, w, h) {
    g.drawImage(table.bois.acajou, 0, 0, w, h); const k = w / sw; g.strokeStyle = '#d9b679'; g.lineWidth = 0.0013 * k; const rr4 = (m, r) => { g.beginPath(); g.moveTo(m + r, m); g.arcTo(w - m, m, w - m, h - m, r); g.arcTo(w - m, h - m, m, h - m, r); g.arcTo(m, h - m, m, m, r); g.arcTo(m, m, w - m, m, r); g.closePath(); }; rr4(0.0125 * k, 0.010 * k); g.stroke(); g.lineWidth = 0.0005 * k; rr4(0.0148 * k, 0.008 * k); g.stroke();
    for (const s of [0, 1]) { g.save(); g.translate(w / 2, h / 2); if (s) g.rotate(Math.PI); g.fillStyle = '#e6c78d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${0.0175 * k}px "Abril Fatface", Georgia, serif`; g.fillText('Quatre à la suite', 0, 0.041 * k); for (const q of [-1, 1]) { g.save(); g.translate(q * 0.103 * k, 0.041 * k); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = (i & 1 ? 0.0016 : 0.0058) * k; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * l, Math.sin(a) * l); } g.fill(); g.fillRect(q > 0 ? 0.012 * k : -0.075 * k, -0.0004 * k, 0.063 * k, 0.0008 * k); g.restore(); } g.restore(); } }
  const dessus = poser(plaque(scene, 'dessus4', sw, sd, 0.020, [[[0.0075, 0.0154], [0.0075, 0.0155]]], { uv: (x, y, z) => [x / sw + 0.5, 0.5 - z / sd] }), pbr('dessus4', '#ffffff', 0, 0.24, tSocle)); dessus.receiveShadows = true;
  // porte-jetons
  const rails = [1, -1].map(s => { const n = new B.TransformNode('rail', scene); n.parent = root; n.position.z = s * RAIL.z; const L = RAIL.pas * 21 + 0.006, pos = [], nor = [], uv = [], ind = [], a0 = 0.62, R = RJ + 0.0008, yc = RAIL.y, P = [[[-0.0255, 0], [-0.0265, 0.0015], [-0.0265, 0.0125], [-0.0245, 0.0150], [-Math.sin(1.05) * R - 0.0014, yc - Math.cos(1.05) * R + 0.0004]], [], [[Math.sin(1.05) * R + 0.0014, yc - Math.cos(1.05) * R + 0.0004], [0.0245, 0.0150], [0.0265, 0.0125], [0.0265, 0.0015], [0.0255, 0]]]; for (let i = 0; i <= 14; i++) { const a = -1.05 + i / 14 * 2.1; P[1].push([Math.sin(a) * R, yc - Math.cos(a) * R]); }
    for (const q of P) { const o = pos.length / 3; q.forEach((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nz = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; for (const x of [-L / 2, L / 2]) { pos.push(x, p[1], p[0]); nor.push(0, ny, nz); uv.push(x * 3, (p[0] + p[1]) * 6); } }); for (let i = 0; i + 1 < q.length; i++) { const a = o + i * 2; ind.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
    const m = ombre(poser(maille(scene, 'gorge', pos, ind, nor, uv), mAcajou, 0, 0, 0, n)); m.receiveShadows = true;
    for (const q of [-1, 1]) { const b = plaque(scene, 'joue', 0.055, 0.031, 0.008, [[[0.0015, -0.004], [0, -0.0025], [0, 0.0025], [0.0015, 0.004]]], { dessous: true }); b.rotation.x = Math.PI / 2; b.rotation.y = Math.PI / 2; b.rotation.order = undefined; b.rotationQuaternion = B.Quaternion.RotationYawPitchRoll(Math.PI / 2, 0, 0).multiply(B.Quaternion.RotationYawPitchRoll(0, Math.PI / 2, 0)); ombre(poser(b, mAcajou, q * (L / 2 + 0.004), 0.0155, 0, n)); const d = tourner(scene, 'cabochon', [[[7, 0], [7.2, 1], [5, 2], [0, 2.6]]], { tour: 22, patine: 0 }); d.rotation.z = -q * Math.PI / 2; poser(d, mLaiton, q * (L / 2 + 0.008), 0.0155, 0, n); }
    const o = poser(MB.CreateGround('o', { width: L + 0.05, height: 0.085 }, scene), table.tapisDoux, 0, 0.0011, 0, n); o.scaling.set(1.05, 1, 1.05); return n; });
  poser(MB.CreateGround('o', { width: sw * 1.22, height: sd * 1.42 }, scene), table.tapisDoux, 0, 0.0012, 0);
  // jetons
  const base = meshJeton(scene), jeux = {}; const jeu = nom => { if (jeux[nom]) return jeux[nom]; return jeux[nom] = [0, 1].map(c => { const [t, b] = textureJeton(scene, c, nom === 'animaux'), m = pbr('jeton' + c + nom, '#ffffff', 0, nom === 'animaux' ? 0.34 : 0.22, t); m.bumpTexture = b; b.level = nom === 'animaux' ? 1 : 0.8; m.enableSpecularAntiAliasing = true; const q = base.clone('jeton' + c + nom); q.material = m; q.isVisible = false; q.isPickable = false; q.receiveShadows = true; return q; }); };
  base.isVisible = false; const nouveau = (camp, nom) => { const m = jeu(nom)[camp].createInstance('j'); m.parent = root; m.isPickable = false; sg.addShadowCaster(m); return m; }, jeter = m => { sg.removeShadowCaster(m); m.dispose(); };
  // lumières : dernier coup, conseil, alignement ; et l'ombre du jeton à venir
  const q = RT * 1000, An = anneau([[[q + 3.1, 1.2], [q + 2.5, 2.3], [q + 0.3, 2.3], [q - 0.2, 1.2]]], 36), cercle = (nom, hex, a) => { const m = poser(graver(nom, An, [[0, 0, ZP1, 1], [0, 0, -ZP1, -1]]), lum(nom, hex, a)); m.setEnabled(false); return m; };
  const marques = { dernier: cercle('der4', '#ffd977', 0.95), conseil: cercle('con4', '#8ff0b6', 1), vise: cercle('vis4', '#fff4d6', 0.55), ligne: [0, 1, 2, 3, 4, 5, 6].map(i => cercle('lig' + i, '#ffe08a', 1)) };
  const fantome = [0, 1].map(c => { const m = base.clone('fantome' + c), t = lum('fantome' + c, c ? '#d8433c' : '#fff0c4', 0.5); m.isVisible = true; poser(m, t); m.scaling.setAll(0.97); m.setEnabled(false); return m; });
  root.setEnabled(false); const fixes = root.getChildMeshes(false).filter(m => !m.isDescendantOf(barre) && !Object.values(marques).flat().includes(m) && !fantome.includes(m) && m !== base); table.fixer(fixes);
  return { root, rails, barre, nouveau, jeter, marques, fantome, jeu, lettres: () => { const g = tSocle.getContext(); dessineSocle(g, 1536, 512); tSocle.update(); } };
}
