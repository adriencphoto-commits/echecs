/* ============================================================
   DAMES : le damier de 100 cases, les pions tournés, les dames
   couronnées, les rafles qui sautent de prise en prise. La partie
   (tours, pendule, relecture, à deux) est celle de jeu.js.
   ============================================================ */
const MD = MOTEURD(), { Dames } = MD, dames = () => cfg.jeu === 'dames', JEUX = ['echecs', 'dames', 'quatre', 'chicane'];
const CD = 0.046, RD = 0.0190, ED = 0.0092, HAUTS = { echecs: HAUT.slice(), animaux: [0, 0.047, 0.067, 0.073, 0.080, 0.0815, 0.095], dames: [0, ED, ED * 2] }, PIEDS = { echecs: PIED.slice(), dames: [0, RD, RD] }; // case, rayon et épaisseur d'un pion
const REPLIQUESD = {
  neutre: { prise: ['Merci bien', 'Je prends', 'Ça fera l’affaire'], perte: ['Ah, bien vu', 'Je l’avais oublié, celui-là'], gagne: ['Une autre ?'], perd: ['Belle partie, je t’offre un café'] },
  gege: { prise: ['Et hop !', 'Paf, dans la boîte', 'Allez, ça dégage'], perte: ['M’en fiche, j’attaque', 'Garde-le, je vise la dame'], gagne: ['Qui ne tente rien…'], perd: ['J’ai tout donné'] },
  mado: { prise: ['Je t’attendais là', 'La patience, mon petit'], perte: ['Tiens, un trou', 'Tu ne l’auras pas deux fois'], gagne: ['Rien ne presse, tu vois'], perd: ['Bien joué, petit'] },
  nino: { prise: ['Tu regardais où ?', 'C’était un piège'], perte: ['C’est ce que je voulais. Presque', 'Je note'], gagne: ['Tout en finesse'], perd: ['Pas mal du tout'] },
};
// le dessus du damier : mêmes bois que l'échiquier, numéros discrets dans le coin des cases foncées
function dessineDamier(g, w, retourne, clair, fonce, cadre) {
  const M = 0.0205 / 0.501 * w, c = (w - M * 2) / 10; let r = 11; const al = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const k of [0, 1, 2, 3]) { g.save(); g.translate(w / 2, w / 2); g.rotate(k * Math.PI / 2); g.beginPath(); g.moveTo(-w / 2, -w / 2); g.lineTo(w / 2, -w / 2); g.lineTo(w / 2 - M - 2, -w / 2 + M + 2); g.lineTo(-w / 2 + M + 2, -w / 2 + M + 2); g.closePath(); g.clip(); g.drawImage(cadre, 0, 40 * k, cadre.width, cadre.height * 0.35, -w / 2, -w / 2, w, M + 4); g.restore(); }
  g.textAlign = 'left'; g.textBaseline = 'top'; g.font = `500 ${c * 0.17}px Jost, sans-serif`; let n = 0;
  for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) {
    const noire = (i + j) % 2, s = noire ? fonce : clair, x = M + i * c, y = M + j * c; g.save(); g.beginPath(); g.rect(x, y, c, c); g.clip(); g.translate(x + c / 2, y + c / 2); g.rotate(al() < 0.5 ? 0 : Math.PI); const sw = s.width * 0.36, sh = s.height * 0.36; g.drawImage(s, al() * (s.width - sw), al() * (s.height - sh), sw, sh, -c / 2, -c / 2, c, c); g.fillStyle = al() < 0.5 ? `rgba(0,0,0,${al() * 0.10})` : `rgba(255,220,160,${al() * 0.07})`; g.fillRect(-c / 2, -c / 2, c, c); g.restore();
    if (noire) { n++; g.fillStyle = 'rgba(255,232,190,.62)'; g.fillText(retourne ? 51 - n : n, x + c * 0.055, y + c * 0.055); }
  }
  g.strokeStyle = 'rgba(30,14,6,.5)'; g.lineWidth = 1.4; for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(M + i * c, M); g.lineTo(M + i * c, w - M); g.moveTo(M, M + i * c); g.lineTo(w - M, M + i * c); g.stroke(); }
  g.lineWidth = 6; g.strokeStyle = '#d9b679'; g.strokeRect(M - 5, M - 5, w - M * 2 + 10, w - M * 2 + 10); g.lineWidth = 1.5; g.strokeStyle = 'rgba(25,10,4,.7)'; g.strokeRect(M - 9, M - 9, w - M * 2 + 18, w - M * 2 + 18); g.strokeRect(M - 2, M - 2, w - M * 2 + 4, w - M * 2 + 4);
}
/* Faces : bois tourné et incrusté, ou les animaux des jetons ; la dame porte une couronne. */
const laurier = (x, y, k, c = '#f2bd45', d = '#a56a14') => { const f = (t, X, Y, rx, ry, o = {}) => ({ x: x + X * k, y: y + Y * k, rx: rx * k, ry: ry * k, c: t, h: 0.10 * k, f: 0.10, ...o }), L = []; for (const [t, e, h] of [[d, 0.055, 0], [c, 0, 0.10 * k]]) L.push(f(t, 0, -0.26, 0.50 + e, 0.14 + e, { e: 5, h }), f(t, 0, 0.02, 0.155 + e, 0.42 + e, { h }), f(t, -0.32, 0, 0.13 + e, 0.38 + e, { a: 0.42, h }), f(t, 0.32, 0, 0.13 + e, 0.38 + e, { a: -0.42, h }), f(t, 0, 0.47, 0.095 + e, 0.095 + e, { h }), f(t, -0.49, 0.38, 0.085 + e, 0.085 + e, { h }), f(t, 0.49, 0.38, 0.085 + e, 0.085 + e, { h })); L.push(f('#c0392b', 0, -0.26, 0.07, 0.07, { h: 0.05 * k }), f('#1f6f54', -0.27, -0.26, 0.055, 0.055, { h: 0.05 * k }), f('#1f6f54', 0.27, -0.26, 0.055, 0.055, { h: 0.05 * k })); return L; };
function textureDame(scene, noir, dame, animaux) {
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t), T = (animaux ? TEINTE4[noir] : noir ? ['#3a2a24', '#241814', '#57402f'] : ['#e3b26a', '#c68f48', '#f3cf8f']).map(hex), filet = hex(noir ? '#e8c37a' : '#7a3b17');
  const fond = (x, y, r, n) => {
    if (animaux) { const w = n(x * 3 + 20, y * 3 + 20, 64, 64), k = mix(T[0], w > 0.5 ? T[2] : T[1], Math.pow(Math.abs(w - 0.5) * 2, 1.5) * 0.35); return r < 0.755 ? [mix(k, noir ? [150, 22, 26] : [255, 240, 200], 0.60), 0] : [k, 0]; }
    const v = n(x * 1.6 + 9 + n(x * 2 + 30, y * 0.7 + 30, 64, 64) * 1.2, y * 9 + 40, 64, 64), k = mix(T[0], v > 0.5 ? T[2] : T[1], Math.abs(v - 0.5) * 1.5), a = 1 - lisse(0.020, 0.032, Math.abs(r - 0.845)), g1 = dame ? 0 : 1 - lisse(0.010, 0.040, Math.abs(r - 0.52)), g2 = dame ? 0 : 1 - lisse(0.010, 0.036, Math.abs(r - 0.36)), b = dame ? 0 : lisse(0.15, 0.10, r);
    return [mix(mix(k, T[1].map(q => q * 0.55), Math.max(g1, g2) * 0.75), filet, Math.max(a, b * 0.9)), -0.045 * Math.max(g1, g2) + 0.02 * b];
  };
  const bete = noir ? TERRIER : CAPY, petit = L => L.map(g => ({ ...g, x: g.x * 0.80, y: g.y * 0.80 - 0.13, rx: g.rx * 0.80, ry: g.ry * 0.80, h: (g.h || 0) * 0.8 }));
  return peindre(scene, 'pion' + noir + dame + animaux, 384, fond, animaux ? dame ? [...petit(bete), ...laurier(0, 0.55, 0.38)] : bete : dame ? noir ? laurier(0, -0.03, 0.92) : laurier(0, -0.03, 0.92, '#8c2f16', '#4a160a') : [], 0.755);
}
function meshPion(scene, etages) { // un disque à gorge, ou deux empilés
  const R = RD * 1000, e = ED * 1000, S = [[[0, 0], [R * 0.93, 0]]]; for (let k = 0; k < etages; k++) { const y = k * e; S.push([[R * 0.93, y], [R, y + 1.2], [R, y + 3.3]], [[R, y + 3.3], [R - 0.7, y + 4.1], [R - 0.7, y + 4.9], [R, y + 5.7]], [[R, y + 5.7], [R, y + e - 1.7], [R * 0.93, y + e]]); if (k + 1 < etages) S.push([[R * 0.93, y + e], [R * 0.90, y + e]]); }
  const y = etages * e; S.push([[R * 0.93, y], [R * 0.79, y]], [[R * 0.79, y], [R * 0.755, y - 0.8]], [[R * 0.755, y - 0.8], [0, y - 0.8]]); const m = tourner(scene, 'pion' + etages, S, { tour: 36, patine: 0.4, droit: true }), p = m.getVerticesData('position'), uv = []; for (let i = 0; i < p.length; i += 3) uv.push(0.5 + p[i] / (2 * RD) * 0.985, 0.5 - p[i + 2] / (2 * RD) * 0.985); m.setVerticesData('uv', uv); return m;
}
const Da = {
  T: null, plats: {}, mesh: null, faces: {}, k: '',
  nom: () => cfg.pieces === 'animaux' ? 'damesA' : 'dames',
  bati() { if (!this.T) { const { acajou, erable, noyer } = table.bois; this.T = [false, true].map(r => texFrom(scene, 'damier' + r, 2048, 2048, (g, w) => dessineDamier(g, w, r, erable, noyer, acajou))); } this.pions(); },
  lettres() { if (!this.T) return; const { acajou, erable, noyer } = table.bois; this.T.forEach((t, i) => { dessineDamier(t.getContext(), 2048, !!i, erable, noyer, acajou); t.update(); }); },
  pions() { // fabrique le jeu de pions demandé, puis le choisit
    const nom = this.nom(); if (!table.aJeu(nom)) {
      const an = nom === 'damesA'; this.mesh = this.mesh || [1, 2].map(n => { const m = meshPion(scene, n); m.isVisible = false; m.isPickable = false; return m; }); this.faces[nom] = [[], []];
      table.ajouter(nom, [0, 1].map(c => [null, ...[1, 2].map(t => { const [a, b] = textureDame(scene, c, t - 1, an), m = table.pbr(nom + c + t, '#ffffff', 0, an ? 0.45 : 0.30, a); m.bumpTexture = b; b.level = 0.9; m.emissiveTexture = a; m.emissiveColor = new BABYLON.Color3(1, 1, 1).scale(an ? 0.22 : 0.10); m.enableSpecularAntiAliasing = true; this.faces[nom][c][t] = a; const q = this.mesh[t - 1].clone(nom + c + t); q.material = m; return q; })]));
    } table.choisir(nom);
  },
  remaille(v) { const n = table.nouvelle(v.type, v.noir); table.jeter({ m: v.m, o: v.o }); if (v.f) { v.f.dispose(); v.f = null; v.cache = false; } v.m = n.m; v.o = n.o; v.b = n.b; v.maille = v.type; orienter(v); montrer(v); },
  habiller() { this.pions(); for (const v of vis) this.remaille(v); teinter(); bouge = true; table.ombrer(true); shown = ''; drawDom(); },
  // vus à plat, pour le face à face
  plat(v) {
    const nom = this.nom(), P = this.plats[nom] = this.plats[nom] || [[], []]; if (!P[v.noir][v.type]) {
      const c = v.noir, corps = c ? '#1a1310' : '#fff3d9', bord = c ? '#f7e8c6' : '#1b110b', fil = c ? '#d8a94e' : '#a3622a', face = nom === 'damesA' && this.faces[nom][c][v.type].getContext().canvas, tex = texFrom(scene, 'platd' + nom + c + v.type, 384, 384, g => { const D = (r, f) => { g.beginPath(); g.arc(192, 192, r, 0, 7); g.fillStyle = f; g.fill(); }; g.clearRect(0, 0, 384, 384); D(190, bord); D(176, corps); if (face) { g.save(); g.beginPath(); g.arc(192, 192, 176, 0, 7); g.clip(); g.drawImage(face, 16, 16, 352, 352); g.restore(); return; } if (v.type === 1) { D(136, fil); D(128, corps); D(92, fil); D(84, corps); } else { D(166, fil); D(158, corps); g.save(); g.translate(57, 44); g.scale(2.7, 2.7); g.fillStyle = c ? '#f5c95c' : '#a3400f'; g.fill(new Path2D(SYMBOLE[5]), 'evenodd'); g.restore(); } });
      tex.hasAlpha = true; tex.anisotropicFilteringLevel = 4; const m = new BABYLON.StandardMaterial('platd', scene); m.disableLighting = true; m.emissiveTexture = tex; m.opacityTexture = tex; m.diffuseColor = BABYLON.Color3.Black(); m.specularColor = BABYLON.Color3.Black(); m.imageProcessingConfiguration = new BABYLON.ImageProcessingConfiguration(); const p = BABYLON.MeshBuilder.CreateGround('platd', { width: 0.0415, height: 0.0415 }, scene); p.material = m; p.isVisible = false; p.isPickable = false; P[v.noir][v.type] = p;
    } return P[v.noir][v.type].createInstance('f');
  },

  /* ---------- cases ---------- */
  lieu: s => [((s & 15) - 5.5) * CD * sens(), (5.5 - (s >> 4)) * CD * sens()],
  caseDe(x, z) { // une case claire touchée renvoie à la case foncée la plus proche
    const u = x * sens() / CD + 4.5, w = 4.5 - z * sens() / CD, ok = (f, r) => f >= 0 && r >= 0 && f < 10 && r < 10; let f = Math.round(u), r = Math.round(w); if (!ok(f, r)) return -1;
    if ((f + r) & 1) { const a = u - f, b = w - r, F = [f + (a < 0 ? -1 : 1), r], R = [f, r + (b < 0 ? -1 : 1)], L = Math.abs(a) > Math.abs(b) ? [F, R] : [R, F], q = L.find(p => ok(...p)); if (!q) return -1; [f, r] = q; } return (r + 1) * 16 + f + 1;
  },
  cases: t => t.split(/[-x]/).map(n => MD.CASES[n - 1]),
  touche: (m, s) => vers(m) === s || !!m.pris && (m.via.includes(s) || m.pris.includes(s)),
  // prises de chacun : piles de deux, de son côté ; à plat, une rangée
  bacLibre(noir) { const o = new Set(vis.filter(q => q.noir === noir && q.bac >= 0).map(q => q.bac)); let i = 0; while (o.has(i)) i++; return i; },
  bac(v) {
    const i = v.bac, moi = v.noir === partie.camp; if (partie.local === 'face') return [-0.235 + i * 0.0247, i * 0.0003, moi ? -0.284 : 0.284]; const k = i >> 1, y = (i & 1) * ED;
    if (enPortrait()) return [-0.2075 + k * 0.0461, y, moi ? -0.283 : 0.283]; const s = moi ? -1 : 1; return [s * (0.303 + (k & 1) * 0.045), y, s * (0.080 + (k >> 1) * 0.045)];
  },
  get route() { return vis.some(v => v.route); },

  /* ---------- les pions suivent la position ---------- */
  ranger(direct, sauf) {
    const b = partie.j.b, libres = [], pris = new Set(); for (const v of vis) { v.vole = false; if (v !== sauf) v.route = null; if (v.sq >= 0 && b[v.sq] && b[v.sq] >> 3 === v.noir && !pris.has(v.sq)) pris.add(v.sq); else libres.push(v); }
    for (const s of MD.CASES) {
      if (!b[s] || pris.has(s)) continue; const [x, z] = lieu(s), noir = b[s] >> 3; let t = null, d = 1e9; for (const v of libres) if (v.noir === noir) { const q = Math.hypot(v.x - x, v.z - z) + (v.sq < 0 ? 5 : 0); if (q < d) { d = q; t = v; } }
      if (!t) { t = creer(b[s] & 7, noir, x, EPA, z); t.maille = t.type; } else libres.splice(libres.indexOf(t), 1); t.sq = s; t.bac = -1;
    }
    for (const v of vis) if (v.sq >= 0 && !libres.includes(v)) { v.bac = -1; v.type = b[v.sq] & 7; if (v !== sauf && v.maille !== v.type) this.remaille(v); }
    for (const v of libres) { v.sq = -1; if (v.bac < 0) v.bac = this.bacLibre(v.noir); if (direct && v.type !== 1) { v.type = 1; this.remaille(v); } }
    if (direct) table.ombrer(true); for (const v of vis) {
      if (v.tenu) continue; const [x, y, z] = v.sq >= 0 ? [lieu(v.sq)[0], EPA, lieu(v.sq)[1]] : this.bac(v); if (direct) { v.a = null; v.x = x; v.y = y; v.z = z; v.px = v.pz = 0; v.ech = 1; montrer(v); } else if (!(v.route) && Math.hypot(v.x - x, v.y - y, v.z - z) > 2e-4 && !(v.a && v.a.x1 === x && v.a.z1 === z)) glisser(v, x, y, z, { h: v.sq >= 0 ? 0.010 : 0.05, fin: v.sq < 0 ? () => this.range(v) : null });
    }
  },
  range(v) { if (v.sq < 0 && v.type !== 1) { v.type = 1; this.remaille(v); } },
  // un pion pris s'envole vers la pile
  voler(w, delai) {
    if (w.bac < 0) w.bac = this.bacLibre(w.noir); const [x, y, z] = this.bac(w), beau = cfg.cine && !CALME.matches, j = partie.j, muet = state === 'accueil'; glisser(w, x, y, z, { delai, d: beau ? 0.62 : 0.35, h: beau ? 0.13 : 0.05, fin: () => this.range(w) }); if (beau) w.a.vrille = Math.random() < 0.5 ? -1 : 1;
    setTimeout(() => { if (partie.j !== j || !(w.vole || w.sq < 0)) return; const p = monde(w); if (cine.on && cine.suit) cine.choc = 0.7; if (vivant()) { w.es = 0; w.e = 0.5; exploser(w.x, EPA + 0.02, w.z, 6); } if (muet) return; snd.prise(p); if (vivant()) { snd.boing(p); snd.cri(p, w.noir ? 2 : 6, 0); } if (!cine.on || xrOn) pulseAll(0.35, 30); vibre(18); }, delai * 1000);
  },
  // le pion avance de case en case
  partir(v, P, d, delai, h) { const r = v.route = { i: 0 }, pas = () => { const [x, z] = lieu(P[r.i]); glisser(v, x, EPA, z, { d, h, delai: r.i ? 0 : delai, fin: () => { if (v.route !== r) return; if (state !== 'accueil') snd.pose(monde(v), 0.75, h > 0.02 ? 0.9 : 0.7); if (++r.i < P.length) return pas(); v.route = null; this.couronner(v); marquer(); } }); }; pas(); },
  couronner(v) { if (v.maille === v.type) return; this.remaille(v); if (state === 'accueil') return; ecraser(v, 0.3); snd.pose(monde(v), 1.2, 1, 0.05); snd.final(0); for (const e of table.etoiles) e.d = e.d || 0; const an = CALME.matches; if (!an) { let n = 10; for (const e of table.etoiles) { if (n <= 0) break; if (e.t < e.d) continue; n--; const a = Math.random() * 6.283, q = 0.10 + Math.random() * 0.12; Object.assign(e, { t: 0, d: 0.6 + Math.random() * 0.3, x: v.x, y: EPA + 0.02, z: v.z, vx: Math.cos(a) * q, vz: Math.sin(a) * q * 0.8, vy: 0.30 + Math.random() * 0.3, r: Math.random() * 6 }); } } },

  valider(m, v) {
    const P = partie, j = P.j, c = j.trait, mien = c === P.camp, uci = j.ecrire(m), san = j.noter(m), n = m.pris ? m.pris.length : 0, pts = m.via || [m.vers], anime = state === 'jeu' && cine.actif(); if (!v) v = vis.find(q => q.sq === m.de); const porte = v && (v.tenu || (v.pose ? 'moi' : '')), W = n ? m.pris.map(t => vis.find(q => q.sq === t && q !== v)) : []; if (v) { v.tenu = ''; v.pose = false; v.sq = m.vers; }
    let i0 = 0; if (v && porte) for (let i = pts.length; i--;) { const [x, z] = lieu(pts[i]); if (Math.hypot(v.x - x, v.z - z) < 0.034) { i0 = i + 1; break; } }
    j.jouer(m); P.coups.push(uci); P.san.push(san); if (P.base) P.t[c] += P.inc; prise = null; survol = -1; conseilCase = null; const vole = W.map(w => w && w.vole); this.ranger(false, v);
    const film = n > 0 && v && anime && !xrOn && P.local !== 'face', A = film && porte !== 'gant' ? 0.42 : 0, d = n ? film ? 0.42 : 0.34 : 0.26; let T = A; const Q = [];
    for (let i = 0; i < Math.max(n, 1); i++) if (i < i0) { Q.push(A + 0.10 + i * 0.17); if (n) T = Q[i]; } else { Q.push((i === i0 && !i0 ? A : T) + d * 0.62); T = i === i0 && !i0 ? A + d : T + d; }
    if (v) { if (i0 < pts.length) this.partir(v, pts.slice(i0), d, A, n ? 0.045 : 0.012); else { const [x, z] = lieu(m.vers); if (state !== 'accueil' && porte !== 'gant') snd.pose(V(x, EPA, z), 0.75); glisser(v, x, EPA, z, { h: 0.004, d: 0.12, fin: () => { this.couronner(v); marquer(); } }); } }
    W.forEach((w, i) => { if (w && !vole[i]) this.voler(w, Q[i]); });
    if (state === 'accueil') return; if (net.on && mien) net.tell({ k: 'coup', c: uci, n: P.coups.length, t: P.t[c] });
    marquer(); sauver(); drawDom(); boardDirty = true; const f = j.fin(), suite = () => {
      if (P.j !== j || P.etat !== 'jeu') return; if (f) return finir(f, f === 'bloque' ? c : -1); if (m.dame) say('Dame !', P.local ? 'pour les ' + nomCamp(c).toLowerCase() : mien ? 'elle file en diagonale, aussi loin qu’elle veut' : who() + ' a une dame', 2, mien && !P.local ? COL.mint : COL.rose); else if (n === 1) { const r = replique(mien ? 'perte' : 'prise', 0.3); if (r) say(who(), r, 2, EMAIL.creme); }
      if (P.local === 'passe') Loc.passer(420);
    };
    if (n > 1) say(`Rafle de ${['', '', 'deux', 'trois', 'quatre', 'cinq', 'six'][n] || n} !`, '', Math.max(1.6, T + 0.6), mien || P.local ? COL.mint : COL.rose); if (n && P.local === 'face' && anime && n === 1) Loc.plonger(...lieu(m.vers));
    if (film) cine.rafle(v, T + (porte === 'gant' ? 0.75 : 0.55), suite); else setTimeout(suite, f ? T * 1000 + 250 : T * 1000);
    if (!f && !net.on && j.trait !== P.camp) penser();
  },
  // choisir l'arrivée, une case de passage ou le pion à prendre
  tenter(s) {
    const { v, legaux } = prise, tenait = v.tenu; let L = s === v.sq ? [] : legaux.filter(m => m.vers === s); if (!L.length && s !== v.sq) L = legaux.filter(m => this.touche(m, s));
    if (!L.length || !aMoi()) { if (tenait) { reposer(v); if (s >= 0 && s !== v.sq) pulseAll(0.15, 40); } if (!tenait || s === v.sq) { marquer(); return false; } prise = null; marquer(); return false; }
    const par = L.every(m => m.vers === L[0].vers), passe = m => (m.via || []).filter(t => L.every(q => q === m || !q.via.includes(t)));
    if (L.length > 1 && !(par && !L.some(m => passe(m).length))) { if (tenait) reposer(v); prise.legaux = L; prise.par = par ? L.map(passe) : null; survol = -1; say(par ? 'Deux chemins' : 'Et ensuite ?', par ? 'touche une case de passage' : 'touche la case d’arrivée', 2.4); marquer(); return true; }
    v.pose = !!tenait; valider(L[0], v); return true;
  },
  oblige(v) { const L = partie.j.coups(); if (!L.length || !L[0].pris) return; say('Prise obligatoire', L[0].pris.length > 1 ? 'joue la plus grosse rafle, pion éclairé' : 'joue un pion éclairé', 2); snd.tick(false); },
  marquer(K) {
    const j = partie.j, d = j.pile[j.pile.length - 1]; if (cfg.aide > 0 && d) { poserM(K.dernier[0], d.m.de); poserM(K.dernier[1], d.m.vers); }
    if (conseilCase) conseilCase.slice(0, 2).forEach((s, i) => poserM(K.conseil[i], s)); if (state !== 'jeu') return;
    if (prise && prise.legaux) {
      if (prise.v.sq >= 0) poserM(K.choix[0], prise.v.sq); if (cfg.aide > 1) { const vu = new Set(), eat = new Set(); prise.legaux.forEach((m, i) => { const S = prise.par ? prise.par[i].slice(0, 1) : m.vers === m.de ? m.via.slice(0, 1) : [m.vers]; for (const s of S) if (s !== survol) vu.add(s); for (const s of m.pris || []) eat.add(s); }); [...vu].slice(0, K.point.length).forEach((s, i) => poserM(K.point[i], s)); [...eat].slice(0, K.prise.length).forEach((s, i) => poserM(K.prise[i], s)); } if (survol >= 0 && survol !== prise.v.sq) poserM(K.choix[1], survol);
    } else if (cfg.aide > 1 && !conseilCase && partie.etat === 'jeu' && j.trait === acteur()) { const L = j.coups(); if (L.length && L[0].pris) [...new Set(L.map(m => m.de))].slice(0, K.doit.length).forEach((s, i) => poserM(K.doit[i], s)); }
  },
  gant(m) {
    const v = vis.find(q => q.sq === m.de), H = HAUT[v.type] + 0.0015, n = m.pris ? m.pris.length : 0, pts = m.via || [m.vers], P = []; P.push({ x: v.x, y: v.y + H + 0.05, z: v.z, d: 0.42, arc: 0.03 }, { x: v.x, y: v.y + H, z: v.z, d: 0.15, fait: () => { if (partie.etat !== 'jeu') return gants.arreter(); v.a = null; v.tenu = 'gant'; snd.leve(monde(v)); if (n) cine.accompagner(v); } });
    pts.forEach((s, i) => { const [x, z] = lieu(s), [a, b] = i ? lieu(pts[i - 1]) : [v.x, v.z], L = Math.hypot(x - a, z - b); P.push({ x, y: EPA + H, z, d: (n ? 0.34 : 0.30) + L * 0.9, arc: n ? 0.05 : 0.014, suit: p => { if (v.tenu !== 'gant') return; v.x = p.x; v.y = Math.max(EPA, p.y - H); v.z = p.z; }, fait: () => { if (partie.etat !== 'jeu' || v.tenu !== 'gant') return; v.x = x; v.y = EPA; v.z = z; snd.pose(monde(v), 0.75); if (n) { const w = vis.find(q => q.sq === m.pris[i]); if (w) { w.vole = true; this.voler(w, 0.01); } } if (i === pts.length - 1) valider(m, v); } }); });
    const [x, z] = lieu(m.vers); if (table.pend.isEnabled(false)) { const q = V3.TransformCoordinates(new V3(0.044, 0.114, 0), table.pend.computeWorldMatrix(true)), i = V3.TransformCoordinates(q, table.top.getWorldMatrix().clone().invert()); P.push({ x: i.x, y: i.y + 0.035, z: i.z, d: 0.34, arc: 0.05 }, { x: i.x, y: i.y, z: i.z, d: 0.09, fait: () => snd.clac(V(i.x, i.y, i.z)) }); } else P.push({ x: x + 0.01, y: EPA + H + 0.05, z: z - 0.03, d: 0.14 }); P.push({ x: 0.10, y: 0.20, z: -0.62, d: 0.42 }); gants.geste(P);
  },
};
// couleurs des deux camps dans l'interface : bois, ou jaune et rouge pour les jetons et les animaux des dames
function teinter() { const q = quatre() || dames() && cfg.pieces === 'animaux'; [EMAIL.buis, EMAIL.ebene] = TEINTES[q ? 1 : 0]; document.body.classList.toggle('vives', q); boardDirty = true; }
const DEMOD = '31-27 20-24 34-29 18-22 27x18 12x23x34 40x29x20 15x24 36-31 17-21 45-40 10-15 33-29 24x33 39x28 11-17 31-27 13-18 40-34 5-10 44-39 19-24 37-31 8-12 41-37 6-11 31-26 3-8 38-33 1-6 46-41 9-13 50-44 4-9 34-29 14-20 28-22 17x28 33x22 24x33 26x17 12x21 39x28 7-12 44-39 11-17 22x11 6x17 39-33 2-7 37-31 13-19 41-37 9-13 31-26 19-23 28x19 13x24 33-28 24-30 35x24 20x29 42-38 17-22 28x17 18-22 17x28 15-20 26x17 12x21 38-33 29x38 28-23 20-24 48-42 8-13 42x33 10-14 33-28 24-30 43-39 7-12 28-22 30-35 22-17 12-18 23x12 35-40 17x26 40-45 12-7 45-50 49-44 13-19 7-1 14-20 32-28 50-45 27-22 45-50 26-21 16x27x18 1x23x14x25 50-45 47-41 45-1 44-40 1x45 25-34 45x23x32 37x28'.split(' ');
