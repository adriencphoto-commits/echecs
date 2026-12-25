/* ============================================================
   À DEUX SUR LE MÊME ÉCRAN
   face  : téléphone à plat entre les joueurs, vue du dessus, chaque
           figurine penchée vers son propriétaire, pendules en vis-à-vis.
   passe : la vue fait le tour de la table pour celui qui joue.
   cote  : quatre à la suite, la grille se lit pareil pour les deux.
   ============================================================ */
const acteur = () => partie.local ? partie.j.trait : partie.camp; // le camp que le doigt commande
const aPlat = () => partie.local === 'face' && !quatre() && state === 'jeu' && !xrOn;
const nomCamp = c => quatre() ? cfg.pieces === 'animaux' ? ['Capybaras', 'Terriers'][c] : ['Crèmes', 'Rouges'][c] : ['Blancs', 'Noirs'][c], lesCamp = c => 'Les ' + nomCamp(c).toLowerCase();
const PENTE = 0.62, AXE_X = new BABYLON.Vector3(1, 0, 0);
const Loc = {
  k: 0, att: false, vir: null, plonge: null, n: 0, _a: new BABYLON.Quaternion(), _b: new BABYLON.Quaternion(),
  // figurine penchée : vue du dessus, son propriétaire la voit debout
  pencher(v, ec) {
    const s = v.noir ? -1 : 1, a = v.tombe || v.couche ? 0 : PENTE * this.k, m = v.m, q = m.rotationQuaternion || (m.rotationQuaternion = new BABYLON.Quaternion()); BABYLON.Quaternion.RotationAxisToRef(AXE_X, -a * s, this._a); BABYLON.Quaternion.RotationYawPitchRollToRef(m.rotation.y, m.rotation.x, m.rotation.z, this._b); this._a.multiplyToRef(this._b, q);
    m.position.y += Math.sin(a) * PIED[v.type] * ec; m.position.z += s * 0.014 * this.k; if (v.r) { v.r.position.set(v.x, v.y + 0.0105 * ec + 0.028 * this.k, v.z + s * (PIED[v.type] + 0.0045 + 0.0035 * this.k) * ec); v.r.scaling.setAll(ec * (1 - 0.24 * this.k)); v.r.rotation.set(-1.02 - 0.45 * this.k, v.noir ? Math.PI : 0, 0); }
  },
  maj(dt) { // passage de la vue normale à la vue à plat
    const b = aPlat() ? 1 : 0; document.body.classList.toggle('face', !!b); if (this.k === b) return; this.k = CALME.matches ? b : clamp(this.k + (b ? 1 : -1) * dt * 2.6, 0, 1); for (const v of vis) { if (!this.k) { v.m.rotationQuaternion = null; if (v.r) v.r.rotation.set(-1.02, 0, 0); } montrer(v); } table.ombrer(true);
  },
  cadrer() {
    const w = innerWidth, h = innerHeight, key = 'plat' + w + 'x' + h; if (vueC.k === key) return; vueC.k = key; const port = w < h, asp = w / h, tan = Math.tan(cam.fov / 2), X = port ? 0.262 : 0.46, Z = port ? 0.318 : 0.262, mx = 1 - 12 / w, my = 1 - 2 * (port ? 66 : 8) / h, D = Math.max(X / (tan * asp * mx), Z / (tan * my)) + 0.04;
    vueC.p.set(0, H_TABLE + D, D * 0.012); vueC.c.set(0, H_TABLE, 0);
  },
  // prise à plat : la vue plonge un instant sur la case
  plonger(x, z) { this.plonge = { x: x * 0.8, z: z * 0.8, t: 0 }; },
  camera(dt, p, c) { const q = this.plonge; q.t += dt; const w = lisse(0, 0.22, q.t) * lisse(1.35, 1.0, q.t) * (zoom.z > 1.4 ? 0 : 0.88), D = p.y - H_TABLE; p.x += (q.x - p.x) * w; p.z += (q.z + 0.006 - p.z) * w; p.y -= D * 0.46 * w; c.x += (q.x - c.x) * w; c.z += (q.z - c.z) * w; if (q.t > 1.35) this.plonge = null; },
  // l'autre joueur prend la main : on refait le plateau de son côté, et la vue part de l'ancien pour finir chez lui
  passer(attente) { const j = partie.j, n = ++this.n; this.att = true; const f = () => { if (n !== this.n) return; if (partie.j !== j || partie.local !== 'passe' || partie.etat !== 'jeu') { this.att = false; return; } if (cine.on) return void setTimeout(f, 120); this.att = false; this.tourner(j.trait); }; setTimeout(f, attente); },
  tourner(c) { const P = partie; if (quatre() || P.camp === c) return; P.camp = c; dezoomer(); if (prise) lacherTout(); camper(); ranger(true); marquer(); shown = ''; if (!CALME.matches && state !== 'accueil') this.vir = { t: 0 }; vibre(12); },
  virer(dt, p, c) { const q = this.vir; q.t += dt / 0.85; const u = clamp(q.t, 0, 1), a = Math.PI * (1 - u * u * (3 - 2 * u)), co = Math.cos(a), si = Math.sin(a); for (const v of [p, c]) { const x = v.x, z = v.z; v.x = co * x + si * z; v.z = co * z - si * x; } if (u >= 1) this.vir = null; },
  arreter() { this.n++; this.att = false; this.vir = this.plonge = null; },
  changer(v) { const P = partie; if (!P.local || quatre()) return; this.arreter(); P.local = v; P.camp = v === 'passe' ? P.j.trait : 0; camper(); ranger(true); marquer(); shown = ''; vueC.k = ''; sauver(); },
  cle: () => (quatre() ? 'quatre-partie' : 'echecs-partie') + '-meme',
  mot: () => quatre() ? 'La grille se lit pareil pour vous deux. Chacun lâche son jeton à son tour.' : cfg.place === 'face' ? 'Posez le téléphone à plat entre vous. Chacun voit ses pièces à l’endroit.' : 'Après chaque coup, la table tourne vers celui qui doit jouer.',
};
