/* ============================================================
   CHICANE : le plateau rainuré, les deux pions, les vingt barrières,
   la main du joueur et le gant. La partie elle-même (tours, pendule,
   relecture, à deux) est celle de jeu.js, partagée avec les autres jeux.
   ============================================================ */
const MC = MOTEURC(), { Chicane } = MC, chicane = () => cfg.jeu === 'chicane', aPart = () => quatre() || chicane(), JP = () => chicane() ? Ch : Qu; // jeux qui ont leurs propres objets et leurs propres gestes
const CC = 0.040, RAIN = 0.011, PC9 = CC + RAIN, FOND = 0.007, LMUR = CC * 2 + RAIN - 0.0012, EMUR = 0.0084, HMUR = 0.031, HPION = 0.046, BORDC = (CC * 9 + RAIN * 8) / 2; // case, rainure, pas ; barrière
const REPLIQUESC = {
  neutre: { mur: ['Et une barrière', 'Fais donc le tour', 'Désolé, travaux'], perte: ['Ah, bien placée', 'Bon, je fais le tour'], gagne: ['Une autre ?'], perd: ['Belle partie, je t’offre un café'] },
  gege: { mur: ['Pas par là !', 'Et hop, fermé', 'Demi-tour !'], perte: ['M’en fiche, je fonce', 'Je passerai quand même'], gagne: ['Qui ne tente rien…'], perd: ['J’ai tout donné'] },
  mado: { mur: ['Tout doux, mon petit', 'On ne passe pas'], perte: ['Tiens, il apprend', 'J’ai tout mon temps'], gagne: ['Rien ne presse, tu vois'], perd: ['Bien joué, petit'] },
  nino: { mur: ['Tu voulais passer ?', 'Oh, un détour'], perte: ['C’est ce que je voulais. Presque', 'Je note'], gagne: ['Tout en finesse'], perd: ['Pas mal du tout'] },
};
const ARRIVE = [['Arrivé !', 'De l’autre côté !', 'Tu es passé !'], ['Il est passé', 'Trop tard, il est passé', 'Doublé sur la fin']];
// le dessus : cases en merisier, rainures sombres, cadre d'acajou et filet de laiton
function dessineChicane(g, w, retourne, clair, cadre) {
  const K = w / 0.501, M = w / 2 - (BORDC + 0.0035) * K; let r = 23; const al = () => (r = (r * 16807) % 2147483647) / 2147483647; g.fillStyle = '#1d0f08'; g.fillRect(0, 0, w, w);
  for (const k of [0, 1, 2, 3]) { g.save(); g.translate(w / 2, w / 2); g.rotate(k * Math.PI / 2); g.beginPath(); g.moveTo(-w / 2, -w / 2); g.lineTo(w / 2, -w / 2); g.lineTo(w / 2 - M, -w / 2 + M); g.lineTo(-w / 2 + M, -w / 2 + M); g.closePath(); g.clip(); g.drawImage(cadre, 0, 40 * k, cadre.width, cadre.height * 0.35, -w / 2, -w / 2, w, M + 2); g.restore(); }
  g.lineWidth = 0.0011 * K; g.strokeStyle = '#d9b679'; const f = M - 0.0032 * K; g.strokeRect(f, f, w - f * 2, w - f * 2); g.lineWidth = 1.5; g.strokeStyle = 'rgba(20,8,3,.6)'; g.strokeRect(f - 0.0009 * K, f - 0.0009 * K, w - f * 2 + 0.0018 * K, w - f * 2 + 0.0018 * K);
  for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
    const c = CC * K, x = w / 2 + ((i - 4) * PC9 - CC / 2) * K, y = w / 2 + ((j - 4) * PC9 - CC / 2) * K; g.save(); g.beginPath(); g.rect(x, y, c, c); g.clip(); g.translate(x + c / 2, y + c / 2); g.rotate(al() < 0.5 ? 0 : Math.PI); const s = clair.width * 0.36; g.drawImage(clair, al() * (clair.width - s), al() * (clair.height - s), s, s, -c / 2, -c / 2, c, c); g.fillStyle = al() < 0.5 ? `rgba(0,0,0,${al() * 0.12})` : `rgba(255,220,160,${al() * 0.09})`; g.fillRect(-c / 2, -c / 2, c, c); g.restore();
    g.strokeStyle = 'rgba(255,226,170,.20)'; g.lineWidth = 0.0007 * K; g.strokeRect(x + 0.0008 * K, y + 0.0008 * K, c - 0.0016 * K, c - 0.0016 * K);
  }
  g.fillStyle = '#e6c78d'; g.font = `400 ${0.0098 * K}px "Abril Fatface", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const b = (f - 0.0025 * K) / 2 + 0.0025 * K;
  for (let i = 0; i < 9; i++) { const L = 'abcdefghi'[retourne ? 8 - i : i], N = '' + (retourne ? i + 1 : 9 - i), p = w / 2 + (i - 4) * PC9 * K; g.fillText(L, p, w - b); g.fillText(N, b, p); }
}
const Ch = {
  root: null, P: [], B: [], main: null, m: -1, faux: -1, vise: { x: 0, y: 0, z: 0, ry: 0 }, id: null, cible: 0, deja: null,
  bati() {
    if (this.root) return; const B = BABYLON, top = table.top, root = this.root = new B.TransformNode('chicane', scene); root.parent = top;
    const merisier = veines(512, 512, [122, 70, 40], [176, 112, 68], { onde: 1.2, cernes: 9, force: 0.8, pores: 0.6 }), dessin = r => (g, w) => dessineChicane(g, w, r, merisier, table.bois.acajou); this.dessin = dessin; this.T = [false, true].map(r => texFrom(scene, 'chicane' + r, 2048, 2048, dessin(r)));
    const mPlat = this.mat = table.pbr('chicane', '#ffffff', 0, 0.30, this.T[0]), UV = (x, z) => [x / 0.501 + 0.5, 0.5 - z / 0.501], L = [], Y0 = EPA - FOND;
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const cx = (i - 4) * PC9, cz = (j - 4) * PC9, m = plaque(scene, 'dalle', CC, CC, 0.0012, [[[0, Y0], [0, EPA - 0.0009]], [[0, EPA - 0.0009], [0.0009, EPA]]], { uv: (x, y, z) => UV(cx + x * 0.985, cz + z * 0.985) }); m.position.set(cx, 0, cz); L.push(m); }
    { // le cadre, creusé jusqu'au fond des rainures
      const pos = [], nor = [], uv = [], ind = [], R = 0.2475, rc = 0.005, I = BORDC + 0.0035, E = []; for (let q = 0; q < 4; q++) for (let i = 0; i <= 5; i++) { const a = (q + i / 5) * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1; E.push([sx * (R - rc) + Math.cos(a) * rc, sz * (R - rc) + Math.sin(a) * rc]); }
      const quad = (p, n) => { const o = pos.length / 3; for (const q of p) { pos.push(...q); nor.push(...n); uv.push(...UV(q[0], q[2])); } ind.push(o, o + 1, o + 2, o, o + 2, o + 3); }, c = v => clamp(v, -I, I);
      E.forEach((a, i) => { const b = E[(i + 1) % E.length]; quad([[a[0], EPA, a[1]], [b[0], EPA, b[1]], [c(b[0]), EPA, c(b[1])], [c(a[0]), EPA, c(a[1])]], [0, 1, 0]); });
      for (const s of [-1, 1]) { quad([[s * I, EPA, -I], [s * I, EPA, I], [s * I, Y0, I], [s * I, Y0, -I]], [-s, 0, 0]); quad([[-I, EPA, s * I], [I, EPA, s * I], [I, Y0, s * I], [-I, Y0, s * I]], [0, 0, -s]); } quad([[-I, Y0, -I], [I, Y0, -I], [I, Y0, I], [-I, Y0, I]], [0, 1, 0]); L.push(maille(scene, 'cadreC', pos, ind, nor, uv));
    }
    const plat = B.Mesh.MergeMeshes(L, true, true); plat.name = 'plateauC'; plat.material = mPlat; plat.parent = root; plat.isPickable = false; plat.receiveShadows = true; table.fixer([plat]);
    const k = 1000, prof = [[[0, 0, FEUTRE], [13.2, 0, FEUTRE]], [[13.2, 0], [14, 0.9], [14, 4.0], [13.3, 5.2]], [[12.2, 5.6], [9.6, 9.0], [7.2, 15.5], [6.3, 22], [6.5, 26.6]]], tete = []; for (let i = 0; i <= 12; i++) { const a = -1.12 + i / 12 * 2.6908; tete.push([Math.max(0, Math.cos(a) * 8.6), 37.4 + Math.sin(a) * 8.6]); }
    const corps = tourner(scene, 'pionC', [...prof, tete], { tour: 40 }), bague = tourner(scene, 'bague', [[[6.2, 26.4], [8.6, 26.8], [9.1, 28.0], [8.6, 29.2], [6.2, 29.7]]], { tour: 36, patine: 0 });
    const clairP = table.pbr('pionClair', '#fff0d0', 0, 0.28, table.mats.mBuis.albedoTexture); clairP.enableSpecularAntiAliasing = true;
    for (const c of [0, 1]) { const m = c ? corps.clone('pionC1') : corps, b = c ? bague.clone('bague1') : bague; m.material = c ? table.mats.mEbene : clairP; b.material = table.mats.mLaiton; b.parent = m; m.parent = root; for (const q of [m, b]) { q.isPickable = false; table.sg.addShadowCaster(q); } m.receiveShadows = true; this.P.push(this.objet('pion', c, m, 0)); }
    const uvB = (x, y, z, nx, ny) => Math.abs(ny) > 0.7 ? [x * 5, z * 5] : [x * 5, y * 5 + 0.3], barre = ep => plaque(scene, 'barriere', LMUR, ep, ep * 0.42, [[[0.0006, 0], [0, 0.0006]], [[0, 0.0006], [0, HMUR - 0.0016]], [[0, HMUR - 0.0016], [0.0005, HMUR - 0.0004], [0.0016, HMUR]]], { uv: uvB, dessous: true });
    const src = barre(EMUR), tB = texBois(scene, 'houx', veines(512, 256, [214, 188, 142], [250, 234, 200], { onde: 0.8, cernes: 6, force: 0.6, pores: 0.3 })); src.material = table.pbr('houx', '#fff6e2', 0, 0.34, tB); src.isVisible = false; src.receiveShadows = true; src.isPickable = false;
    for (const c of [0, 1]) for (let i = 0; i < 10; i++) { const m = src.createInstance('barriere'); m.parent = root; m.isPickable = false; table.sg.addShadowCaster(m); this.B.push(this.objet('mur', c, m, i)); }
    const ghost = (n, col, a) => { const m = barre(EMUR * 1.12); m.name = n; m.scaling.y = 1.04; m.material = table.lum(n, col, a); m.parent = root; m.setEnabled(false); return m; }; this.fant = ghost('fantomeC', COL.mint, 0.72); this.non = ghost('refusC', '#e2342b', 0.78); this.souffle = ghost('souffleC', '#7fd6a2', 0.85); this.trace = ghost('traceC', '#f2c75c', 0.42); this.trace.scaling.set(1.03, 1.03, 1.25);
    root.setEnabled(false);
  },
  objet: (type, camp, m, rang) => ({ type, camp, m, rang, coup: 0, x: 0, y: 0, z: 0, ry: 0, q: [], tenu: '', leve: 0, noir: camp }),
  lettres() { if (this.T) this.T.forEach((t, i) => { this.dessin(!!i)(t.getContext(), 2048); t.update(); }); },
  orienter() { if (this.mat) this.mat.albedoTexture = this.T[partie.camp]; },
  visible(on) { const d = scene.getMeshByName('dessus'); if (d) d.setEnabled(!on); if (this.root) this.root.setEnabled(on); },
  montrer(t) { t.m.position.set(t.x, t.y + t.leve, t.z); t.m.rotation.y = t.ry; },
  monde: t => V(t.x, t.y, t.z),

  /* ---------- cases, rainures, réserves ---------- */
  centre: s => [(s % 9 - 4) * PC9 * sens(), (4 - (s / 9 | 0)) * PC9 * sens()],
  fente(m) { const i = m % 100; return { x: ((i & 7) - 3.5) * PC9 * sens(), z: (3.5 - (i >> 3)) * PC9 * sens(), ry: m >= 200 ? Math.PI / 2 : 0 }; },
  caseDe(x, z) { const f = Math.round(x * sens() / PC9 + 4), r = Math.round(4 - z * sens() / PC9); return f < 0 || f > 8 || r < 0 || r > 8 ? -1 : r * 9 + f; },
  reserve(t) { const s = t.camp === partie.camp ? 1 : -1; return { x: s * (t.rang % 5 - 2) * 0.0975, y: 0, z: s * (t.rang < 5 ? 0.268 : 0.290), ry: 0 }; },
  place(t) { if (t.type === 'pion') { const [x, z] = this.centre(partie.j.p[t.camp]); return { x, y: EPA, z, ry: 0 }; } return t.coup ? { ...this.fente(t.coup), y: EPA - FOND } : this.reserve(t); },
  // rainure la plus proche d'un point ; `force` : couchée 100, debout 200 (au casque, la main donne le sens)
  rainure(x, z, avant = 0, force = 0) {
    if (Math.abs(x) > BORDC + 0.012 || Math.abs(z) > BORDC + 0.012) return 0; const u = x * sens() / PC9 + 3.5, w = 3.5 - z * sens() / PC9, c = clamp(Math.round(u), 0, 7), r = clamp(Math.round(w), 0, 7), du = u - c, dw = w - r, j = partie.j, a = Math.abs(du) - Math.abs(dw) + (avant ? avant < 200 ? 0.10 : -0.10 : 0), couche = force ? force === 100 : a >= 0; let m = (couche ? 100 : 200) + r * 8 + c;
    if (j.libre(m)) return m; const C = couche ? clamp(c + (du < 0 ? -1 : 1), 0, 7) : c, R = couche ? r : clamp(r + (dw < 0 ? -1 : 1), 0, 7), n = (couche ? 100 : 200) + R * 8 + C; return n !== m && Math.abs(couche ? du : dw) > 0.12 && j.libre(n) ? n : m; // place prise : on glisse à côté, dans la même rainure
  },
  prochaine(camp) { let b = null; for (const t of this.B) if (t.camp === camp && !t.coup && !(t.tenu && t.tenu !== 'moi') && (!b || t.rang > b.rang)) b = t; return b; },

  /* ---------- les objets suivent la position ---------- */
  caler(t) { t.q = []; t.tenu = ''; t.leve = 0; Object.assign(t, this.place(t)); this.montrer(t); },
  aller(t, o = {}) { const p = this.place(t), L = Math.hypot(t.x - p.x, t.z - p.z), dr = Math.atan2(Math.sin(p.ry - t.ry), Math.cos(p.ry - t.ry)); if (t.type === 'mur') t.ry = p.ry - (Math.abs(dr) > Math.PI / 2 ? dr - Math.sign(dr) * Math.PI : dr); if (L < 1e-4 && Math.abs(t.y - p.y) < 1e-4 && !t.q.length) return this.caler(t); t.tenu = ''; t.leve = 0;
    t.q = t.coup ? [...(L > 0.004 ? [{ ...p, y: EPA + 0.016, d: 0.18 + L * 0.9, h: 0.05, delai: o.delai || 0 }] : []), { ...p, d: 0.11, fin: () => { if (state !== 'accueil') { snd.pose(this.monde(t), 1.35, 0.9); if (!o.sourd) pulseAll(0.3, 24); } } }] : [{ ...p, d: t.type === 'pion' ? 0.18 + L * 1.2 : 0.34 + L * 0.4, h: L < 0.012 ? 0 : t.type === 'pion' ? L > PC9 * 1.2 ? 0.075 : 0.016 : 0.05, delai: o.delai || 0, fin: () => { if (state !== 'accueil') snd.pose(this.monde(t), t.type === 'pion' ? 0.85 : 1.1, t.type === 'pion' ? 0.9 : 0.4); } }]; },
  ranger(direct) {
    if (!this.root) return; const j = partie.j, but = [new Set(), new Set()]; for (const p of j.pile) if (p.m >= 100) but[p.c].add(p.m); this.fete = 0;
    for (const t of this.B) if (t.coup) { if (but[t.camp].has(t.coup)) but[t.camp].delete(t.coup); else { t.coup = 0; const o = new Set(this.B.filter(q => q !== t && q.camp === t.camp && !q.coup).map(q => q.rang)); let i = 0; while (o.has(i)) i++; t.rang = i; } }
    for (const c of [0, 1]) for (const m of but[c]) { const t = this.B.find(q => q.camp === c && !q.coup && q.tenu) || this.prochaine(c); if (!t) continue; if (t === this.main) this.main = null; t.coup = m; }
    if (direct) { this.main = null; this.orienter(); for (const t of [...this.P, ...this.B]) this.caler(t); table.ombrer(true); return; }
    for (const t of [...this.P, ...this.B]) { if (t === this.main && !t.coup && t.tenu) continue; const p = this.place(t); if (Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z) > 1e-4 && !(t.q.length && Math.hypot(t.q[t.q.length - 1].x - p.x, t.q[t.q.length - 1].z - p.z) < 1e-4)) this.aller(t); }
  },

  /* ---------- jouer ---------- */
  aMoi() { return state === 'jeu' && partie.etat === 'jeu' && partie.j.trait === acteur() && !Loc.att && !Loc.vir && !gants.occupe && !choix && !partie.j.fin() && (!net.on || net.live); },
  valider(m, v) {
    const P = partie, j = P.j, c = j.trait, mien = c === P.camp, uci = j.ecrire(m), san = j.noter(m), avant = j.reste(c ^ 1); if (v && v.camp === c && !v.tenu) v.tenu = 'moi'; for (const t of this.B) if (t !== v && t.camp === c && t.tenu) { t.tenu = ''; this.aller(t); }
    j.jouer(m); P.coups.push(uci); P.san.push(san); if (P.base) P.t[c] += P.inc; if (this.main && this.main !== v) this.lacher(); this.main = null; this.m = this.faux = 0; this.cible = 0; conseilCase = null; if (v) v.tenu = m < 100 ? '' : v.tenu; this.ranger(false); if (state === 'accueil') return; if (net.on && mien) net.tell({ k: 'coup', c: uci, n: P.coups.length, t: P.t[c] });
    const t = m < 100 ? this.P[c] : this.B.find(q => q.coup === m), d = t ? t.q.reduce((s, e) => s + e.d + (e.delai || 0), 0) : 0, f = j.fin(), gene = m >= 100 ? j.reste(c ^ 1) - avant : 0; marquer(); sauver(); drawDom(); boardDirty = true;
    setTimeout(() => { if (P.j !== j || P.etat !== 'jeu') return; if (f) return finir(f, f === 'arrive' ? c : -1); marquer(); if (gene > 1) { const r = replique(mien ? 'perte' : 'mur', 0.45); if (r) say(who(), r, 1.9, EMAIL.creme); } if (m >= 100 && !j.r[c] && !net.on) say(P.local ? lesCamp(c) + ' n’ont plus de barrière' : mien ? 'C’était ta dernière barrière' : who() + ' n’a plus de barrière', '', 2, mien || P.local ? COL.rose : COL.mint); if (P.local === 'passe') Loc.passer(380); }, d * 1000 + 40);
    if (!f && !net.on && j.trait !== P.camp) penser();
  },
  prendre(t, qui = 'moi') { t.q = []; t.leve = 0; t.tenu = qui; this.main = t; this.m = this.faux = 0; conseilCase = null; this.vise.x = t.x; this.vise.y = t.y; this.vise.z = t.z; this.vise.ry = t.ry; snd.leve(this.monde(t)); marquer(); },
  lacher() { const t = this.main; this.main = null; this.m = this.faux = 0; this.cible = 0; this.id = null; if (t) { t.tenu = ''; this.aller(t); } },
  // l'objet tenu est au-dessus de (x, z) : où irait-il ?
  suivre(x, z, h, force) {
    const t = this.main, j = partie.j; if (!t) return false; const m0 = this.m, f0 = this.faux; this.m = this.faux = 0;
    if (t.type === 'pion') { const s = this.caseDe(x, z); if (s >= 0 && j.legal(s + 1)) this.m = s + 1; }
    else { const m = this.rainure(x, z, m0 || f0, force); if (m) { if (m === m0) this.m = m; else if (m === f0) this.faux = m; else { const r = j.refus(m); if (r) { this.faux = m; this.raison = r; } else this.m = m; } } }
    const w = this.vise, m = this.m; if (t.type === 'mur' && m) { const p = this.fente(m); w.x = p.x; w.z = p.z; w.y = EPA + 0.011; w.ry = p.ry; } else { w.x = x; w.z = z; w.y = h; if (t.type === 'mur' && this.faux) w.ry = this.faux >= 200 ? Math.PI / 2 : 0; } if (this.m === m0 && this.faux === f0) return false; marquer(); return !!this.m;
  },
  poser() { // rend vrai si le coup est joué
    const t = this.main, m = this.m; if (!t) return false; if (m && this.aMoi()) { this.main = null; this.id = null; vibre(14); this.valider(m, t); return true; }
    if (this.faux && t.type === 'mur') { pulseAll(0.2, 50); if (this.raison === 'ferme') say('Impossible ici', 'il faut laisser un passage à chacun', 2.2, COL.rose); else say('Place déjà prise', '', 1.4, COL.rose); } this.lacher(); marquer(); return false;
  },
  sansBarriere() { say('Plus de barrière', 'avance ton pion', 1.8, COL.rose); snd.tick(false); },

  /* ---------- écran : doigt et souris ---------- */
  sousDoigt(x, y) { const [o, d] = rayEcran(x, y), t = (EPA - o.y) / d.y; if (!(d.y < -1e-3 && t > 0)) return null; const b = (0.012 - o.y) / d.y; return { x: o.x + d.x * t, z: o.z + d.z * t, rx: o.x + d.x * b, rz: o.z + d.z * b }; },
  surReserve(g) { const s = acteur() === partie.camp ? 1 : -1; return g.rz * s > 0.2505 && g.rz * s < 0.345 && Math.abs(g.rx) < 0.275; },
  surPion(x, y, c) { const [o, d] = rayEcran(x, y), t = this.P[c], n = d.x * d.x + d.z * d.z; if (n > 1e-5) { const k = ((t.x - o.x) * d.x + (t.z - o.z) * d.z) / n, h = o.y + d.y * k - EPA; if (Math.hypot(o.x + d.x * k - t.x, o.z + d.z * k - t.z) < 0.017 && h > -0.004 && h < HPION + 0.004) return true; } const g = this.sousDoigt(x, y); return !!g && this.caseDe(g.x, g.z) === partie.j.p[c]; },
  pointer(e) { const g = this.sousDoigt(e.clientX, e.clientY - (e.pointerType === 'touch' ? aPlat() && acteur() ? -46 : 46 : 0)); if (g && this.suivre(clamp(g.x, -0.32, 0.32), clamp(g.z, -0.31, 0.31), EPA + (this.main.type === 'pion' ? 0.026 : 0.020))) vibre(6); },
  survol(e) { // souris au-dessus d'une rainure : la barrière s'y dessine, un clic la pose
    const g = this.aMoi() && this.sousDoigt(e.clientX, e.clientY); let m = 0; if (g && partie.j.r[acteur()] && Math.abs(g.x) < BORDC && Math.abs(g.z) < BORDC && !this.surPion(e.clientX, e.clientY, acteur())) { const u = g.x * sens() / PC9 + 3.5, w = 3.5 - g.z * sens() / PC9, a = Math.min(Math.abs(u - clamp(Math.round(u), 0, 7)), Math.abs(w - clamp(Math.round(w), 0, 7))) * PC9; if (a < RAIN * 0.62) { m = this.rainure(g.x, g.z, this.m); if (m && partie.j.refus(m)) m = 0; } }
    canvas.style.cursor = g && (m || this.surReserve(g) && partie.j.r[acteur()] || this.surPion(e.clientX, e.clientY, acteur()) || partie.j.legal(this.caseDe(g.x, g.z) + 1)) ? 'pointer' : ''; if (m !== this.m) { this.m = m; marquer(); } return m;
  },
  doigt(e, k) {
    if (Fin.on && k === 'bas' && state === 'jeu') { clearTimeout(finir.h); return toMenu(); } if (k === 'sort') { if (this.id === null && this.m && !this.main) { this.m = 0; marquer(); } return; }
    if (zoomable()) {
      if (k === 'bas') { doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { canvas.setPointerCapture(e.pointerId); } catch (_) { } if (doigts.size === 2) { if (this.main) this.lacher(); this.id = null; this.cible = 0; balade = null; marquer(); poserCam(); const m = milieu(); pince = { d: m.d, z: zoom.z, G: solSous(m.x, m.y) }; } if (doigts.size > 1) return; }
      else if (k === 'bouge') { const w = doigts.get(e.pointerId); if (w) { w.x = e.clientX; w.y = e.clientY; } if (pince) { if (doigts.size === 2) { const m = milieu(); zoomer(m.x, m.y, pince.z * m.d / pince.d, pince.G); } return; } if (balade && balade.id === e.pointerId && this.id === null) { if (balade.on || Math.hypot(e.clientX - flat.x, e.clientY - flat.y) > 8) { balade.on = true; this.cible = 0; accrocher(e.clientX, e.clientY, balade.G); } return; } }
    }
    if ((k === 'haut' || k === 'annule') && doigts.delete(e.pointerId) && pince) { if (!doigts.size) pince = null; return; }
    if (state !== 'jeu' || choix) { if (k === 'bas') { flat.x = e.clientX; flat.y = e.clientY; if (zoom.z > 1.03) balade = { id: e.pointerId, G: solSous(e.clientX, e.clientY) }; } else if (k !== 'bouge') balade = null; return; }
    if (k === 'bas') {
      flat.x = e.clientX; flat.y = e.clientY; this.cible = 0; const c = acteur(), g = this.sousDoigt(e.clientX, e.clientY), promener = () => { if (zoom.z > 1.03) balade = { id: e.pointerId, G: solSous(e.clientX, e.clientY) }; }; if (!g || !this.aMoi() || this.main) return promener();
      if (e.pointerType === 'mouse') { const m = this.survol(e); if (m) { this.cible = m; return; } } this.m = 0;
      if (this.surPion(e.clientX, e.clientY, c)) { this.id = e.pointerId; this.deja = this.P[c]; vibre(8); return; }
      const s = this.caseDe(g.x, g.z); if (s >= 0 && partie.j.legal(s + 1)) { this.cible = s + 1; return promener(); }
      if (this.surReserve(g)) { const t = this.prochaine(c); if (!t) return this.sansBarriere(); this.id = e.pointerId; this.deja = t; vibre(8); return; } promener();
    } else if (k === 'bouge') {
      if (this.id === e.pointerId) { if (this.deja) { if (Math.hypot(e.clientX - flat.x, e.clientY - flat.y) < 7) return; const t = this.deja; this.deja = null; if (!this.aMoi()) { this.id = null; return; } this.prendre(t); } if (this.main) this.pointer(e); }
      else if (this.id === null && e.pointerType === 'mouse' && !e.buttons) this.survol(e);
    } else {
      if (this.id === e.pointerId) { this.id = null; const d = this.deja; this.deja = null; if (this.main) k === 'haut' ? this.poser() : this.lacher(); else if (d && k === 'haut') { if (d.type === 'mur') astuce('Fais glisser la barrière jusqu’à une rainure du plateau.'); else if (cfg.aide < 2) snd.leve(this.monde(d)); } balade = null; return; }
      const b = balade; balade = null; if (b && b.on) return; const m = this.cible; this.cible = 0; if (m && k === 'haut' && this.aMoi() && partie.j.legal(m) && Math.hypot(e.clientX - flat.x, e.clientY - flat.y) < 16) { this.m = 0; vibre(10); this.valider(m); }
    }
  },

  /* ---------- le gant de l'adversaire ---------- */
  gant(m) {
    const c = partie.j.trait, mur = m >= 100, t = mur ? this.prochaine(c) : this.P[c], H = mur ? HMUR - 0.006 : HPION - 0.009, P = []; if (!t) return this.valider(m); const but = mur ? this.fente(m) : (([x, z]) => ({ x, z, ry: 0 }))(this.centre(m - 1)), r0 = t.ry, L = Math.hypot(but.x - t.x, but.z - t.z), bas = mur ? EPA - FOND : EPA, suit = p => { if (t.tenu !== 'gant') return; t.x = p.x; t.y = p.y - H; t.z = p.z; };
    P.push({ x: t.x, y: t.y + H + 0.05, z: t.z, d: 0.42, arc: 0.03 }, { x: t.x, y: t.y + H, z: t.z, d: 0.15, fait: () => { if (partie.etat !== 'jeu') return gants.arreter(); t.q = []; t.tenu = 'gant'; snd.leve(this.monde(t)); } });
    P.push({ x: but.x, y: bas + H + (mur ? 0.024 : 0.004), z: but.z, d: 0.40 + L * 0.9, arc: mur ? 0.05 : L > PC9 * 1.2 ? 0.07 : 0.022, suit: (p, k) => { suit(p); if (t.tenu === 'gant') t.ry = r0 + (but.ry - r0) * lisse(0.1, 0.8, k); } }, { x: but.x, y: bas + H, z: but.z, d: cfg.style === 'mado' ? 0.26 : 0.15, suit, fait: () => { if (partie.etat !== 'jeu' || t.tenu !== 'gant') return; snd.pose(this.monde(t), mur ? 1.35 : 0.85, 0.95); t.tenu = mur ? 'gant' : ''; this.valider(m, t); if (mur) this.caler(t); } });
    if (table.pend.isEnabled(false)) { const q = V3.TransformCoordinates(new V3(0.044, 0.114, 0), table.pend.computeWorldMatrix(true)), i = V3.TransformCoordinates(q, table.top.getWorldMatrix().clone().invert()); P.push({ x: i.x, y: i.y + 0.035, z: i.z, d: 0.34, arc: 0.05 }, { x: i.x, y: i.y, z: i.z, d: 0.09, fait: () => snd.clac(V(i.x, i.y, i.z)) }); } else P.push({ x: but.x + 0.01, y: EPA + H + 0.06, z: but.z - 0.03, d: 0.14 }); P.push({ x: 0.10, y: 0.20, z: -0.62, d: 0.42 }); gants.geste(P);
  },

  /* ---------- casque : la main prend le pion ou une barrière, et tourne la barrière avec le poignet ---------- */
  sensMain(h) { // la barrière suit la rotation de la main depuis la prise
    const q = h.rq.multiply(Q4.Inverse(h.q0)), a = table.root.rotation.y, v = new V3(Math.cos(a), 0, -Math.sin(a)); v.applyRotationQuaternionInPlace(q); versPlateau(v, _d, true); const l = Math.hypot(_d.x, _d.z); if (l > 0.35) h.ry = Math.atan2(-_d.z, _d.x) + (h.quart ? Math.PI / 2 : 0); const s = Math.abs(Math.sin(h.ry)); h.debout = h.debout ? s > 0.60 : s > 0.80; return h.debout ? 200 : 100;
  },
  tenir(h, dt) {
    const l = versPlateau(h.bout, h.l), moi = this.aMoi(), sol = () => { if (!h.ray0) return null; versPlateau(h.ro, _o); versPlateau(h.rd, _d, true); const t = (EPA - _o.y) / _d.y; return _d.y < -1e-3 && t > 0 && t < 4 ? { x: _o.x + _d.x * t, z: _o.z + _d.z * t, t } : null; }; h.halo.isVisible = h.ray.isVisible = false;
    if (h.v) {
      const t = h.v; if (t.tenu !== 'moi' || this.main !== t) { h.v = null; return; } if (!h.sq) { h.v = null; pulse(h, 0.35, 16); this.poser(); return; } if (h.aDown && t.type === 'mur') { h.quart = !h.quart; pulse(h, 0.25, 12); }
      if (h.loin) { const g = sol(); if (g) { if (this.suivre(clamp(g.x, -0.45, 0.45), clamp(g.z, -0.32, 0.32), EPA + 0.03, h.quart ? (this.m || this.faux) >= 200 ? 100 : 200 : 0)) pulse(h, 0.2, 12); h.quart = false; rayon(h, g.t); } return; }
      const f = t.type === 'mur' ? this.sensMain(h) : 0, y = l.y - (t.type === 'mur' ? HMUR - 0.008 : HPION - 0.010); if (l.y < EPA + 0.115) { if (this.suivre(l.x, l.z, Math.max(y, Math.abs(l.x) < 0.25 && Math.abs(l.z) < 0.25 ? EPA : 0), f)) pulse(h, 0.22, 12); } else { if (this.m || this.faux) { this.m = this.faux = 0; marquer(); } this.vise.x = l.x; this.vise.y = y; this.vise.z = l.z; } if (t.type === 'mur' && !this.m) this.vise.ry = h.ry; return;
    }
    if (viserPause(h)) return; let best = null, loin = false; const pres = Math.abs(l.x) < 0.32 && Math.abs(l.z) < 0.35 && l.y < 0.24;
    if (moi && !hands.some(o => o.v)) {
      const c = partie.camp, p = this.P[c]; if (pres) { let d = Math.hypot(l.x - p.x, l.z - p.z) < 0.040 && l.y < EPA + HPION + 0.05 ? Math.hypot(l.x - p.x, l.z - p.z) : 1; if (d < 1) best = p; if (l.y < 0.085) for (const t of this.B) if (t.camp === c && !t.coup && !t.q.length) { const q = Math.hypot(Math.max(0, Math.abs(l.x - t.x) - 0.038), l.z - t.z) - (h.near === t ? 0.004 : 0); if (q < Math.min(d, 0.030)) { d = q; best = t; } } }
      else { const g = sol(); if (g) { const n = _d.x * _d.x + _d.z * _d.z, k = ((p.x - _o.x) * _d.x + (p.z - _o.z) * _d.z) / (n || 1), y = _o.y + _d.y * k; if (Math.hypot(_o.x + _d.x * k - p.x, _o.z + _d.z * k - p.z) < 0.022 && y > EPA - 0.004 && y < EPA + HPION + 0.006 || this.caseDe(g.x, g.z) === partie.j.p[c]) best = p; else { const b = (0.012 - _o.y) / _d.y, z = _o.z + _d.z * b; if (z > 0.2505 && z < 0.33 && Math.abs(_o.x + _d.x * b) < 0.26) best = this.prochaine(c); } loin = !!best; } }
    }
    if (!pres) { const g = sol(); if (g && Math.abs(g.x) < 0.55 && Math.abs(g.z) < 0.4) rayon(h, g.t); }
    if (best !== h.near) { if (best) pulse(h, 0.10, 8); const n = h.near; if (n && n.type && 'leve' in n && !n.tenu) { n.leve = 0; if (!n.q.length) this.montrer(n); } h.near = best; } if (!best) return; if (!best.q.length) { best.leve = 0.006; this.montrer(best); }
    if (h.sqDown) { h.q0 = h.rq.clone(); h.ry = best.ry; h.debout = h.quart = false; this.prendre(best); h.v = best; h.loin = loin; h.near = null; pulse(h, 0.45, 18); }
  },
  // à deux : ce que mon ami tient bouge chez moi
  tenue() { const t = this.main; return t && t.tenu === 'moi' ? [t.type === 'pion' ? 0 : Math.abs(Math.sin(t.ry)) > 0.7 ? 2 : 1, t.x, t.y, t.z] : null; },
  ami(q, dt) {
    const P = partie, c = P.camp ^ 1, vif = q && P.etat === 'jeu' && P.j.trait === c && !P.j.fin(), w = vif ? q[0] ? this.B.find(t => t.tenu === 'ami') || this.prochaine(c) : this.P[c] : null; for (const t of [...this.P, ...this.B]) if (t.tenu === 'ami' && t !== w) { t.tenu = ''; if (!t.coup) this.aller(t); } if (!w || w.coup) return; w.q = []; w.tenu = 'ami'; const k = 1 - Math.exp(-dt * 20); w.x += (-num(q[1], -1, 1) - w.x) * k; w.y += (num(q[2], -0.5, 1) - w.y) * k; w.z += (-num(q[3], -1, 1) - w.z) * k; w.ry += ((q[0] === 2 ? Math.PI / 2 : 0) - w.ry) * k; this.montrer(w);
  },

  /* ---------- mouvement ---------- */
  animer(dt) {
    Loc.maj(dt); let bouge = gants.occupe; for (const L of [this.P, this.B]) for (const t of L) {
      if (t.fin) { bouge = true; continue; } if (t.tenu) { bouge = true; if (t.tenu === 'moi') { const k = 1 - Math.exp(-dt * (xrOn ? 38 : 24)), w = this.vise; t.x += (w.x - t.x) * k; t.y += (w.y - t.y) * k; t.z += (w.z - t.z) * k; let d = Math.atan2(Math.sin(w.ry - t.ry), Math.cos(w.ry - t.ry)); if (t.type === 'mur' && Math.abs(d) > Math.PI / 2) d -= Math.sign(d) * Math.PI; t.ry += d * (1 - Math.exp(-dt * 18)); } this.montrer(t); continue; }
      const e = t.q[0]; if (!e) continue; bouge = true; if (e.delai > 0) { e.delai -= dt; continue; } if (!e.o) { e.o = 1; e.t = 0; Object.assign(e, { x0: t.x, y0: t.y, z0: t.z, r0: t.ry }); } e.t += dt; const k = clamp(e.t / e.d, 0, 1), u = k * k * (3 - 2 * k); t.x = e.x0 + (e.x - e.x0) * u; t.y = e.y0 + (e.y - e.y0) * u + (e.h || 0) * Math.sin(Math.PI * k); t.z = e.z0 + (e.z - e.z0) * u; t.ry = e.r0 + (e.ry - e.r0) * u; if (k >= 1) { t.q.shift(); e.fin && e.fin(); } this.montrer(t);
    }
    if (this.fete) { const p = this.P[partie.gagnant]; this.fete += dt; bouge = true; if (!p || this.fete > 2.6 || partie.etat !== 'fini') { this.fete = 0; if (p) { p.leve = 0; this.montrer(p); } } else { p.leve = 0.030 * Math.abs(Math.sin(this.fete * 6)) * Math.exp(-this.fete * 0.7); this.montrer(p); } }
    table.ombrer(bouge || state === 'placement');
  },
  marquer() {
    if (!this.root) return; for (const g of [this.fant, this.non, this.souffle, this.trace]) g.setEnabled(false); if (Fin.on || !chicane() || !['jeu', 'revue', 'menu'].includes(state)) return; const K = table.marques, j = partie.j, sur = (m, s) => { const [x, z] = this.centre(s); m.position.x = x; m.position.z = z; m.setEnabled(true); }, mur = (g, m) => { const p = this.fente(m); g.position.set(p.x, EPA - FOND + 0.0003, p.z); g.rotation.y = p.ry; g.setEnabled(true); };
    const d = j.pile[j.pile.length - 1]; if (cfg.aide > 0 && d) { if (d.m < 100) { sur(K.dernier[0], d.de); sur(K.dernier[1], d.m - 1); } else { const t = this.B.find(q => q.coup === d.m); if (t && !t.q.length && !t.tenu) mur(this.trace, d.m); } }
    if (conseilCase) { if (conseilCase[0] < 100) sur(K.conseil[0], conseilCase[0] - 1); else mur(this.souffle, conseilCase[0]); } if (state !== 'jeu' || partie.etat !== 'jeu') return; const t = this.main;
    if (this.m >= 100) mur(this.fant, this.m); else if (this.m) sur(K.choix[1], this.m - 1); if (this.faux) mur(this.non, this.faux);
    if (cfg.aide > 1 && j.trait === acteur() && (partie.local || !net.on || net.live) && !(t && t.type === 'mur') && !j.fin()) j.pas().slice(0, 8).forEach((s, i) => { if (s + 1 !== this.m) sur(K.point[i], s); });
  },
  finir(raison) { this.lacher(); for (const t of [...this.P, ...this.B]) if (t.tenu) { t.tenu = ''; this.aller(t); } if (raison !== 'arrive') return; this.fete = 1e-3; const p = this.P[partie.gagnant]; if (CALME.matches) { this.fete = 0; return; } let n = 12; for (const e of table.etoiles) { if (n <= 0) break; if (e.t < e.d) continue; n--; const a = Math.random() * 6.283, q = 0.10 + Math.random() * 0.14; Object.assign(e, { t: 0, d: 0.7 + Math.random() * 0.4, x: p.x, y: EPA + 0.05, z: p.z, vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: 0.34 + Math.random() * 0.35, r: Math.random() * 6 }); } },
};
const DEMOC = 'e2 e8 e3 e7 e4 e6 e2h d6 c2h d5 a2h e5 f3v e4h e5v c5h e6h a5h b5v e6 f7v d6 h2h d7 g6h e7 d4 e8 d5 f8 e5 f9 e6 g9 d6 g8 d7 d7h c7 b7h b7 h8 a7 i8 b7 i7 a7 i6 b7 a6v c7 i5 d7 i4 e7 h4 f7 h3 f8 e8h e8 g3 d8 c8h c8 g2 b8 g1'.split(' ');
