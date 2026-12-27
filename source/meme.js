/* ============================================================
   À DEUX SUR LE MÊME ÉCRAN
   face  : téléphone à plat entre les joueurs, vue du dessus, pièces
           dessinées à plat et tournées vers leur joueur, pendules en vis-à-vis.
   passe : la vue fait le tour de la table pour celui qui joue.
   cote  : quatre à la suite, assis du même côté, la grille ne bouge pas.
   Au quatre à la suite en face à face, l'image pivote d'un demi-tour vers celui qui joue.
   ============================================================ */
const acteur = () => partie.local ? partie.j.trait : partie.camp; // le camp que le doigt commande
const aPlat = () => partie.local === 'face' && !quatre() && state === 'jeu' && !xrOn;
const nomCamp = c => quatre() || dames() && cfg.pieces === 'animaux' ? cfg.pieces === 'animaux' ? ['Capybaras', 'Terriers'][c] : ['Jaunes', 'Rouges'][c] : ['Blancs', 'Noirs'][c], lesCamp = c => 'Les ' + nomCamp(c).toLowerCase();
// pièces dessinées, comme sur un diagramme : corps plein, contour franc de l'autre teinte
const TAILLE = [0, 0.88, 0.98, 0.98, 0.94, 1, 1.02];
function fabriquerPlats(scene) {
  const S = [[], []]; for (const c of [0, 1]) for (let t = 1; t < 7; t++) {
    const corps = c ? '#17110e' : '#fffaf0', bord = c ? '#f7e8c6' : '#1b110b', tex = texFrom(scene, 'plat' + c + t, 512, 512, g => { g.clearRect(0, 0, 512, 512); g.save(); g.translate(8, 14); g.scale(4.96, 4.96); const p = new Path2D(SYMBOLE[t]); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = bord; g.lineWidth = c ? 8 : 9; g.stroke(p); g.fillStyle = bord; g.fill(p); g.fillStyle = corps; g.fill(p, 'evenodd'); g.restore(); }); tex.hasAlpha = true; tex.anisotropicFilteringLevel = 4;
    const m = new BABYLON.StandardMaterial('plat' + c + t, scene); m.disableLighting = true; m.emissiveTexture = tex; m.opacityTexture = tex; m.diffuseColor = BABYLON.Color3.Black(); m.specularColor = BABYLON.Color3.Black(); m.imageProcessingConfiguration = new BABYLON.ImageProcessingConfiguration();
    const p = BABYLON.MeshBuilder.CreateGround('plat', { width: 0.056, height: 0.056 }, scene); p.material = m; p.isVisible = false; p.isPickable = false; S[c][t] = p;
  } return S;
}
const Loc = {
  k: 0, plat: false, vu: null, att: false, vir: null, plonge: null, n: 0, cote: 0, a: 0, roule: null,
  // à plat, la pièce dessinée remplace la figurine ; soulevée, elle grossit
  poser(v) {
    if (!v.f) { this.plats = this.plats || !dames() && fabriquerPlats(scene); v.f = dames() ? Da.plat(v) : this.plats[v.noir][v.type].createInstance('f'); v.f.parent = table.top; v.f.isPickable = false; } v.cache = true; v.m.setEnabled(false); v.o.setEnabled(false); if (v.r) v.r.setEnabled(false); v.f.setEnabled(true);
    const s = surface(v.x, v.z), h = Math.max(0, v.y - s), choisie = prise && prise.v === v ? 1.14 : 1, e = (v.sq < 0 && !v.a ? 0.72 : v.a && v.sq < 0 ? 1 - 0.28 * clamp(v.a.t / v.a.d, 0, 1) : 1) * (dames() ? 1 : TAILLE[v.type]) * choisie * (1 + Math.min(0.1, h) * 4); v.f.position.set(v.x, s + 0.0022 + h * 0.3 + (choisie > 1 ? 0.002 : 0), v.z); v.f.rotation.y = (v.noir ? 0 : Math.PI) + (v.tombe || v.couche ? v.pz : 0); v.f.scaling.set(e, 1, e);
  },
  figurine(v) { v.cache = false; v.f.setEnabled(false); v.m.setEnabled(true); if (v.r) v.r.setEnabled(true); },
  maj(dt) { // passage de la vue normale à la vue à plat, l'échange se fait pendant que la caméra monte
    const b = aPlat() ? 1 : 0; document.body.classList.toggle('face', !!b); if (this.k !== b) { this.k = CALME.matches ? b : clamp(this.k + (b ? 1 : -1) * dt * 3, 0, 1); const p = this.k >= (b ? 0.6 : 0.95); if (p !== this.plat) { this.plat = p; for (const v of vis) montrer(v); table.ombrer(true); } }
    const c = this.plat && prise ? prise.v : null; if (c !== this.vu) { for (const v of [this.vu, c]) if (v && vis.includes(v)) montrer(v); this.vu = c; }
  },
  cadrer() {
    const w = innerWidth, h = innerHeight, key = 'plat' + w + 'x' + h + chicane(); if (vueC.k === key) return; vueC.k = key; const port = w < h, asp = w / h, tan = Math.tan(cam.fov / 2), X = port ? 0.262 : 0.46, Z = port ? 0.318 : chicane() ? 0.305 : 0.262, mx = 1 - 12 / w, my = 1 - 2 * (port ? 66 : 8) / h, D = Math.max(X / (tan * asp * mx), Z / (tan * my)) + 0.04;
    vueC.p.set(0, H_TABLE + D, D * 0.012); vueC.c.set(0, H_TABLE, 0);
  },
  // prise à plat : la vue plonge un instant sur la case
  plonger(x, z) { this.plonge = { x: x * 0.8, z: z * 0.8, t: 0 }; },
  camera(dt, p, c) { const q = this.plonge; q.t += dt; const w = lisse(0, 0.22, q.t) * lisse(1.35, 1.0, q.t) * (zoom.z > 1.4 ? 0 : 0.88), D = p.y - H_TABLE; p.x += (q.x - p.x) * w; p.z += (q.z + 0.006 - p.z) * w; p.y -= D * 0.46 * w; c.x += (q.x - c.x) * w; c.z += (q.z - c.z) * w; if (q.t > 1.35) this.plonge = null; },
  // l'autre joueur prend la main : on refait le plateau de son côté, et la vue part de l'ancien pour finir chez lui
  passer(attente) { const j = partie.j, n = ++this.n; this.att = true; const f = () => { if (n !== this.n) return; if (partie.j !== j || partie.local !== 'passe' || partie.etat !== 'jeu') { this.att = false; return; } if (cine.on) return void setTimeout(f, 120); this.att = false; this.tourner(j.trait); }; setTimeout(f, attente); },
  tourner(c) { const P = partie; if (quatre() || P.camp === c) return; P.camp = c; dezoomer(); if (prise) lacherTout(); camper(); ranger(true); marquer(); shown = ''; if (!CALME.matches && state !== 'accueil') this.vir = { t: 0 }; vibre(12); },
  virer(dt, p, c) { const q = this.vir; q.t += dt / 0.85; const u = clamp(q.t, 0, 1), a = Math.PI * (1 - u * u * (3 - 2 * u)), co = Math.cos(a), si = Math.sin(a); for (const v of [p, c]) { const x = v.x, z = v.z; v.x = co * x + si * z; v.z = co * z - si * x; } if (u >= 1) this.vir = null; },
  // quatre à la suite, face à face : demi-tour de l'image
  rouler(attente) { const j = partie.j, n = ++this.n; this.att = true; setTimeout(() => { if (n !== this.n) return; this.att = false; if (partie.j === j && partie.etat === 'jeu') { this.cote = j.trait; this.majQ(0); } }, attente); },
  majQ(dt) {
    const f = quatre() && partie.local === 'face' && state === 'jeu' && !xrOn; if (quatre()) document.body.classList.toggle('face', f); const but = f && this.cote ? Math.PI : 0; if (!this.roule && Math.abs(this.a - but) > 1e-3) { if (Qu.main) Qu.lacher(); this.roule = { de: this.a, a: but, t: 0 }; }
    const r = this.roule; if (r) { r.t += dt / 0.6; const u = CALME.matches ? 1 : clamp(r.t, 0, 1); this.a = r.de + (r.a - r.de) * u * u * (3 - 2 * u); if (u >= 1) { this.a = r.a; this.roule = null; if (f) vibre(12); } cam.upVector.set(Math.sin(this.a), Math.cos(this.a), 0); }
  },
  arreter() { this.cote = 0; this.n++; this.att = false; this.vir = this.plonge = null; },
  changer(v) { const P = partie; if (!P.local) return; this.arreter(); if (quatre()) { P.local = v === 'face' ? 'face' : 'cote'; this.cote = P.j.trait; shown = ''; return sauver(); } P.local = v; P.camp = v === 'passe' ? P.j.trait : 0; camper(); ranger(true); marquer(); shown = ''; vueC.k = ''; sauver(); },
  cle: () => cfg.jeu + '-partie-meme',
  mot: () => quatre() ? cfg.place === 'face' ? 'Posez le téléphone à plat entre vous. La grille se tourne vers celui qui joue.' : 'Assis du même côté, vous voyez la grille dans le même sens.' : cfg.place === 'face' ? 'Posez le téléphone à plat entre vous. ' + (dames() ? 'Le damier est vu du dessus.' : chicane() ? 'Le plateau est vu du dessus, chacun a ses barrières devant lui.' : 'Les pièces sont dessinées à plat, tournées vers leur joueur.') : 'Après chaque coup, la table tourne vers celui qui doit jouer.',
};
