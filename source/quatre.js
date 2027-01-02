/* ============================================================
   QUATRE À LA SUITE : les jetons, la main du joueur, le gant,
   la vue. La partie elle-même (tours, pendule, relecture, à deux)
   est celle de jeu.js, partagée avec les échecs.
   ============================================================ */
const M4 = MOTEUR4(), { Quatre } = M4, quatre = () => cfg.jeu === 'quatre', echecs = () => cfg.jeu === 'echecs', nomJeu = () => ({ echecs: 'Échecs', dames: 'Dames', quatre: 'Quatre à la suite', chicane: 'Chicane' })[cfg.jeu];
const neuf = coups => quatre() ? new Quatre(coups, partie.camp) : chicane() ? new Chicane(coups) : dames() ? new Dames(coups) : new Jeu(coups), CLE = () => partie.local ? Loc.cle() : cfg.jeu + '-partie';
const permis = m => quatre() ? m !== null && m !== undefined : !!m, gagnee = f => f === 'mat' || f === 'aligne' || f === 'bloque' || f === 'arrive'; // colonne 0 est un vrai coup
const YHAUT = HAUT4 + RJ + 0.013; // jeton suspendu au-dessus de la fente
const REPLIQUES4 = {
  neutre: { bloque: ['Bouché, désolé', 'Je t’ai vu venir'], perce: ['Ah, tu m’as bouché', 'Bien vu'], gagne: ['Une autre ?'], perd: ['Belle partie, je t’offre un café'] },
  gege: { bloque: ['Pas de ça chez moi !', 'Et hop, bouchon !'], perce: ['M’en fiche, j’en ai d’autres'], gagne: ['Quatre ! Et vlan'], perd: ['J’ai tout donné'] },
  mado: { bloque: ['Je t’attendais là', 'Non non non, mon petit'], perce: ['Tiens, il suit'], gagne: ['Rien ne presse, tu vois'], perd: ['Bien joué, petit'] },
  nino: { bloque: ['Trop visible', 'Tu croyais quoi ?'], perce: ['C’était un leurre. Presque'], gagne: ['Tout en finesse'], perd: ['Pas mal du tout'] },
};
const Qu = {
  G: null, J: [], main: null, col: -1, vise: { x: 0, y: 0, z: 0 }, fete: null, film: null, id: null, vide: 0, entree: null,
  bati() {
    if (this.G) return; this.G = buildGrille(scene, table); this.peau = cfg.pieces;
    for (const camp of [0, 1]) for (let i = 0; i < 21; i++) this.J.push({ camp, m: this.G.nouveau(camp, this.peau), cell: -1, rang: i, x: 0, y: 0, z: 0, ry: Math.PI / 2, rx: 0, rz: 0, q: [], tenu: '', v: 0, vr: 0, ech: 1, leve: 0 });
  },
  habiller() { if (!this.G || this.peau === cfg.pieces) return; this.peau = cfg.pieces; for (const t of this.J) { this.G.jeter(t.m); t.m = this.G.nouveau(t.camp, this.peau); this.montrer(t); } table.ombrer(true); },
  animaux: () => cfg.pieces === 'animaux',
  cx: c => celX(c) * sens(),
  rail(t) { const s = t.camp === partie.camp ? 1 : -1; return { x: s * (t.rang - 10) * RAIL.pas, y: RAIL.y, z: s * RAIL.z, ry: Math.PI / 2 }; },
  net: false, // sur un écran : pas de porte-jetons ni de décor, seulement la grille
  montrer(t) { const on = !(this.net && t.cell < 0 && !t.tenu && !t.q.length); if (t.m.isEnabled() !== on) t.m.setEnabled(on); t.m.position.set(t.x, t.y + t.leve, t.z); t.m.rotation.set(t.rx, t.ry, t.rz); t.m.scaling.setAll(t.ech); },
  monde: t => V(t.x, t.y, t.z),
  prochain(camp) { let b = null; for (const t of this.J) if (t.camp === camp && t.cell < 0 && !(t.tenu && t.tenu !== 'moi') && !t.q.length && (!b || t.rang > b.rang)) b = t; return b || this.J.find(t => t.camp === camp && t.cell < 0) || null; },
  caler(t) { t.q = []; t.tenu = ''; t.v = 0; t.rx = t.rz = 0; t.ech = 1; t.leve = 0; if (t.cell >= 0) { t.x = this.cx(t.cell % 7); t.y = celY(t.cell / 7 | 0); t.z = 0; t.ry = 0; } else Object.assign(t, this.rail(t)); this.montrer(t); },
  auRail(t, delai = 0) { const r = this.rail(t); t.tenu = ''; if (Math.hypot(t.x - r.x, t.y - r.y, t.z - r.z) < 1e-3 && !t.q.length) return this.caler(t); t.q = [...(t.y < HAUT4 && Math.abs(t.z) < 0.02 && t.cell < 0 && t.sortie ? [{ x: t.x, y: YHAUT, z: 0, ry: 0, d: 0.10 + (YHAUT - t.y) * 0.9, delai }] : []), { ...r, d: 0.42, h: 0.05, delai: t.sortie ? 0 : delai, fin: () => snd.jeton(this.monde(t), 0.25) }]; t.sortie = false; },
  // remet chaque jeton à sa place d'après la position ; ceux qui manquent quittent le porte-jetons
  ranger(direct) {
    const pile = partie.j.pile, but = new Map(pile.map((p, i) => [p.s, i & 1])), pris = new Set(), sortis = []; this.fete = null; this.eteindre();
    for (const t of this.J) { if (t.cell >= 0) { if (but.get(t.cell) === t.camp && !pris.has(t.cell)) pris.add(t.cell); else { t.cell = -1; t.sortie = true; sortis.push(t); } } }
    for (const t of sortis) { t.rang = -1; const o = new Set(this.J.filter(q => q !== t && q.camp === t.camp && q.cell < 0).map(q => q.rang)); let i = 0; while (o.has(i)) i++; t.rang = i; }
    let n = 0; pile.forEach((p, i) => {
      if (pris.has(p.s)) return; const camp = i & 1, t = this.J.find(q => q.camp === camp && q.cell < 0 && q.tenu) || this.prochain(camp); if (!t) return; if (t === this.main) this.main = null; const haut = t.tenu && t.y > HAUT4 && Math.abs(t.x - this.cx(p.m)) < 0.02; t.cell = p.s; t.tenu = ''; t.leve = 0; t.sortie = false;
      const x = this.cx(p.m), y = celY(p.s / 7 | 0); t.q = [{ x, y: YHAUT, z: 0, ry: 0, d: haut ? 0.05 : 0.36, h: haut ? 0 : 0.10, delai: n * 0.16 }, { chute: true, x, y }]; t.vr = (Math.random() - 0.5) * 3; n++;
    });
    if (direct) { this.main = null; for (const t of this.J) this.caler(t); table.ombrer(true); return; }
    if (sortis.length > 1 && !pile.length) this.vider(sortis); else for (const t of sortis) this.auRail(t, 0);
    for (const t of this.J) if (t.cell < 0 && t !== this.main && !t.q.length && !sortis.includes(t)) this.auRail(t);
  },
  // on tire la barre : tout tombe sur le socle, roule, et retourne au porte-jetons
  vider(L) {
    this.vide = 1.9; for (const t of L) { const s = t.camp === partie.camp ? 1 : -1, r = this.rail(t), k = 0.18 + (t.y - GY) * 0.35 + Math.random() * 0.05; t.sortie = false; t.tenu = ''; t.vr = (Math.random() - 0.5) * 9; const y = 0.0155 + RJ * 0.5; t.q = [{ x: t.x, y: t.y, z: 0, ry: 0, d: 0.01, delai: k }, { chute: true, x: t.x, y, sourd: true, fuite: s }, { ...r, d: 0.34 + Math.random() * 0.12, h: 0.045 + Math.random() * 0.04, delai: Math.random() * 0.25, fin: () => { if (Math.random() < 0.5) snd.jeton(this.monde(t), 0.3); } }]; }
    if (state !== 'accueil') snd.vidage(V(GL / 2, GY, 0));
  },

  /* ---------- jouer ---------- */
  aMoi() { return state === 'jeu' && partie.etat === 'jeu' && partie.j.trait === acteur() && !Loc.att && !Loc.roule && !gants.occupe && !choix && this.vide <= 0 && !partie.j.fin() && (!net.on || net.live); },
  valider(m, v) {
    const P = partie, j = P.j, c = j.trait, mien = c === P.camp, uci = j.ecrire(m), san = j.noter(m), bouche = j.gagne(m, c ^ 1) && !j.gagne(m, c), rang = j.h[m]; if (v && v.camp === c && v.cell < 0) { for (const t of this.J) if (t !== v && t.camp === c && t.tenu) { t.tenu = ''; this.auRail(t); } if (!v.tenu) v.tenu = 'moi'; }
    j.jouer(m); P.coups.push(uci); P.san.push(san); if (P.base) P.t[c] += P.inc; this.viser(-1, true); conseilCase = null; this.ranger(false); if (state === 'accueil') { const f = j.fin(); if (f) setTimeout(() => { if (P.j === j && state === 'accueil') this.feter(); }, 900); return; }
    if (net.on && mien) net.tell({ k: 'coup', c: uci, n: P.coups.length, t: P.t[c] });
    const t = this.J.find(q => q.cell === rang * 7 + m), d = (t ? t.q.reduce((s, e) => s + (e.chute ? 0 : e.d + (e.delai || 0)), 0) : 0) + Math.sqrt(2 * (YHAUT - celY(rang)) / 7.5) + 0.04, f = j.fin(); if (P.local === 'face' && !f) Loc.rouler(d * 1000 + 280); marquer(); sauver(); drawDom(); boardDirty = true;
    setTimeout(() => { if (P.j !== j || P.etat !== 'jeu') return; if (f) return finir(f, f === 'aligne' ? c : -1); if (bouche) { const r = replique(mien ? 'perce' : 'bloque', 0.8); if (r) say(who(), r, 1.8, EMAIL.creme); } }, d * 1000);
    if (!f && !net.on && j.trait !== P.camp) penser();
  },
  // montre le jeton au-dessus d'une colonne ; -1 le repose
  viser(c, garder) {
    if (c === this.col) return; this.col = c; if (c >= 0) { if (!this.main) { const t = this.prochain(acteur()); if (!t) return; t.q = []; t.tenu = 'moi'; t.leve = 0; this.main = t; if (this.net) { t.x = this.cx(c); t.y = YHAUT + 0.012; t.z = 0; t.ry = t.rz = 0; t.ech = 0.35; } snd.leve(this.monde(t)); } this.vise.x = this.cx(c); this.vise.y = YHAUT; this.vise.z = 0; }
    else if (!garder) this.lacher(); marquer();
  },
  lacher() { const t = this.main; this.main = null; this.col = -1; this.id = null; if (t && t.cell < 0) { t.tenu = ''; this.auRail(t); } },
  jouer() { const c = this.col, t = this.main; if (c < 0 || !this.aMoi() || partie.j.h[c] > 5) { this.viser(-1); return false; } this.main = null; this.col = -1; this.id = null; vibre(14); this.valider(c, t); return true; },
  colonne(x, y) { return Math.abs(x) < GL / 2 + 0.03 && y > 0.012 && y < HAUT4 + 0.16 ? clamp(Math.round(x * sens() / PAS4 + 3), 0, 6) : -1; },
  sousDoigt(x, y) { const [o, d] = rayEcran(x, y), t = (ZP1 - o.z) / d.z; return t > 0 ? this.colonne(o.x + d.x * t, o.y + d.y * t) : -1; },
  doigt(e, k) { // écran : on glisse au-dessus des colonnes, on lâche ; deux doigts zooment et déplacent la vue
    if (zoomable() && !this.film) {
      if (k === 'bas') { doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (doigts.size === 2) { this.viser(-1); this.id = null; poserCam(); const m = milieu(); pince = { d: m.d, z: zoom.z, G: solSous(m.x, m.y) }; } if (doigts.size > 1) return; }
      else if (k === 'bouge') { const w = doigts.get(e.pointerId); if (w) { w.x = e.clientX; w.y = e.clientY; } if (pince) { if (doigts.size === 2) { const m = milieu(); zoomer(m.x, m.y, pince.z * m.d / pince.d, pince.G); } return; } }
    }
    if ((k === 'haut' || k === 'annule') && doigts.delete(e.pointerId) && pince) { if (!doigts.size) pince = null; return; }
    if (Fin.on && k === 'bas' && state === 'jeu') { clearTimeout(finir.h); this.finFilm(); return toMenu(); } if (this.film && k === 'bas') { this.film = null; document.body.classList.remove('film'); toMenu(); return; } if (state !== 'jeu' || choix) return; const libre = this.aMoi(), c = libre ? this.sousDoigt(e.clientX, e.clientY) : -1;
    if (k === 'bas') { if (!libre || this.id !== null) return; this.id = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch (_) { } this.pointer(c); }
    else if (k === 'bouge') { if (this.id === e.pointerId || (this.id === null && e.pointerType === 'mouse')) this.pointer(c); }
    else if (this.id === e.pointerId) { this.id = null; if (k === 'haut' && c >= 0) { this.pointer(c); this.jouer(); } else this.viser(-1); }
    else if (k === 'sort' && this.id === null) this.viser(-1);
  },
  pointer(c) { if (c === this.col) return; this.viser(c); if (c >= 0) vibre(6); },
  touche(e) { if (state !== 'jeu' || !this.aMoi()) return false; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const s = (e.key === 'ArrowLeft' ? -1 : 1) * sens(); this.viser(this.col < 0 ? 3 : clamp(this.col + s, 0, 6)); return true; } if ((e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') && this.col >= 0) { this.jouer(); return true; } return false; },
  gant(m) { // l'adversaire prend un jeton et le lâche
    const t = this.prochain(partie.camp ^ 1), x = this.cx(m), prise = RJ - 0.004, P = []; if (!t) return this.valider(m); P.push({ x: t.x, y: t.y + prise + 0.05, z: t.z, d: 0.42, arc: 0.03 }, { x: t.x, y: t.y + prise, z: t.z, d: 0.14, fait: () => { if (partie.etat !== 'jeu') return gants.arreter(); t.q = []; t.tenu = 'gant'; snd.leve(this.monde(t)); } });
    P.push({ x, y: YHAUT + 0.012 + prise, z: 0, d: 0.62 + Math.abs(x - t.x) * 0.6, arc: 0.03, suit: (p, k) => { if (t.tenu !== 'gant') return; t.x = p.x; t.y = p.y - prise; t.z = p.z; t.ry = Math.PI / 2 * (1 - lisse(0.1, 0.7, k)); } }, { x, y: YHAUT + prise, z: 0, d: 0.16 + (cfg.style === 'mado' ? 0.25 : 0), suit: p => { if (t.tenu !== 'gant') return; t.x = p.x; t.y = p.y - prise; t.z = p.z; t.ry = 0; }, fait: () => { if (partie.etat === 'jeu') this.valider(m, t); } });
    if (table.pend.isEnabled(false)) { const q = V3.TransformCoordinates(new V3(0.044, 0.114, 0), table.pend.computeWorldMatrix(true)), i = V3.TransformCoordinates(q, table.top.getWorldMatrix().clone().invert()); P.push({ x: x * 0.6 + 0.1, y: YHAUT + 0.06, z: -0.10, d: 0.22 }, { x: i.x, y: i.y + 0.035, z: i.z, d: 0.34, arc: 0.03 }, { x: i.x, y: i.y, z: i.z, d: 0.09, fait: () => snd.clac(V(i.x, i.y, i.z)) }); }
    else P.push({ x, y: YHAUT + 0.07, z: -0.02, d: 0.14 }); P.push({ x: 0.10, y: 0.26, z: -0.62, d: 0.42 }); gants.geste(P);
  },

  /* ---------- casque : on prend un jeton devant soi, on le lâche au-dessus d'une colonne ---------- */
  tenir(h, dt) {
    const l = versPlateau(h.bout, h.l), moi = this.aMoi(); h.halo.isVisible = h.ray.isVisible = false; if (h.ray0) { versPlateau(h.ro, _o); versPlateau(h.rd, _d, true); }
    const plan = h.ray0 && Math.abs(_d.z) > 1e-3 ? -_o.z / _d.z : -1, px = _o.x + _d.x * plan, py = _o.y + _d.y * plan;
    if (h.v) {
      const t = h.v; if (t.tenu !== 'moi' || this.main !== t) { h.v = null; return; } if (!h.sq) { h.v = null; const c = this.col; if (c >= 0 && moi && partie.j.h[c] < 6) { pulse(h, 0.5, 22); this.jouer(); } else { if (c >= 0) pulseAll(0.15, 40); this.viser(-1); this.lacher(); marquer(); } return; }
      let c; if (h.loin) c = plan > 0 ? this.colonne(px, py) : -1; else c = l.y > HAUT4 - 0.035 && l.y < HAUT4 + 0.16 && Math.abs(l.z) < 0.075 && Math.abs(l.x) < GL / 2 + 0.03 ? clamp(Math.round(l.x * sens() / PAS4 + 3), 0, 6) : -1;
      if (c !== this.col) { this.col = c; if (c >= 0) pulse(h, 0.22, 12); marquer(); } if (c >= 0) { this.vise.x = this.cx(c); this.vise.y = YHAUT; this.vise.z = 0; } else if (h.loin) { const k = plan > 0 ? 1 : 0; this.vise.x = clamp(k ? px : t.x, -0.3, 0.3); this.vise.y = clamp(k ? py : 0.2, 0.05, YHAUT + 0.08); this.vise.z = 0.07; } else { this.vise.x = l.x; this.vise.y = Math.max(RJ, l.y - RJ + 0.006); this.vise.z = l.z; if (this.vise.y < HAUT4 + RJ && Math.abs(l.z) < 0.03 && Math.abs(l.x) < GL / 2 + 0.03) this.vise.z = l.z < 0 ? -0.03 : 0.03; } if (h.loin) rayon(h, plan > 0 && plan < 3 ? plan : 0.6); return;
    }
    if (viserPause(h)) return;
    let best = null, loin = false; const pres = Math.abs(l.x) < 0.26 && l.z > -0.12 && l.z < 0.30 && l.y < 0.44;
    if (moi && !hands.some(o => o.v)) { if (Math.abs(l.z - RAIL.z) < 0.055 && l.y < 0.10 && Math.abs(l.x) < 0.13) { let m = 1; for (const t of this.J) if (t.camp === partie.camp && t.cell < 0 && !t.q.length) { const d = Math.abs(t.x - l.x) - (h.near === t ? 0.004 : 0); if (d < m) { m = d; best = t; } } } else if (!pres && h.ray0) { const s = (RAIL.y - _o.y) / _d.y, vise = (plan > 0 && plan < 3 && this.colonne(px, py) >= 0) || (_d.y < 0 && s > 0 && Math.abs(_o.x + _d.x * s) < 0.14 && Math.abs(_o.z + _d.z * s - RAIL.z) < 0.05); if (vise) { best = this.prochain(partie.camp); loin = true; } } }
    if (!pres && h.ray0) { const s = -_o.y / _d.y, grille = plan > 0 && plan < 3 && this.colonne(px, py) >= 0; if (grille || (_d.y < 0 && s > 0 && s < 3 && Math.abs(_o.x + _d.x * s) < 0.55 && Math.abs(_o.z + _d.z * s) < 0.4)) { rayon(h, grille ? plan : s); } }
    if (best !== h.near) { if (best) pulse(h, 0.10, 8); if (h.near && h.near.camp !== undefined && !h.near.tenu) { h.near.leve = 0; this.montrer(h.near); } h.near = best; } if (!best) return; if (!best.q.length) { best.leve = 0.007; this.montrer(best); }
    if (h.sqDown) { best.leve = 0; best.q = []; best.tenu = 'moi'; this.main = best; this.col = -1; this.vise.x = best.x; this.vise.y = best.y; this.vise.z = best.z; h.v = best; h.loin = loin; h.near = null; snd.leve(this.monde(best)); pulse(h, 0.45, 18); }
  },
  // à deux : le jeton que mon ami tient bouge chez moi
  ami(q, dt) { const P = partie, w = q && P.etat === 'jeu' && P.j.trait !== P.camp && !P.j.fin() ? this.J.find(t => t.tenu === 'ami') || this.prochain(P.camp ^ 1) : null; for (const t of this.J) if (t.tenu === 'ami' && t !== w) { t.tenu = ''; if (t.cell < 0) this.auRail(t); } if (!w) return; w.q = []; w.tenu = 'ami'; const k = 1 - Math.exp(-dt * 20); w.x += (-num(q[1], -1, 1) - w.x) * k; w.y += (num(q[2], -0.5, 1) - w.y) * k; w.z += (-num(q[3], -1, 1) - w.z) * k; w.ry += (0 - w.ry) * k; },

  /* ---------- mouvement ---------- */
  animer(dt) {
    let bouge = gants.occupe; if (this.vide > 0) { this.vide -= dt; bouge = true; } const B = this.G.barre, bx = this.vide > 1.2 ? 0.030 : 0; if (Math.abs(B.position.x - bx) > 1e-4) { B.position.x += (bx - B.position.x) * (1 - Math.exp(-dt * 16)); bouge = true; }
    for (const t of this.J) {
      if (t.fin) { bouge = true; continue; } if (t.tenu) { bouge = true; if (t.tenu === 'moi') { const k = 1 - Math.exp(-dt * (xrOn ? 38 : 20)), x0 = t.x, w = this.vise; t.x += (w.x - t.x) * k; t.y += (w.y - t.y) * k; t.z += (w.z - t.z) * k; t.ry += (0 - t.ry) * (1 - Math.exp(-dt * 14)); t.ech += (1 - t.ech) * k; t.rz += (clamp(-(t.x - x0) / dt * 0.5, -0.5, 0.5) - t.rz) * (1 - Math.exp(-dt * 9)); } this.montrer(t); continue; }
      const e = t.q[0]; if (!e) { if (t.rz || t.rx) { t.rz *= Math.exp(-dt * 9); t.rx *= Math.exp(-dt * 9); if (Math.abs(t.rz) + Math.abs(t.rx) < 0.004) t.rz = t.rx = 0; this.montrer(t); bouge = true; } continue; }
      bouge = true; if (e.delai > 0) { e.delai -= dt; continue; }
      if (e.chute) {
        if (!e.o) { e.o = 1; t.v = 0; t.x = e.x; t.z = 0; t.ech = 1; } let r = dt; while (r > 0) { const p = Math.min(r, 0.008); r -= p; t.v -= 7.5 * p; t.y += t.v * p; t.rz += t.vr * p; if (e.fuite) { const f = lisse(GY, 0.02, t.y); t.z = e.fuite * 0.028 * f; t.rx = e.fuite * 0.7 * f; }
          if (t.y <= e.y) { const c = -t.v; t.y = e.y; if (!e.k) { e.k = 1; const n = Math.min(1, 0.35 + c * 0.5); if (state !== 'accueil' && (!e.sourd || Math.random() < 0.6)) snd.jeton(this.monde(t), e.sourd ? 0.45 * n : n, t.cell / 7 | 0); if (!e.sourd) { this.secouer(t); if (t.camp === partie.camp || xrOn) pulseAll(0.25, 18); marquer(); } } if (c > 0.22) { t.v = c * 0.27; t.vr *= -0.5; } else { t.q.shift(); t.v = 0; r = 0; e.fin && e.fin(); } } } this.montrer(t); continue;
      }
      if (!e.o) { e.o = 1; e.t = 0; Object.assign(e, { x0: t.x, y0: t.y, z0: t.z, r0: t.ry, a0: t.rx, b0: t.rz }); } e.t += dt; const k = clamp(e.t / e.d, 0, 1), u = k * k * (3 - 2 * k); t.x = e.x0 + (e.x - e.x0) * u; t.y = e.y0 + (e.y - e.y0) * u + (e.h || 0) * Math.sin(Math.PI * k); t.z = e.z0 + (e.z - e.z0) * u; t.ry = e.r0 + (e.ry - e.r0) * u; t.ech = this.net && t.cell < 0 ? Math.min(t.ech, 1 - 0.95 * u) : 1; t.rx = e.a0 * (1 - u); t.rz = e.b0 * (1 - u); if (k >= 1) { t.q.shift(); if (t.cell < 0) t.ech = 1; e.fin && e.fin(); } this.montrer(t);
    }
    if (this.fete) { this.danser(dt); bouge = true; }
    if (this.entree) { const e = this.entree; e.t += dt; const k = clamp(e.t / 0.55, 0, 1), s = k >= 1 ? 1 : 1 - Math.exp(-5.5 * k) * Math.cos(k * 9); this.G.root.scaling.setAll(Math.max(0.02, s)); bouge = true; if (k >= 1) { this.entree = null; table.freeze(state !== 'placement'); } }
    table.ombrer(bouge || state === 'placement');
  },
  secouer(t) { for (const q of this.J) if (q !== t && q.cell >= 0 && q.cell % 7 === t.cell % 7 && !q.q.length) { q.rz += (Math.random() - 0.5) * (this.animaux() ? 0.22 : 0.06); } },
  eteindre() { if (this.G) for (const m of this.G.marques.ligne) m.setEnabled(false); },
  feter() { const L = partie.j.ligne(); if (!L) return; L.sort((a, b) => a % 7 - b % 7 || a - b); this.fete = { L, t: 0, n: 0 }; },
  danser(dt) { // les quatre s'allument l'un après l'autre, puis dansent
    const F = this.fete; F.t += dt; while (F.n < Math.min(7, F.L.length) && F.t > F.n * 0.17) { const s = F.L[F.n], m = this.G.marques.ligne[F.n], x = this.cx(s % 7), y = celY(s / 7 | 0); m.position.set(x, y, 0); m.setEnabled(true); if (state !== 'accueil') { snd.note(F.n); if (this.animaux()) snd.cri(V(x, y, 0), partie.j.b[s] === 1 ? 6 : 2, 0); } this.briller(x, y); F.n++; }
    const p = CALME.matches ? 0 : 1; F.L.forEach((s, i) => { const t = this.J.find(q => q.cell === s), a = F.t - i * 0.17; if (!t || a < 0) return; const o = Math.exp(-a * 0.7); t.rz = p * Math.sin(a * 9) * 0.42 * o; t.ech = 1 + p * 0.05 * Math.abs(Math.sin(a * 5)) * o; this.montrer(t); const m = this.G.marques.ligne[i]; if (m) m.scaling.set(1 + 0.05 * p * Math.sin(a * 5), 1 + 0.05 * p * Math.sin(a * 5), 1); }); if (F.t > 6) { for (const s of F.L) { const t = this.J.find(q => q.cell === s); if (t) { t.rz = 0; t.ech = 1; this.montrer(t); } } const L = F.L; this.fete = null; L.forEach((s, i) => { const m = this.G.marques.ligne[i]; if (m) m.scaling.setAll(1); }); }
  },
  briller(x, y) { if (CALME.matches) return; let n = 4; for (const e of table.etoiles) { if (n <= 0) break; if (e.t < e.d) continue; n--; const a = Math.random() * 6.283, q = 0.10 + Math.random() * 0.12; Object.assign(e, { t: 0, d: 0.6 + Math.random() * 0.3, x, y, z: 0.016, vx: Math.cos(a) * q, vz: 0.10 + Math.random() * 0.1, vy: 0.22 + Math.sin(a) * q, r: Math.random() * 6 }); } },
  etoiles(dt) { for (const e of table.etoiles) { if (e.d === undefined) e.d = 0; if (e.t >= e.d) { if (e.m.isEnabled()) e.m.setEnabled(false); continue; } e.t += dt; e.vy -= 1.5 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.m.setEnabled(true); e.m.position.set(e.x, Math.max(e.y, 0.004), e.z); e.m.rotation.set(-0.2, 0, e.r + e.t * 7); e.m.scaling.setAll(Math.min(1, (e.d - e.t) * 5) * (0.8 + 0.5 * Math.min(1, e.t * 8))); } },
  marquer() {
    if (!this.G) return; const K = this.G.marques, j = partie.j; K.dernier.setEnabled(false); K.conseil.setEnabled(false); this.G.bande.setEnabled(false); for (const f of this.G.fantome) f.setEnabled(false); if (Fin.on || !quatre() || !['jeu', 'revue', 'menu'].includes(state)) return; const place = (m, s) => { m.position.set(this.cx(s % 7), celY(s / 7 | 0), 0); m.setEnabled(true); };
    const d = j.pile[j.pile.length - 1]; if (cfg.aide > 0 && d && !this.fete && partie.etat !== 'fini') { const t = this.J.find(q => q.cell === d.s); if (t && (!t.q.length || t.q[0].k)) place(K.dernier, d.s); }
    const c = this.col; if (c >= 0 && this.main && j.h[c] < 6) { this.G.bande.position.x = this.cx(c); this.G.bande.setEnabled(true); } if (c >= 0 && this.main && j.h[c] < 6 && cfg.aide > 1) place(this.G.fantome[acteur()], j.h[c] * 7 + c); if (conseilCase && j.h[conseilCase[0]] < 6) place(K.conseil, j.h[conseilCase[0]] * 7 + conseilCase[0]);
  },
  finir(raison) { for (const t of this.J) if (t.tenu) { t.tenu = ''; if (t.cell < 0) this.auRail(t); } this.main = null; this.col = -1; if (raison !== 'aligne') return; this.feter(); if (this.fete && !xrOn && cfg.cine && !CALME.matches) { const L = this.fete.L, x = L.reduce((s, q) => s + this.cx(q % 7), 0) / L.length, y = L.reduce((s, q) => s + celY(q / 7 | 0), 0) / L.length, port = innerWidth < innerHeight, D = port ? 0.66 : 0.46, a = x > 0.01 ? -0.34 : 0.34; this.film = { t: 0, a, D, c: new V3(x, H_TABLE + y, 0), p: new V3() }; document.body.classList.add('film'); } },
  finFilm() { if (!this.film) return; this.film = null; document.body.classList.remove('film'); },
  camera(dt) { const f = this.film; f.t += dt; const a = f.a * (1 - 0.35 * f.t); f.p.set(f.c.x + Math.sin(a) * f.D, f.c.y + 0.05, Math.cos(a) * f.D); return f; },
  // décor selon l'endroit : tout le bistrot en AR, la grille seule sur un écran
  decor() {
    const pendule = xrOn && partie.base > 0; if (table.pend.isEnabled(false) !== pendule) { table.pend.setEnabled(pendule); table.ombrer(true); } // sortie en AR seulement, pour les parties chronométrées : à l'écran les temps sont dans les coins
    if (table.chaise.isEnabled(false) === !!partie.local) table.chaise.setEnabled(!partie.local); // à deux sur le même écran, la chaise de l'un serait en face de l'autre
    const q = quatre(), port = innerWidth < innerHeight, key = [q, xrOn, port].join(); if (q && !xrOn && table.meuble.isEnabled()) this.dk = ''; if (key === this.dk) return; this.dk = key; const net = this.net = q && !xrOn; document.body.classList.toggle('net', net); if (!xrOn) { table.floor.setEnabled(!net); scene.clearColor = net ? new BABYLON.Color4(0, 0, 0, 0) : NUIT.clone(); } table.meuble.setEnabled(!net && !(xrOn && cfg.support === 'table'));
    if (!this.G) return; for (const n of this.G.rails) n.setEnabled(!net); for (const m of this.G.montants) m.setEnabled(!(net && port)); this.G.barre.setEnabled(!(net && port)); this.G.pied.setEnabled(net && port); for (const m of this.G.sols) m.setEnabled(!net); this.G.fume.alpha = net ? 0.97 : 0.80; for (const t of this.J) this.montrer(t); vueC.k = ''; table.ombrer(true);
  },
  cadrer() { // de face, la grille aussi large que l'écran le permet
    const w = innerWidth, h = innerHeight, port = w < h, rev = state === 'revue', key = 'q' + w + 'x' + h + rev; if (vueC.k === key) return; vueC.k = key; const bas = rev && w < 900 ? 215 : port ? 80 : 14, haut = port ? 80 : 16, asp = w / h, tan = Math.tan(cam.fov / 2), a = port ? 0.09 : 0.13, cp = Math.cos(a), sp = Math.sin(a), lim = [-1 + 2 * bas / h, 1 - 2 * haut / h], mx = 1 - 10 / w, pts = []; let D = 1, yo = 0.2;
    for (const x of [-1, 1]) pts.push([x * 0.10, YHAUT + RJ + 0.006, 0], [x * (port ? GL / 2 + 0.001 : 0.194), HAUT4 + (port ? 0 : 0.035), ZP1], [x * (port ? 0.10 : 0.228), 0, 0.074]);
    for (let k = 0; k < 50; k++) { let lo = 9, hi = -9, xm = 0; for (const [x, y, z] of pts) { const dy = y - yo - D * sp, dz = z - D * cp, f = -(dy * sp + dz * cp), v = (dy * cp - dz * sp) / (f * tan); lo = Math.min(lo, v); hi = Math.max(hi, v); xm = Math.max(xm, Math.abs(x / (f * tan * asp))); } const s = Math.max(xm / mx, (hi - lo) / (lim[1] - lim[0])); D *= 1 + (s - 1) * 0.6; yo -= ((lim[0] + lim[1]) / 2 - (hi + lo) / 2) * D * tan * 0.8 / cp; }
    vueC.p.set(0, H_TABLE + yo + D * sp, D * cp); vueC.c.set(0, H_TABLE + yo, 0);
  },
};
/* ---------- passer d'un jeu à l'autre ---------- */
const ETIQ = { // les réglages communs changent de mots selon le jeu
  camp: [['Tu joues', ['Les blancs', 'Les noirs', 'Au hasard']], ['Tu commences', ['Oui', 'Non', 'Au hasard']], ['Tu commences', ['Oui', 'Non', 'Au hasard']], ['Tu commences', ['Oui', 'Non', 'Au hasard']]], pieces: [['Pièces', ['Classiques', 'Animaux']], ['Pions', ['Classiques', 'Animaux']], ['Jetons', ['Classiques', 'Animaux']], ['Pions', ['Classiques', 'Animaux']]],
  aide: [['Aide sur l’échiquier', ['Coups possibles', 'Dernier coup', 'Aucune']], ['Aide sur le damier', ['Coups possibles', 'Dernier coup', 'Aucune']], ['Aide sur la grille', ['Où ça tombe', 'Dernier coup', 'Aucune']], ['Aide sur le plateau', ['Coups possibles', 'Dernier coup', 'Aucune']]], place: [['Disposition', ['Face à face', 'La vue tourne']], ['Disposition', ['Face à face', 'La vue tourne']], ['Disposition', ['Face à face', 'Côte à côte']], ['Disposition', ['Face à face', 'La vue tourne']]], cine: [['Zoom et animation des prises', ['Oui', 'Non']], ['Zoom et animation des prises', ['Oui', 'Non']], ['Zoom sur les quatre alignés', ['Oui', 'Non']], ['Zoom', ['Oui', 'Non']]],
};
const TEINTES = [['#e9cf9c', '#2a1812'], ['#fbd366', '#bf2c26']];
const tailler = () => Object.assign(HAUT, HAUTS[dames() ? 'dames' : table.jeu() === 'animaux' ? 'animaux' : 'echecs']); // la girafe est plus haute qu'une tour classique
function poserJeu(anime) {
  const q = quatre(), k = JEUX.indexOf(cfg.jeu), D = dames(), jeter = () => { for (const v of vis) { table.jeter(v); if (v.r) v.r.dispose(); if (v.f) v.f.dispose(); } vis.length = 0; ficher(null); }; if (q) Qu.bati(); Qu.finFilm(); if (chicane()) Ch.bati(); Ch.visible(chicane()); if (Ch.root) Ch.lacher(); table.ech.setEnabled(!q); table.tapis.setEnabled(!q); if (Qu.G) { Qu.G.root.setEnabled(q); Qu.lacher(); Qu.fete = null; Qu.eteindre(); }
  if (poserJeu.der !== cfg.jeu) { poserJeu.der = cfg.jeu; jeter(); Object.assign(PIED, PIEDS[D ? 'dames' : 'echecs']); for (const n in table.marques) for (const m of table.marques[n]) m.scaling.setAll(D ? CD / CASE * (n === 'prise' ? 1.16 : n === 'point' ? 1.15 : 1) : chicane() ? CC / CASE * (n === 'point' ? 1.2 : 0.98) : 1); }
  if (D) { Da.bati(); table.plateau(Da.T); } else { table.plateau(null); if (!q && !chicane() && !table.choisir(cfg.pieces) && table.jeu() !== cfg.pieces) table.choisir('staunton'); } tailler();
  if (q) { Qu.habiller(); if (anime && !CALME.matches) { table.freeze(false); Qu.entree = { t: 0 }; } }
  for (const o of OPTIONS) if (ETIQ[o.k]) { const [l, L] = ETIQ[o.k][k]; o.label = l; o.v.forEach((v, i) => { v[1] = L[i]; }); } teinter(); document.body.classList.toggle('quatre', q); canvas.setAttribute('aria-label', ['Échiquier en 3D', 'Damier en 3D', 'Grille de quatre à la suite en 3D', 'Plateau de chicane en 3D'][k]);
  panel.m.position.set(0, q ? 0.67 : 0.50, q ? -0.30 : -0.36); panel.m.rotation.x = q ? -0.05 : -0.14; board.m.position.y = q ? 0.475 : 0.235; board.m.position.z = q ? -0.24 : -0.44; board.m.rotation.x = q ? -0.12 : -0.30; vueC.k = ''; dezoomer(); shown = '';
}
function changerJeu(k) {
  if (k === cfg.jeu || (partie.etat === 'jeu' && state !== 'accueil')) return; const direct = state === 'accueil'; cfg.jeu = k; garde('echecs-ar', cfg); poserJeu(true); over = null; revue.data = null; montrerDemo(k !== 'quatre'); if (!direct) partie.etat = 'idle'; if (echecs() && table.jeu() !== cfg.pieces) habiller(); if (net.on && net.host) net.tell({ k: 'regles', pendule: cfg.pendule, jeu: cfg.jeu }); snd.tick(true); drawDom(); if (panel.kind) dessiner();
}
const DEMO4 = '4434445356632325'.split('');
