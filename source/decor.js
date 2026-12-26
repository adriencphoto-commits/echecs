/* ============================================================
   DÉCOR : guéridon de bistrot, échiquier marqueté, pièces Staunton,
   pendule, café. Tout est fabriqué par le code, aucun fichier à charger.
   Unités en mètres. y = 0 au niveau du marbre dans « plateau ».
   ============================================================ */
const H_TABLE = 0.74, CASE = 0.055, EPA = 0.024;       // hauteur du marbre, côté d'une case, épaisseur de l'échiquier
const MARBRE = { w: 1.10, d: 0.66, r: 0.07 };
const HAUT = [0, 0.047, 0.0625, 0.071, 0.054, 0.0815, 0.095]; // hauteur des pièces P C F T D R (index du moteur)
const PIED = [0, 0.0145, 0.0172, 0.0172, 0.0178, 0.0192, 0.0200];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const COL = { mint: '#f2c75c', rose: '#ff8579' };
/*@ENV@*/
const lisse = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/* ---------- textures ---------- */
function veines(w, h, A, B, o) { // bois : fibres le long de x
  return makeCanvas(w, h, g => {
    const im = g.createImageData(w, h), d = im.data, n = noiseGrid(256), F = o.fil || 200;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, onde = n(u * 3, v * 5, 3, 5) * o.onde + n(u * 9, v * 11, 9, 11) * 0.28;
      let t = 0.5 + 0.5 * Math.sin((v * o.cernes + onde) * 6.2832); t = 0.34 + 0.30 * t * t * o.force; t += (n(u * 14, v * F, 14, F) - 0.5) * 0.46 + (n(u * 2, v * 3, 2, 3) - 0.5) * 0.3; if (n(u * 30, v * 250, 30, 250) > 0.88) t -= 0.18 * o.pores;
      t = clamp(t, 0, 1); const q = (y * w + x) * 4; for (let k = 0; k < 3; k++) d[q + k] = A[k] + (B[k] - A[k]) * t; d[q + 3] = 255;
    } g.putImageData(im, 0, 0);
  });
}
const texBois = (scene, nom, c) => { const t = texFrom(scene, nom, c.width, c.height, g => g.drawImage(c, 0, 0)); t.wrapU = t.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE; return t; };
function texMarbre(scene) {
  return texFrom(scene, 'marbre', 1024, 614, (g, w, h) => {
    const im = g.createImageData(w, h), d = im.data, n = noiseGrid(256), F = (x, y) => n(x, y, 256, 256);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w * 5, v = y / w * 5, a = F(u, v + 9), b = F(u * 2.1 + 31, v * 2.1), c = F(u * 4.7, v * 4.7 + 17), f = F(u * 11 + 5, v * 11), e = F(u * 60, v * 60);
      const q = a * 0.5 + b * 0.28 + c * 0.14 + f * 0.08, V = Math.abs(q * 0.9 + u * 0.075 + v * 0.16 - 0.80), V2 = Math.abs(q * 0.8 + u * 0.10 - v * 0.09 - 0.52), W = Math.abs(F(u * 1.1 + 70, v * 1.1 + q * 1.6) - 0.5);
      let k = 1 - 0.34 * Math.exp(-V * V * 9000) * lisse(0.2, 0.6, c) - 0.10 * Math.exp(-V * V * 260) - 0.24 * Math.exp(-V2 * V2 * 12000) * lisse(0.25, 0.65, b) - 0.14 * Math.exp(-W * W * 5000) * lisse(0.4, 0.7, c) - 0.10 * lisse(0.42, 0.75, q) + (e - 0.5) * 0.03; k = clamp(k, 0.3, 1);
      const o = (y * w + x) * 4; d[o] = 233 * k + 4; d[o + 1] = 230 * k + 4; d[o + 2] = 222 * k + 8; d[o + 3] = 255;
    } g.putImageData(im, 0, 0);
  });
}
/* Le plateau : chaque case est un placage au fil différent, filet clair, lettres et chiffres incrustés. */
function dessinePlateau(g, w, retourne, clair, fonce, cadre) {
  const M = 0.0305 / 0.501 * w, c = (w - M * 2) / 8; let r = 7; const al = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const k of [0, 1, 2, 3]) { g.save(); g.translate(w / 2, w / 2); g.rotate(k * Math.PI / 2); g.beginPath(); g.moveTo(-w / 2, -w / 2); g.lineTo(w / 2, -w / 2); g.lineTo(w / 2 - M - 2, -w / 2 + M + 2); g.lineTo(-w / 2 + M + 2, -w / 2 + M + 2); g.closePath(); g.clip(); g.drawImage(cadre, 0, 40 * k, cadre.width, cadre.height * 0.35, -w / 2, -w / 2, w, M + 4); g.restore(); g.save(); g.translate(w / 2, w / 2); g.rotate(k * Math.PI / 2 + Math.PI / 4); g.strokeStyle = 'rgba(20,8,3,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo((w / 2 - M) * Math.SQRT2, 0); g.lineTo(w, 0); g.stroke(); g.restore(); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const s = (i + j) % 2 ? fonce : clair, x = M + i * c, y = M + j * c; g.save(); g.beginPath(); g.rect(x, y, c, c); g.clip(); g.translate(x + c / 2, y + c / 2); g.rotate(al() < 0.5 ? 0 : Math.PI);
    const sw = s.width * 0.42, sh = s.height * 0.42; g.drawImage(s, al() * (s.width - sw), al() * (s.height - sh), sw, sh, -c / 2, -c / 2, c, c); g.fillStyle = al() < 0.5 ? `rgba(0,0,0,${al() * 0.10})` : `rgba(255,220,160,${al() * 0.07})`; g.fillRect(-c / 2, -c / 2, c, c); g.restore();
  }
  g.strokeStyle = 'rgba(30,14,6,.55)'; g.lineWidth = 1.6; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(M + i * c, M); g.lineTo(M + i * c, w - M); g.moveTo(M, M + i * c); g.lineTo(w - M, M + i * c); g.stroke(); }
  g.lineWidth = 7; g.strokeStyle = '#d9b679'; g.strokeRect(M - 6, M - 6, w - M * 2 + 12, w - M * 2 + 12); g.lineWidth = 1.5; g.strokeStyle = 'rgba(25,10,4,.7)'; g.strokeRect(M - 10, M - 10, w - M * 2 + 20, w - M * 2 + 20); g.strokeRect(M - 2, M - 2, w - M * 2 + 4, w - M * 2 + 4);
  g.fillStyle = '#e6c78d'; g.font = `400 ${M * 0.46}px "Abril Fatface", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) { const L = 'abcdefgh'[retourne ? 7 - i : i], N = '' + (retourne ? i + 1 : 8 - i), p = M + (i + 0.5) * c; for (const [t, x, y, a] of [[L, p, w - M * 0.44, 0], [L, p, M * 0.44, Math.PI], [N, M * 0.44, p, 0], [N, w - M * 0.44, p, Math.PI]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillText(t, 0, 1); g.restore(); } }
}

/* ---------- formes ---------- */
// oriente chaque triangle d'après les normales données
function maille(scene, nom, pos, ind, nor, uv, col) {
  for (let i = 0; i < ind.length; i += 3) {
    const a = ind[i] * 3, b = ind[i + 1] * 3, c = ind[i + 2] * 3, ux = pos[a] - pos[b], uy = pos[a + 1] - pos[b + 1], uz = pos[a + 2] - pos[b + 2], vx = pos[c] - pos[b], vy = pos[c + 1] - pos[b + 1], vz = pos[c + 2] - pos[b + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * (nor[a] + nor[b] + nor[c]) + y * (nor[a + 1] + nor[b + 1] + nor[c + 1]) + z * (nor[a + 2] + nor[b + 2] + nor[c + 2]) < 0) { const t = ind[i]; ind[i] = ind[i + 2]; ind[i + 2] = t; }
  }
  const m = new BABYLON.Mesh(nom, scene), v = new BABYLON.VertexData(); v.positions = pos; v.indices = ind; v.normals = nor; v.uvs = uv || new Array(pos.length / 3 * 2).fill(0); if (col) v.colors = col; v.applyToMesh(m); m.isPickable = false; return m;
}
const lin = h => { const c = BABYLON.Color3.FromHexString(h).toLinearSpace(); return [c.r, c.g, c.b]; };
/* Tournage : sections lissées [rayon, hauteur], arête vive entre deux sections.
   Les creux du profil sont assombris, comme la patine d'une vraie pièce. */
const alleger = (L, e) => { if (L.length < 3) return L; const a = L[0], b = L[L.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; let m = 0, k = 0; for (let i = 1; i + 1 < L.length; i++) { const d = Math.abs((L[i][0] - a[0]) * dy - (L[i][1] - a[1]) * dx) / l; if (d > m) { m = d; k = i; } } return m > e ? [...alleger(L.slice(0, k + 1), e).slice(0, -1), ...alleger(L.slice(k), e)] : [a, b]; };
function tourner(scene, nom, sections, o = {}) {
  const N = o.tour || 30, pas = o.pas || 4, pos = [], nor = [], uv = [], col = [], ind = [], pts = [], k = o.k || 0.001; let haut = 0;
  for (const s of sections) { const L = [], P = s.map(q => [q[0] * k, q[1] * k]), c = s.find(q => q[2]), teinte = c && c[2]; if (s.length < 3 || o.droit) L.push(...P); else for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let t = 0; t < pas; t++) { const x = t / pas; L.push([0, 1].map(q => 0.5 * (2 * b[q] + (d[q] - a[q]) * x + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * x * x + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * x * x * x))); } if (i + 2 === P.length) L.push(d); }
    const V = o.plie ? L : alleger(L, 0.000035), av = pts.length && pts[pts.length - 1].L; if (av && !o.troue) { const f = av[av.length - 1], g = V[0]; if (Math.hypot(f[0] - g[0], f[1] - g[1]) > 2e-5) pts.push({ L: [f, g], teinte: pts[pts.length - 1].teinte }); } pts.push({ L: V, teinte }); }
  const plat = pts.flatMap(q => q.L), creux = (r, y) => { let m = 0; for (const q of plat) { const d = Math.abs(q[1] - y); if (d < 0.004) m = Math.max(m, (q[0] - r) * (1 - d / 0.004)); } return 1 - clamp(m * 190, 0, 0.55); };
  for (const { L, teinte } of pts) {
    const o0 = pos.length / 3, T = teinte ? lin(teinte) : [1, 1, 1];
    L.forEach((q, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)]; let nx = b[1] - a[1], ny = -(b[0] - a[0]); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; haut += Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; const A = o.patine === 0 ? 1 : creux(q[0], q[1]);
      for (let j = 0; j <= N; j++) { const t = j / N * 6.283185, c = Math.cos(t), s = Math.sin(t); let r = Math.max(0, q[0]), y = q[1]; if (o.plie) [r, y] = o.plie(r, y, t); pos.push(c * r, y, s * r); nor.push(c * nx, ny, s * nx); uv.push(haut * 5.5, j / N); col.push(T[0] * A, T[1] * A, T[2] * A, 1); } });
    for (let i = 0; i + 1 < L.length; i++) for (let j = 0; j < N; j++) { const a = o0 + i * (N + 1) + j, b = a + N + 1; ind.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  return maille(scene, nom, pos, ind, nor, uv, col);
}
/* Sculpture : surface d'un champ de distances (négatif dedans). */
function sculpter(scene, nom, f, A, Z, pas, o = {}) {
  const n = [0, 1, 2].map(i => Math.ceil((Z[i] - A[i]) / pas) + 1), [X, Y, W] = n, V = new Float32Array(X * Y * W), id = new Int32Array(X * Y * W).fill(-1), at = (i, j, k) => (k * Y + j) * X + i, pos = [], nor = [], col = [], uv = [], ind = [];
  for (let k = 0; k < W; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) V[at(i, j, k)] = f(A[0] + i * pas, A[1] + j * pas, A[2] + k * pas);
  const e = pas * 0.35, G = (x, y, z) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l, l / (2 * e)]; };
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k + 1 < W; k++) for (let j = 0; j + 1 < Y; j++) for (let i = 0; i + 1 < X; i++) {
    let m = 0; const v = C.map((c, q) => { const t = V[at(i + c[0], j + c[1], k + c[2])]; if (t < 0) m |= 1 << q; return t; }); if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, c = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += C[a][0] + (C[b][0] - C[a][0]) * t; y += C[a][1] + (C[b][1] - C[a][1]) * t; z += C[a][2] + (C[b][2] - C[a][2]) * t; c++; }
    x = A[0] + (i + x / c) * pas; y = A[1] + (j + y / c) * pas; z = A[2] + (k + z / c) * pas; let g; for (let t = 0; t < 2; t++) { g = G(x, y, z); const d = clamp(f(x, y, z) / Math.max(0.5, g[3]), -pas * 0.6, pas * 0.6); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; } g = G(x, y, z);
    id[at(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(g[0], g[1], g[2]); const q = o.creux || 0.0025, a = o.patine === 0 ? 1 : clamp(0.45 + 0.55 * f(x + g[0] * q, y + g[1] * q, z + g[2] * q) / q, 0.42, 1), T = o.teinte ? o.teinte(x, y, z) : [1, 1, 1]; col.push(T[0] * a, T[1] * a, T[2] * a, 1); uv.push(y * 5.5, (x + z) * 9);
  }
  for (let k = 1; k + 1 < W; k++) for (let j = 1; j + 1 < Y; j++) for (let i = 1; i + 1 < X; i++) { const v = V[at(i, j, k)] < 0; for (const [a, b, c] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { if (v === V[at(i + a, j + b, k + c)] < 0) continue; const q = a ? [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]] : b ? [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] : [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], p = q.map(t => id[at(i - t[0], j - t[1], k - t[2])]); if (p.some(t => t < 0)) continue; ind.push(p[0], p[1], p[2], p[0], p[2], p[3]); } }
  return maille(scene, nom, pos, ind, nor, uv, col);
}
const sUnion = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const capsule = (x, y, z, a, b, r0, r1) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], p = [x - a[0], y - a[1], z - a[2]], t = clamp((p[0] * u[0] + p[1] * u[1] + p[2] * u[2]) / (u[0] * u[0] + u[1] * u[1] + u[2] * u[2]), 0, 1); return Math.hypot(p[0] - u[0] * t, p[1] - u[1] * t, p[2] - u[2] * t) - (r0 + (r1 - r0) * t); };
const oeuf = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], l = Math.hypot(a, b, d); return (l - 1) * Math.min(r[0], r[1], r[2]); };
/* Plaque à coins ronds : profil [retrait, hauteur] par sections, dessus plat. */
function plaque(scene, nom, w, d, rc, sections, o = {}) {
  const pos = [], nor = [], uv = [], ind = [], C = [], n = 8, U = o.uv || ((x, y, z, nx, ny) => Math.abs(ny) > 0.7 ? [x / 0.6, z / 0.6] : [(x + z) / 0.6, y / 0.6]);
  for (let q = 0; q < 4; q++) for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1; C.push([sx * (w / 2 - rc), sz * (d / 2 - rc), Math.cos(a), Math.sin(a)]); }
  const R = C.length, pt = (c, e, y) => [c[0] + c[2] * (rc - e), y, c[1] + c[3] * (rc - e)];
  for (const s of sections) { const o0 = pos.length / 3; s.forEach((q, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)]; let nx = b[1] - a[1], ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; for (const c of [...C, C[0]]) { const p = pt(c, q[0], q[1]); pos.push(...p); nor.push(c[2] * nx, ny, c[3] * nx); uv.push(...U(p[0], p[1], p[2], nx, ny)); } }); for (let i = 0; i + 1 < s.length; i++) for (let j = 0; j < R; j++) { const a = o0 + i * (R + 1) + j, b = a + R + 1; ind.push(a, b, a + 1, a + 1, b, b + 1); } }
  const cap = (q, ny) => { const o0 = pos.length / 3; pos.push(0, q[1], 0); nor.push(0, ny, 0); uv.push(...U(0, q[1], 0, 0, ny)); for (const c of [...C, C[0]]) { const p = pt(c, q[0], q[1]); pos.push(...p); nor.push(0, ny, 0); uv.push(...U(p[0], p[1], p[2], 0, ny)); } for (let j = 0; j < R; j++) ind.push(o0, o0 + 1 + j, o0 + 2 + j); };
  const L = sections[sections.length - 1]; if (!o.sansDessus) cap(L[L.length - 1], 1); if (o.dessous) cap(sections[0][0], -1); return maille(scene, nom, pos, ind, nor, uv);
}
// tige à section ovale le long d'une courbe : [x, y, z, rayon, aplati]
function tige(scene, nom, P, tour = 12) {
  const L = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let t = 0; t < 6; t++) { const x = t / 6; L.push(b.map((_, q) => 0.5 * (2 * b[q] + (d[q] - a[q]) * x + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * x * x + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * x * x * x))); } } L.push(P[P.length - 1]);
  const pos = [], nor = [], ind = [], B = BABYLON.Vector3; L.forEach((q, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], T = new B(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), S = B.Cross(T, Math.abs(T.x) > 0.9 ? B.Up() : B.Right()).normalize(), U = B.Cross(S, T); for (let j = 0; j <= tour; j++) { const t = j / tour * 6.283185, c = Math.cos(t), s = Math.sin(t) * (q[4] || 1), n = S.scale(c).add(U.scale(s)); pos.push(q[0] + n.x * q[3], q[1] + n.y * q[3], q[2] + n.z * q[3]); const m = n.normalize(); nor.push(m.x, m.y, m.z); } });
  for (let i = 0; i + 1 < L.length; i++) for (let j = 0; j < tour; j++) { const a = i * (tour + 1) + j, b = a + tour + 1; ind.push(a, b, a + 1, a + 1, b, b + 1); } return maille(scene, nom, pos, ind, nor);
}

/* ---------- les six pièces ---------- */
const FEUTRE = '#1c5a36';
const socle = r => [[[0, 0, FEUTRE], [r * 0.95, 0, FEUTRE]], [[r * 0.95, 0], [r, 0.9], [r, 4.4], [r * 0.968, 5.5]], [[r * 0.925, 5.7], [r * 0.945, 7.3], [r * 0.895, 9.5], [r * 0.79, 11.2]], [[r * 0.755, 11.3], [r * 0.725, 12.4]]];
function cavalier2D() { // profil de la tête et de l'encolure (avant, hauteur), en mm
  const P = [[10.6, 12], [11.4, 16.5], [11.0, 22], [9.0, 26.8], [6.9, 30.2], [6.3, 32.6], [7.4, 34.0], [9.8, 32.8], [12.6, 30.2], [15.6, 28.8], [18.2, 29.8], [19.4, 33.4], [18.3, 37.8], [16.0, 42.2], [13.7, 47.0], [12.4, 51.0], [11.2, 54.6], [9.2, 57.2], [6.4, 58.2], [3.6, 58.2], [0.4, 57.4], [-4.2, 54.8], [-8.8, 50.0], [-12.0, 43.5], [-13.6, 36], [-14.0, 28], [-13.6, 20], [-13.0, 12]];
  const L = []; const n = P.length; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n], e = P[(i + 2) % n]; if (i === n - 1) { L.push(b); continue; } const A = i === 0 ? b : a, E = i === n - 2 ? d : e; for (let t = 0; t < 4; t++) { const x = t / 4; L.push([0, 1].map(q => 0.5 * (2 * b[q] + (d[q] - A[q]) * x + (2 * A[q] - 5 * b[q] + 4 * d[q] - E[q]) * x * x + (3 * b[q] - A[q] - 3 * d[q] + E[q]) * x * x * x))); } } L[0] = P[0];
  const ox = -17, oy = 9, pas = 0.4, W = 95, H = 140, D = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = ox + i * pas, y = oy + j * pas; let m = 1e9, dedans = false; for (let a = 0, b = L.length - 1; a < L.length; b = a++) { const [x0, y0] = L[a], [x1, y1] = L[b], dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1), q = (x - x0 - dx * t) ** 2 + (y - y0 - dy * t) ** 2; if (q < m) m = q; if ((y0 > y) !== (y1 > y) && x < dx * (y - y0) / dy + x0) dedans = !dedans; } D[j * W + i] = Math.sqrt(m) * (dedans ? -1 : 1); }
  return (x, y) => { const u = clamp((x - ox) / pas, 0, W - 1.001), v = clamp((y - oy) / pas, 0, H - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * W + i; return (D[o] * (1 - a) + D[o + 1] * a) * (1 - b) + (D[o + W] * (1 - a) + D[o + W + 1] * a) * b; };
}
function champCavalier() {
  const d2 = cavalier2D(), seg = (x, y, a, b) => { const ux = b[0] - a[0], uy = b[1] - a[1], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy), 0, 1); return Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t); };
  return (X, Y, Z) => { // avant = -z, côté = x, en mètres
    const u = -Z * 1000, y = Y * 1000, w = Math.abs(X * 1000), d = d2(u, y);
    let h = y < 30 ? 11.6 - (y - 12) * 0.19 : 8.2 - (y - 30) * 0.075; h -= lisse(9, 18, u) * (y > 28 ? 2.6 : 0) + lisse(50, 58, y) * 0.8; const r = h * 0.82;
    const arr = lisse(3.5, -3.5, u + (y - 40) * 0.10 - (y > 50 ? (y - 50) * 0.75 : 0)), cri = arr * lisse(12, 17, y); let rel = 0; // crinière : mèches en relief
    if (cri > 0) rel = cri * (0.75 + 0.62 * Math.sin(y * 1.02 + u * 0.62 + Math.sin(u * 0.5) * 0.7));
    const a = d + r, b = w - h + r - rel; let f = Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r;
    f = sUnion(f, oeuf(u, y, w, [9.2, 41.2, 4.4], [5.4, 6.4, 3.9]), 2.4);                       // ganache
    f = sUnion(f, oeuf(u, y, w, [15.6, 34.6, 2.6], [3.2, 3.4, 3.4]), 2);                          // naseaux
    f = Math.max(f, -(Math.hypot((u - 10.4) * 0.8, y - 48.0 + (u - 10.4) * 0.35, (w - 6.7) * 0.9) - 1.9));                       // orbite
    f = sUnion(f, Math.hypot((u - 10.3) * 0.85, y - 47.9 + (u - 10.3) * 0.3, w - 4.75) - 1.55, 0.25);                          // œil
    f = sUnion(f, capsule(u, y, w, [7.6, 49.6, 5.6], [12.4, 50.6, 4.6], 0.7, 0.5), 1.8);                                  // arcade
    f = Math.max(f, -(Math.hypot((u - 17.2) * 0.85, y - 35.6, (w - 5.3) * 0.8) - 1.0));                                   // narine
    f = Math.max(f, -Math.max(seg(u, y, [20, 32.4], [13.6, 34.0]) - 0.55, h - 1.7 - w - (u > 17 ? 3 : 0)));               // bouche
    f = sUnion(f, capsule(u, y, w, [6.6, 55.8, 3.4], [8.6, 62.0, 4.3], 2.5, 0.55), 1.2); f = Math.max(f, -(capsule(u, y, w, [9.2, 57.2, 3.9], [10.2, 61.6, 4.6], 1.2, 0.4))); // oreilles
    return Math.max(f, 12 - y) * 0.001;
  };
}
function fabriquerPieces(scene) {
  const T = (n, s, o) => tourner(scene, n, s, o), M = (l, n) => { const m = BABYLON.Mesh.MergeMeshes(l, true, true); m.name = n; m.isPickable = false; return m; }, out = [];
  const boule = (r, y, n = 9) => { const l = []; for (let i = 0; i <= n; i++) { const a = -1.25 + i / n * 2.8208; l.push([Math.max(0, Math.cos(a) * r), y + Math.sin(a) * r]); } return l; };
  out[1] = T('pion', [...socle(14.5), [[9.9, 12.4], [7.6, 15.5], [5.7, 21], [5.0, 26.5], [5.3, 29.6]], [[8.6, 30.0], [9.2, 31.0], [8.5, 32.0]], [[6.0, 32.2], [5.6, 33.1]], boule(7.6, 39.3, 12)]);
  out[2] = M([T('sc', [...socle(17.2), [[12.6, 12.4], [12.9, 13.4], [12.2, 14.4], [0, 14.6]]]), sculpter(scene, 'tete', champCavalier(), [-0.0135, 0.0115, -0.0205], [0.0135, 0.0635, 0.0155], 0.00086, { creux: 0.0022 })], 'cavalier');
  { const tete = (X, Y, Z) => { const x = X * 1000, y = Y * 1000 - 48, z = Z * 1000, r = Math.hypot(x, z), h = y < 5.5 ? 1 : 1; let f = Math.hypot(r, (y - 5.2) * (y > 5.2 ? 0.70 : 0.92)) - 8.3 * h; f *= 0.86; const s = (y - 9.6) * 0.72 - (x - 1.2) * 0.70; f = Math.max(f, -Math.max(Math.abs(s) - 0.95, -(x + 1.6))); return Math.max(f, -y - 0.6) * 0.001; };
    out[3] = M([T('fb', [...socle(17.2), [[11.9, 12.4], [8.7, 17.5], [6.4, 26], [5.4, 35], [5.9, 41.6]], [[9.6, 42.0], [10.3, 43.0], [9.6, 44.0]], [[7.9, 44.2], [8.3, 45.1], [7.4, 46.0]], [[6.2, 46.1], [5.6, 47.0], [5.8, 49]], boule(2.55, 68.4, 8)]), sculpter(scene, 'mitre', tete, [-0.0098, 0.0465, -0.0098], [0.0098, 0.0680, 0.0098], 0.00074, { creux: 0.0018 })], 'fou'); }
  { const pos = [], nor = [], ind = [], q = (a, b, c, d, n) => { const o = pos.length / 3; for (const p of [a, b, c, d]) pos.push(...p); for (let k = 0; k < 4; k++) nor.push(...(Array.isArray(n[0]) ? n[k] : n)); ind.push(o, o + 1, o + 2, o, o + 2, o + 3); }, R1 = 0.0121, R0 = 0.0083, y0 = 0.0485, y1 = 0.054, P = (r, y, a) => [Math.cos(a) * r, y, Math.sin(a) * r], N = 5; // créneaux
    for (let c = 0; c < 6; c++) { const a0 = c / 6 * 6.28318 + 0.16, a1 = a0 + 0.727; for (let i = 0; i < N; i++) { const a = a0 + (a1 - a0) * i / N, b = a0 + (a1 - a0) * (i + 1) / N, na = [Math.cos(a), 0, Math.sin(a)], nb = [Math.cos(b), 0, Math.sin(b)]; q(P(R1, y0, a), P(R1, y0, b), P(R1, y1, b), P(R1, y1, a), [na, nb, nb, na]); q(P(R0, y0, a), P(R0, y0, b), P(R0, y1, b), P(R0, y1, a), [na.map(v => -v), nb.map(v => -v), nb.map(v => -v), na.map(v => -v)]); q(P(R0, y1, a), P(R0, y1, b), P(R1, y1, b), P(R1, y1, a), [0, 1, 0]); } for (const [a, s] of [[a0, 1], [a1, -1]]) q(P(R0, y0, a), P(R1, y0, a), P(R1, y1, a), P(R0, y1, a), [Math.sin(a) * s, 0, -Math.cos(a) * s]); }
    const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i + 1] * 5.5, (pos[i] + pos[i + 2]) * 9); const cr = maille(scene, 'creneaux', pos, ind, nor, uv, new Array(pos.length / 3 * 4).fill(1));
    out[4] = M([T('tr', [...socle(17.8), [[13.4, 12.4], [10.8, 17], [9.0, 25], [8.5, 33], [9.0, 37.6]], [[11.2, 37.9], [11.9, 38.9], [11.2, 39.9]], [[9.8, 40.1], [10.4, 42], [12.1, 44.4]], [[12.1, 44.4], [12.1, 48.6]], [[12.1, 48.6], [8.3, 48.6]], [[8.3, 48.6], [8.1, 46.0]], [[8.1, 46.0], [0, 46.0]]]), cr], 'tour'); }
  out[5] = T('dame', [...socle(19.2), [[13.4, 12.4], [10.2, 17.5], [7.6, 26], [6.4, 36], [6.2, 44], [6.8, 49.6]], [[10.4, 50.1], [11.2, 51.2], [10.4, 52.3]], [[8.6, 52.5], [9.1, 53.5], [8.3, 54.5]], [[7.0, 54.6], [7.4, 60], [9.0, 66], [11.7, 71.9]], [[11.7, 71.9], [11.3, 72.7], [10.2, 72.5]], [[9.7, 71.2], [8.6, 71.8], [5.8, 74.3], [2.6, 75.6]], boule(2.9, 78.3, 9)], { tour: 54, pas: 2, plie: (r, y, t) => { const k = lisse(0.0655, 0.0719, y) * lisse(0.0092, 0.0112, r), c = Math.pow(Math.abs(Math.sin(t * 4.5)), 0.7); return [r + k * (c - 0.5) * 0.0007, y - k * (1 - c) * 0.0024]; } });
  { const croix = (X, Y, Z) => { const x = Math.abs(X * 1000), y = Y * 1000 - 90.2, z = Math.abs(Z * 1000), e = q => Math.max(0, q) ** 1.6; const v = Math.max(x - 1.15 - e(Math.abs(y) - 1.2) * 0.20, Math.abs(y) - 4.8), h = Math.max(Math.abs(y) - 1.15 - e(x - 1.2) * 0.20, x - 4.3); return Math.max(Math.min(v, h), z - 1.35) * 0.001; };
    out[6] = M([T('ro', [...socle(20), [[14.2, 12.4], [11.0, 17.5], [8.4, 26], [7.0, 37], [6.7, 47], [7.4, 55.4]], [[11.0, 55.9], [11.9, 57.1], [11.0, 58.3]], [[9.1, 58.5], [9.7, 59.6], [8.8, 60.7]], [[7.6, 60.9], [8.3, 67], [10.2, 74.5], [11.6, 79.2]], [[11.6, 79.2], [11.3, 80.4], [9.6, 82.0], [6.0, 83.8], [2.8, 84.6]], [[2.8, 84.6], [2.3, 85.4], [2.0, 86.2]]]), sculpter(scene, 'croix', croix, [-0.0055, 0.0845, -0.0025], [0.0055, 0.0958, 0.0025], 0.00055, { creux: 0.001 })], 'roi'); }
  return out;
}

/* ---------- le décor complet ---------- */
function buildTable(scene) {
  const B = BABYLON, MB = B.MeshBuilder, C3 = B.Color3, root = new B.TransformNode('gueridon', scene), top = new B.TransformNode('plateau', scene); top.parent = root; top.position.y = H_TABLE;
  const pbr = (n, col, metal, rough, tex) => { const m = new B.PBRMaterial(n, scene); m.albedoColor = C3.FromHexString(col).toLinearSpace(); m.metallic = metal; m.roughness = rough; if (tex) m.albedoTexture = tex; m.maxSimultaneousLights = 2; return m; };
  const poser = (m, mat, par, x = 0, y = 0, z = 0) => { m.material = mat; m.parent = par; m.position.set(x, y, z); m.isPickable = false; return m; };
  // bois
  const acajou = veines(512, 512, [66, 26, 14], [138, 66, 36], { onde: 1.4, cernes: 11, force: 1, pores: 1 }), erable = veines(512, 512, [196, 152, 98], [232, 196, 142], { onde: 1.1, cernes: 9, force: 0.7, pores: 0.4 }), noyer = veines(512, 512, [66, 36, 20], [126, 76, 44], { onde: 1.6, cernes: 10, force: 0.9, pores: 1 }), fin = veines(512, 512, [176, 170, 160], [255, 253, 248], { onde: 0.9, cernes: 7, force: 0.7, pores: 0.5 });
  const mAcajou = pbr('acajou', '#ffffff', 0, 0.26, texBois(scene, 'acajou', acajou)), tPieces = texBois(scene, 'fin', fin);
  const mBuis = pbr('buis', '#edb968', 0, 0.30, tPieces), mEbene = pbr('ebene', '#35201a', 0, 0.24, tPieces);
  const mLaiton = pbr('laiton', '#d9a441', 1, 0.22), mChrome = pbr('chrome', '#f2f3f5', 1, 0.09), mFonte = pbr('fonte', '#191b1c', 0.35, 0.46), mNoir = pbr('noir', '#141416', 0, 0.4), mPorc = pbr('porcelaine', '#f4f1ea', 0, 0.12), mCafe = pbr('cafe', '#ffffff', 0, 0.16);
  for (const m of [mBuis, mEbene, mLaiton, mChrome, mPorc]) m.enableSpecularAntiAliasing = true;

  // guéridon
  const meuble = new B.TransformNode('meuble', scene); meuble.parent = top;
  const uvM = (x, y, z, nx, ny) => Math.abs(ny) > 0.7 ? [x / MARBRE.w + 0.5, 0.5 - z / MARBRE.d] : [(x + z) / MARBRE.w + 0.5, y / MARBRE.d];
  const marbre = poser(plaque(scene, 'marbre', MARBRE.w, MARBRE.d, MARBRE.r, [[[0.006, -0.022], [0, -0.016], [0, -0.007], [0.0022, -0.0016], [0.006, 0]]], { uv: uvM, dessous: true }), pbr('marbre', '#ffffff', 0, 0.17, texMarbre(scene)), meuble); marbre.receiveShadows = true;
  poser(plaque(scene, 'jonc', MARBRE.w - 0.004, MARBRE.d - 0.004, MARBRE.r, [[[0.004, -0.042], [0, -0.040], [0, -0.025], [0.004, -0.022]]], { sansDessus: true }), mLaiton, meuble);
  { const F = []; F.push(plaque(scene, 'chassis', 0.86, 0.10, 0.03, [[[0, -0.060], [0, -0.040]]], { dessous: true }));
    for (const s of [-1, 1]) {
      const c = tourner(scene, 'colonne', [[[0, 150], [30, 150]], [[30, 150], [36, 156], [36, 166], [28, 176]], [[22, 180], [30, 205], [34, 232], [24, 268], [17, 300]], [[25, 302], [27, 308], [25, 314]], [[16, 316], [15, 380], [18, 470], [20, 520]], [[29, 522], [32, 530], [29, 538]], [[21, 540], [23, 575], [40, 620], [64, 660]], [[64, 660], [66, 672], [60, 682]]], { tour: 24, patine: 0 }); c.position.set(s * 0.33, -H_TABLE, 0); F.push(c);
      for (const q of [-1, 1]) F.push(tigeAt(s * 0.33, q)); // pieds galbés
      const v = tourner(scene, 'patin', [[[0, 0], [20, 0]], [[20, 0], [22, 5], [18, 13]], [[18, 13], [0, 14]]], { tour: 18, patine: 0 }); for (const q of [-1, 1]) { const p = v.clone('p'); p.position.set(s * 0.33, -H_TABLE, q * 0.262); F.push(p); } v.dispose();
    }
    const t = tige(scene, 'entretoise', [[-0.33, -0.545, 0, 0.010], [-0.17, -0.525, 0, 0.011], [0, -0.555, 0, 0.013], [0.17, -0.525, 0, 0.011], [0.33, -0.545, 0, 0.010]]); F.push(t); const b = tourner(scene, 'noeud', [[[0, 0], [14, 4], [24, 18], [26, 28], [18, 42], [0, 52]]], { tour: 20, patine: 0 }); b.position.set(0, -0.581, 0); F.push(b);
    for (const m of F) { m.material = null; const n = m.getTotalVertices(); m.setVerticesData('color', new Array(n * 4).fill(1)); }
    const m = B.Mesh.MergeMeshes(F, true, true); poser(m, mFonte, meuble); m.name = 'fonte'; }
  function tigeAt(x, q) { return tige(scene, 'pied', [[x, -H_TABLE + 0.185, q * 0.012, 0.021, 0.8], [x, -H_TABLE + 0.196, q * 0.075, 0.020, 0.75], [x, -H_TABLE + 0.150, q * 0.150, 0.018, 0.75], [x, -H_TABLE + 0.060, q * 0.205, 0.016, 0.8], [x, -H_TABLE + 0.022, q * 0.262, 0.015, 0.8]], 12); }

  // échiquier
  const cote = 0.501, ech = new B.TransformNode('echiquier', scene); ech.parent = top;
  poser(plaque(scene, 'cadre', cote, cote, 0.008, [[[0.0045, 0], [0.0045, 0.0035]], [[0, 0.0035], [0, 0.0095], [0.0018, 0.0125]], [[0.0036, 0.0132], [0.0032, 0.0165], [0.0010, 0.0190], [0.0010, EPA - 0.0022], [0.0030, EPA]]], { sansDessus: true }), mAcajou, ech);
  const tPlat = [false, true].map(r => texFrom(scene, 'plateau' + r, 2048, 2048, (g, w) => dessinePlateau(g, w, r, erable, noyer, acajou))), mPlat = pbr('marqueterie', '#ffffff', 0, 0.27, tPlat[0]);
  const dessus = poser(plaque(scene, 'dessus', cote, cote, 0.008, [[[0.0030, EPA - 0.0001], [0.0030, EPA]]], { uv: (x, y, z) => [x / cote + 0.5, 0.5 - z / cote] }), mPlat, ech); dessus.receiveShadows = true;

  // marques sur les cases
  const lum = (n, hex, a, tex) => { const m = new B.StandardMaterial(n, scene); m.disableLighting = true; m.emissiveColor = C3.FromHexString(hex); m.alpha = a; m.zOffset = -3; m.imageProcessingConfiguration = new B.ImageProcessingConfiguration(); if (tex) { m.opacityTexture = tex; tex.hasAlpha = true; } return m; };
  const rond = (n, f) => texFrom(scene, n, 128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = g.strokeStyle = '#fff'; f(g, w); });
  const tPoint = rond('t1', g => { g.beginPath(); g.arc(64, 64, 19, 0, 7); g.fill(); }), tAnneau = rond('t2', g => { g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke(); }), tCase = rond('t3', (g, w) => { const q = g.createRadialGradient(64, 64, 20, 64, 64, 92); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = q; g.fillRect(2, 2, w - 4, w - 4); });
  const fam = (n, mat, taille, nb, y) => { const m = MB.CreateGround(n, { width: taille, height: taille }, scene); m.material = mat; m.isVisible = false; m.isPickable = false; return Array.from({ length: nb }, (_, i) => { const p = m.createInstance(n + i); p.parent = top; p.position.y = y; p.setEnabled(false); p.isPickable = false; return p; }); };
  const marques = { point: fam('point', lum('m1', '#f2c75c', 0.85, tPoint), CASE, 32, EPA + 0.0007), prise: fam('prise', lum('m2', '#ff8579', 0.9, tAnneau), CASE * 0.98, 16, EPA + 0.0007), dernier: fam('dernier', lum('m3', '#f2c75c', 0.34, tCase), CASE, 2, EPA + 0.0004), choix: fam('choix', lum('m4', '#f2c75c', 0.62, tCase), CASE, 2, EPA + 0.0005), echec: fam('echec', lum('m5', '#e2342b', 0.62, tCase), CASE, 1, EPA + 0.0005), conseil: fam('conseil', lum('m6', '#7fd6a2', 0.6, tCase), CASE, 2, EPA + 0.0006), doit: fam('doit', lum('m7', '#ffa63d', 0.95, tCase), CASE, 20, EPA + 0.0003) };

  // pièces
  const modeles = fabriquerPieces(scene), jeux = { staunton: [[], []] }, casters = []; let sources = jeux.staunton;
  const source = (m, mat) => { m.material = mat; m.isVisible = false; m.receiveShadows = true; m.isPickable = false; return m; };
  for (let t = 1; t < 7; t++) for (const c of [0, 1]) sources[c][t] = source(c ? modeles[t].clone(modeles[t].name + 'N') : modeles[t], c ? mEbene : mBuis);
  // le jeu sculpté n'est fabriqué qu'à la première demande, une pièce à la fois pour ne pas figer l'image
  const enCours = {}; const preparer = nom => {
    if (jeux[nom]) return Promise.resolve(); if (enCours[nom]) return enCours[nom]; const L = [[], []], mats = [pbr('plaine', '#ffffff', 0, 0.46), pbr('montagne', '#ffffff', 0, 0.46)]; for (const m of mats) m.enableSpecularAntiAliasing = true;
    return enCours[nom] = (async () => { for (let t = 1; t < 7; t++) for (const c of [0, 1]) { const m = L[c][t] = source((c ? fabriquerMontagne : fabriquerPlaine)(scene, t), mats[c]); if (m.extra) source(m.extra, mats[c]); await new Promise(ok => setTimeout(ok, 12)); } jeux[nom] = L; })();
  };
  let medaillons = null; const medaillon = (type, noir) => { medaillons = medaillons || fabriquerMedaillons(scene); const r = medaillons[noir][type].createInstance('med'); r.parent = top; r.isPickable = false; r.rotation.x = -1.02; return r; };
  const choisir = nom => { if (!jeux[nom] || sources === jeux[nom]) return false; sources = jeux[nom]; return true; }, jeu = () => Object.keys(jeux).find(k => jeux[k] === sources);
  const radial = (name, r0, a) => texFrom(scene, name, 128, 128, (g, w) => { g.clearRect(0, 0, w, w); const q = g.createRadialGradient(64, 64, r0, 64, 64, 63); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  const soft = (name, tex) => { const m = new B.StandardMaterial(name, scene); m.diffuseTexture = tex; tex.hasAlpha = true; m.useAlphaFromDiffuseTexture = true; m.disableLighting = true; m.emissiveColor = C3.Black(); m.diffuseColor = C3.Black(); m.specularColor = C3.Black(); m.zOffset = -2; m.imageProcessingConfiguration = new B.ImageProcessingConfiguration(); return m; };
  const ombre0 = MB.CreateGround('contact', { width: 1, height: 1 }, scene); ombre0.material = soft('contact', radial('r1', 34, 0.62)); ombre0.isVisible = false; ombre0.isPickable = false;
  const nouvelle = (type, noir) => { // une pièce physique : l'instance et son ombre de contact
    const m = sources[noir][type].createInstance('p' + type); m.parent = top; m.isPickable = false; m.rotation.y = (noir ? 0 : Math.PI) + (type === 2 ? (Math.random() - 0.5) * 0.3 : Math.random() * 6.28); const o = ombre0.createInstance('o'); o.parent = top; o.isPickable = false; o.scaling.setAll(PIED[type] * 2.75); let b = null; if (sources[noir][type].extra) { b = sources[noir][type].extra.createInstance('anime'); b.parent = m; b.isPickable = false; } sg.addShadowCaster(m); return { m, o, b, type, noir, ry: m.rotation.y };
  };
  const jeter = p => { sg.removeShadowCaster(p.m); p.m.dispose(); p.o.dispose(); };

  // pendule : deux cadrans, une aiguille qui rejoint midi quand le temps est écoulé
  const pend = new B.TransformNode('pendule', scene); pend.parent = top; pend.position.set(0.402, 0, -0.095); pend.rotation.y = -0.42;
  { const c = plaque(scene, 'caisse', 0.186, 0.098, 0.018, [[[0.006, -0.029], [0.0015, -0.027], [0, -0.022], [0, 0.021], [0.0015, 0.026], [0.006, 0.028]]], { dessous: true }); c.rotation.x = Math.PI / 2; poser(c, mAcajou, pend, 0, 0.055, 0); casters.push(c); for (const s of [-1, 1]) { const f = poser(MB.CreateCylinder('patte', { height: 0.007, diameter: 0.014, tessellation: 18 }, scene), mLaiton, pend, s * 0.066, 0.0035, 0); f.isPickable = false; } }
  const tCad = texFrom(scene, 'cadran', 512, 512, (g, w) => dessineCadran(g, w)), mCad = pbr('cadran', '#ffffff', 0, 0.35, tCad), aig = [];
  function dessineCadran(g, w) { const c = w / 2; g.fillStyle = '#f6efdd'; g.fillRect(0, 0, w, w); g.strokeStyle = g.fillStyle = '#17130f'; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.28318, L = i % 5 ? 12 : 24; g.lineWidth = i % 5 ? 2.5 : 6; g.beginPath(); g.moveTo(c + Math.sin(a) * 236, c - Math.cos(a) * 236); g.lineTo(c + Math.sin(a) * (236 - L), c - Math.cos(a) * (236 - L)); g.stroke(); } g.font = '400 58px "Abril Fatface", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 6 * Math.PI; g.fillText(i, c + Math.sin(a) * 178, c - Math.cos(a) * 178 + 3); } g.fillStyle = '#a3242c'; g.font = '500 27px Jost, Georgia, serif'; g.fillText('Ludaro Lab', c, c + 82); }
  for (const s of [-1, 1]) {
    const d = MB.CreateDisc('cadran', { radius: 0.0335, tessellation: 40, sideOrientation: B.Mesh.DOUBLESIDE }, scene), x = s * 0.044; poser(d, mCad, pend, x, 0.057, 0.0302);
    { const u = d.getVerticesData('uv'), p = d.getVerticesData('position'); for (let i = 0; i < p.length / 3; i++) { u[i * 2] = p[i * 3] / 0.067 + 0.5; u[i * 2 + 1] = p[i * 3 + 1] / 0.067 + 0.5; } d.setVerticesData('uv', u); }
    const l = tourner(scene, 'lunette', [[[33, 0], [36.5, 0.4], [37.2, 2], [35.5, 4], [33.2, 3.4], [33, 1]]], { tour: 40, patine: 0 }); l.rotation.x = Math.PI / 2; poser(l, mLaiton, pend, x, 0.057, 0.0285);
    const main = (L, w, mat, z) => { const n = new B.TransformNode('aiguille', scene); n.parent = pend; n.position.set(x, 0.057, z); const m = MB.CreateBox('a', { width: w, height: L, depth: 0.0006 }, scene); poser(m, mat, n, 0, L / 2 - 0.004, 0); return n; };
    const h = main(0.0205, 0.0026, mNoir, 0.0312), mn = main(0.0305, 0.0017, mNoir, 0.0320), dr = main(0.0110, 0.0022, lum('drapeau', '#c8202a', 1), 0.0326); dr.position.y = 0.057 + 0.021; dr.getChildMeshes()[0].position.y = 0.0045;
    const cap = MB.CreateCylinder('axe', { height: 0.003, diameter: 0.005, tessellation: 14 }, scene); cap.rotation.x = Math.PI / 2; poser(cap, mLaiton, pend, x, 0.057, 0.0325);
    const b = tourner(scene, 'poussoir', [[[2.6, -8], [2.6, 5]], [[2.6, 5], [6.6, 5.5], [7.4, 7.5], [6.4, 9.6], [0, 10.6]]], { tour: 24, patine: 0 }); poser(b, mLaiton, pend, x, 0.106, 0); casters.push(b); aig.push({ h, mn, dr, b });
  }
  // temps restant en secondes, camp de gauche puis de droite ; `actif` = côté dont le temps court
  const pendule = (t, actif) => aig.forEach((a, i) => { const m = Math.max(0, t[i]) / 60; a.mn.rotation.z = m / 60 * 6.28318; a.h.rotation.z = Math.PI + m / 720 * 6.28318; const leve = m <= 0 ? -1.35 : m < 3 ? -(3 - m) * 0.0 + 1.57 : 1.2; a.dr.rotation.z = m <= 0 ? Math.PI : leve; const y = 0.106 + (actif === i ? 0 : -0.0045) * (actif < 0 ? 0.5 : 1); a.b.position.y += (y - a.b.position.y) * 0.35; });

  // café et sonnette
  const cafe = new B.TransformNode('cafe', scene); cafe.parent = top; cafe.position.set(-0.415, 0, 0.175); const objets = [];
  { const V = '#1b5a38', L = [tourner(scene, 'soucoupe', [[[0, 1], [22, 1], [24, 0], [28, 2], [44, 7], [57, 11.5]], [[57, 11.5], [57.6, 12.4], [56.6, 13]], [[56.6, 13, V], [53.5, 12, V]], [[53.5, 12], [42, 8.5], [28, 4.6], [0, 4.2]]], { tour: 44, patine: 0 }), tourner(scene, 'tasse', [[[17, 4.4], [18, 4], [19, 6]], [[19, 6], [25, 13], [29, 26], [31, 40], [31.8, 47.5]], [[31.8, 47.5, V], [32.4, 53, V]], [[32.4, 53], [32, 54.4], [30.9, 53.8]], [[30.9, 53.8], [30, 42], [28.4, 34]]], { tour: 44, patine: 0 })];
    const an = tige(scene, 'anse', [[0.0285, 0.046, 0, 0.0034], [0.041, 0.0485, 0, 0.0036], [0.0475, 0.039, 0, 0.0036], [0.0415, 0.028, 0, 0.0036], [0.0275, 0.0225, 0, 0.0034]], 10); an.setVerticesData('color', new Array(an.getTotalVertices() * 4).fill(1)); L.push(an); const m = B.Mesh.MergeMeshes(L, true, true); poser(m, mPorc, cafe); m.name = 'tasse'; m.receiveShadows = true; m.rotation.y = 0.7; casters.push(m); objets.push(m);
    const c = tourner(scene, 'creme', [[[0, 45.4, '#7a4316'], [18, 45.4, '#8a4e1c']], [[18, 45.4, '#a5672a'], [27, 45.5, '#b87a38']], [[27, 45.5, '#5a2c0e'], [30.4, 46, '#3a1a08']]], { tour: 36, patine: 0 }); poser(c, mCafe, cafe);
    const cu = tige(scene, 'cuillere', [[-0.047, 0.0135, 0.004, 0.0016, 1.6], [-0.030, 0.0118, 0.022, 0.0014], [-0.004, 0.0128, 0.040, 0.0014], [0.018, 0.0135, 0.046, 0.0020, 2.2], [0.030, 0.0138, 0.046, 0.0056, 0.5], [0.040, 0.0140, 0.043, 0.0016]], 10); poser(cu, mChrome, cafe); }
  const sonnette = new B.TransformNode('sonnette', scene); sonnette.parent = top; sonnette.position.set(-0.415, 0, -0.03);
  { const s = tourner(scene, 'base', [[[0, 0], [37, 0]], [[37, 0], [38, 2], [37, 6], [33, 9]], [[33, 9], [0, 11]]], { tour: 36, patine: 0 }); poser(s, mNoir, sonnette); casters.push(s); const d = tourner(scene, 'timbre', [[[31, 11], [32, 11.6], [31.4, 16], [27, 26], [17, 33.6], [6, 36], [0, 36.4]]], { tour: 40, patine: 0, pas: 6 }); poser(d, mLaiton, sonnette); d.material.backFaceCulling = true; casters.push(d); }
  const bouton = poser(tourner(scene, 'bouton', [[[2.2, 0], [2.2, 6]], [[2.2, 6], [5.6, 6.6], [6, 8.4], [4.8, 10], [0, 10.6]]], { tour: 20, patine: 0 }), mLaiton, sonnette, 0, 0.0362, 0);

  // ombres au sol et sous l'échiquier (quand le jeu est posé sur une vraie table)
  const solT = texFrom(scene, 'r2', 512, 384, (g, w, h) => { g.clearRect(0, 0, w, h); const e = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(0.45, `rgba(0,0,0,${a * 0.6})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }; e(w / 2, h / 2, w * 0.5, h * 0.5, 0.45); for (const s of [-1, 1]) { e(w / 2 + s * 0.33 / 2 * w, h / 2, 40, 100, 0.35); for (const q of [-1, 1]) e(w / 2 + s * 0.33 / 2 * w, h / 2 + q * 0.262 / 1.5 * h, 13, 13, 0.8); } });
  const sol = poser(MB.CreateGround('ombreSol', { width: 2, height: 1.5 }, scene), soft('ombreSol', solT), meuble, 0, -H_TABLE + 0.004, 0);
  const tapisT = texFrom(scene, 'r3', 256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 26; g.shadowOffsetX = 1000; g.fillStyle = '#000'; g.fillRect(-1000 + 34, 34, w - 68, w - 68); }); const tapis = poser(MB.CreateGround('ombreJeu', { width: 0.66, height: 0.66 }, scene), soft('ombreJeu', tapisT), top, 0, 0.0012, 0);
  const petites = [[pend, 0.21, 0.12], [cafe, 0.13, 0.13], [sonnette, 0.092, 0.092]].map(([n, w, d]) => { const m = poser(MB.CreateGround('ombre', { width: w * 1.25, height: d * 1.25 }, scene), soft('ombre', radial('r4', 20, 0.6)), n, 0, 0.0014, 0); return m; });
  // carrelage de bistrot, uniquement hors AR
  const carT = texFrom(scene, 'carrelage', 1024, 1024, (g, w) => { // carreaux de ciment
    const n = 20, c = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.save(); g.translate(i * c + c / 2, j * c + c / 2); const k = Math.random() * 10 - 5, r = (a, b, d) => `rgb(${a + k},${b + k},${d + k})`; g.fillStyle = r(196, 178, 146); g.fillRect(-c / 2, -c / 2, c, c);
      for (let q = 0; q < 4; q++) { g.rotate(Math.PI / 2); g.fillStyle = r(44, 88, 72); g.beginPath(); g.moveTo(-c / 2, -c / 2); g.lineTo(-c / 2 + c * 0.40, -c / 2); g.arc(-c / 2, -c / 2, c * 0.40, 0, Math.PI / 2); g.closePath(); g.fill(); g.fillStyle = r(214, 198, 166); g.beginPath(); g.moveTo(-c / 2, -c / 2); g.arc(-c / 2, -c / 2, c * 0.27, 0, Math.PI / 2); g.closePath(); g.fill(); g.fillStyle = r(160, 70, 50); g.beginPath(); g.moveTo(-c / 2, -c / 2); g.arc(-c / 2, -c / 2, c * 0.15, 0, Math.PI / 2); g.closePath(); g.fill(); g.fillStyle = r(160, 70, 50); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(c * 0.10, -c * 0.12, 0, -c * 0.27); g.quadraticCurveTo(-c * 0.10, -c * 0.12, 0, 0); g.fill(); }
      g.fillStyle = r(44, 88, 72); g.beginPath(); g.arc(0, 0, c * 0.06, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,30,20,.55)'; g.lineWidth = 1.2; g.strokeRect(-c / 2, -c / 2, c, c); g.restore(); }
    g.globalCompositeOperation = 'source-atop'; const o = g.createRadialGradient(w / 2, w / 2, 20, w / 2, w / 2, w * 0.5); o.addColorStop(0, 'rgba(70,46,24,.18)'); o.addColorStop(0.55, 'rgba(48,30,16,.38)'); o.addColorStop(1, 'rgba(24,14,8,.85)'); g.fillStyle = o; g.fillRect(0, 0, w, w);
    g.globalCompositeOperation = 'destination-in'; const q = g.createRadialGradient(w / 2, w / 2, w * 0.10, w / 2, w / 2, w * 0.5); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.7, 'rgba(0,0,0,.8)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); g.globalCompositeOperation = 'source-over'; });
  const floor = MB.CreateGround('carrelage', { width: 4.8, height: 4.8 }, scene); { const m = soft('carrelage', carT); m.emissiveTexture = carT; m.zOffset = 0; floor.material = m; } floor.parent = root; floor.isPickable = false;
  // la chaise du joueur, en rotin, hors AR seulement ; rien en face, pour garder la vue dégagée
  let chaise = null;
  { const tRot = texFrom(scene, 'rotin', 512, 512, (g, w) => { const n = 24, c = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = (i + j) % 2, q = (i + j) % 6 === 0 || (i - j + 60) % 6 === 0; g.fillStyle = q ? (v ? '#2f7453' : '#286347') : v ? '#f3e8cc' : '#e6d8b4'; g.fillRect(i * c, j * c, c, c); g.fillStyle = 'rgba(40,24,8,.28)'; v ? g.fillRect(i * c, j * c, c, 2.4) : g.fillRect(i * c, j * c, 2.4, c); } }), _w = (tRot.wrapU = tRot.wrapV = B.Texture.WRAP_ADDRESSMODE), mRot = pbr('rotin', '#ffffff', 0, 0.55, tRot), mBam = pbr('bambou', '#c98f4a', 0, 0.36); mRot.backFaceCulling = false;
    for (const s of [1]) { const n = chaise = new B.TransformNode('chaise', scene); n.parent = floor; n.position.set(s * 0.05, 0, s * 0.70); n.rotation.y = s > 0 ? 0.10 : Math.PI - 0.12; const Y = 0.455, L = [];
      const cercle = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.28318; cercle.push([Math.cos(a) * 0.205, Y, Math.sin(a) * 0.195, 0.0125]); } L.push(tige(scene, 'cercle', cercle, 8)); const c2 = cercle.map(q => [q[0] * 0.94, 0.17, q[2] * 0.94, 0.008]); L.push(tige(scene, 'barre', c2, 6));
      for (const x of [-1, 1]) { L.push(tige(scene, 'pied', [[x * 0.165, Y, -0.13, 0.0135], [x * 0.18, 0.22, -0.155, 0.0125], [x * 0.195, 0.004, -0.18, 0.012]], 8)); L.push(tige(scene, 'pied', [[x * 0.165, Y, 0.14, 0.0135], [x * 0.185, 0.22, 0.17, 0.0125], [x * 0.20, 0.004, 0.21, 0.012]], 8)); }
      L.push(tige(scene, 'dos', [[-0.17, Y, 0.145, 0.0135], [-0.205, Y + 0.20, 0.205, 0.0135], [-0.175, Y + 0.38, 0.245, 0.0135], [-0.08, Y + 0.455, 0.262, 0.0135], [0.08, Y + 0.455, 0.262, 0.0135], [0.175, Y + 0.38, 0.245, 0.0135], [0.205, Y + 0.20, 0.205, 0.0135], [0.17, Y, 0.145, 0.0135]], 8));
      const b = B.Mesh.MergeMeshes(L, true, true); poser(b, mBam, n); const as = MB.CreateCylinder('assise', { height: 0.012, diameter: 0.40, tessellation: 36 }, scene); as.scaling.z = 0.95; poser(as, mRot, n, 0, Y + 0.006, 0);
      const P = [], N = [], U = [], I = [], G = 14; for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) { const v = j / G, h = 0.10 + v * 0.345, large = h < 0.38 ? 0.20 - Math.abs(h - 0.22) * 0.12 : 0.178 - Math.pow((h - 0.38) / 0.075, 2) * 0.09, x = (i / G * 2 - 1) * large, z = 0.165 + h * 0.215 + 0.02 * (1 - (i / G * 2 - 1) ** 2); P.push(x, Y + h, z); N.push(0, 0.2, 0.98); U.push(x * 2.4, h * 2.4); if (i < G && j < G) { const o = j * (G + 1) + i; I.push(o, o + 1, o + G + 1, o + 1, o + G + 2, o + G + 1); } } poser(maille(scene, 'dossier', P, I, N, U), mRot, n);
    } }
  // étoiles de bande dessinée, pour les prises
  const etoile0 = (() => { const p = [0, 0, 0], n = [0, 0, 1], ix = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28318 + Math.PI / 2, r = i % 2 ? 0.0032 : 0.0075; p.push(Math.cos(a) * r, Math.sin(a) * r, 0); n.push(0, 0, 1); ix.push(0, i + 1, (i + 1) % 10 + 1); } const m = maille(scene, 'etoile', p, ix, n), t = lum('etoile', '#ffd24a', 1); t.backFaceCulling = false; m.material = t; m.isVisible = false; return m; })();
  const etoiles = Array.from({ length: 16 }, () => { const m = etoile0.createInstance('et'); m.parent = top; m.isPickable = false; m.setEnabled(false); return { m, t: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0 }; });

  // lumière
  const sun = new B.DirectionalLight('lampe', new B.Vector3(0.34, -1, -0.30), scene); sun.intensity = 3.7; sun.diffuse = new C3(1, 0.95, 0.87); sun.position.set(-0.6, 3, 0.8); sun.autoCalcShadowZBounds = true;
  const sg = new B.ShadowGenerator(1024, sun); sg.usePercentageCloserFiltering = true; sg.filteringQuality = B.ShadowGenerator.QUALITY_MEDIUM; sg.bias = 0.002; sg.normalBias = 0.002; sg.setDarkness(0.05); scene.environmentIntensity = 1.75; casters.forEach(m => sg.addShadowCaster(m, false));

  const fixes = [...root.getChildMeshes(false)].filter(m => !m.isAnInstance && !aig.some(a => m === a.b || m.isDescendantOf(a.h) || m.isDescendantOf(a.mn) || m.isDescendantOf(a.dr)) && m !== bouton);
  const freeze = on => { root.computeWorldMatrix(true); for (const n of [top, meuble, ech, pend, cafe, sonnette]) n.computeWorldMatrix(true); for (const m of fixes) { if (on) { m.computeWorldMatrix(true); m.freezeWorldMatrix(); } else m.unfreezeWorldMatrix(); } };
  const quality = q => { sg.filteringQuality = q ? B.ShadowGenerator.QUALITY_LOW : B.ShadowGenerator.QUALITY_MEDIUM; sun.shadowEnabled = q < 2; };
  // les ombres ne sont recalculées que si quelque chose bouge
  let fige = 0; const ombrer = bouge => { fige = bouge ? 4 : fige - 1; const v = fige > 0 ? 1 : 0, m = sg.getShadowMap(); if (m.refreshRate !== v) m.refreshRate = v; };
  let autre = null, ret = false;
  return { root, top, chaise, ech, meuble, pend, cafe, sonnette, bouton, floor, sun, sg, ombrer, etoiles, marques, nouvelle, jeter, preparer, choisir, jeu, medaillon, pendule, freeze, quality, lum, soft, radial, pbr, mats: { mPorc, mNoir, mBuis, mEbene, mAcajou, mLaiton }, bois: { acajou, erable, noyer }, tapis, tapisDoux: tapis.material, fixer: L => { fixes.push(...L); },
    support: vrai => { meuble.setEnabled(!vrai); }, retourner: r => { if (r !== ret) { ret = r; mPlat.albedoTexture = (autre || tPlat)[r ? 1 : 0]; } },
    plateau: T => { autre = T; mPlat.albedoTexture = (autre || tPlat)[ret ? 1 : 0]; }, ajouter: (nom, L) => { jeux[nom] = L; for (const c of L) for (const m of c) if (m) { m.isVisible = false; m.isPickable = false; m.receiveShadows = true; } }, aJeu: nom => !!jeux[nom],
    lettres: () => { dessinePlateau(tPlat[0].getContext(), 2048, false, erable, noyer, acajou); dessinePlateau(tPlat[1].getContext(), 2048, true, erable, noyer, acajou); tPlat.forEach(t => t.update()); dessineCadran(tCad.getContext(), 512); tCad.update(); } };
}
