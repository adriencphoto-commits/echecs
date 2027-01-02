/* ============================================================
   JEU : réglages, partie, pièces, menus, manettes et mains en AR,
   souris et doigt sans casque.
   ============================================================ */
const M = MOTEUR(), { Jeu, promo, drap } = M, de = m => m.pris === undefined ? M.de(m) : m.de, vers = m => m.pris === undefined ? M.vers(m) : m.vers; // un coup d'échecs est un nombre, un coup de dames un objet
const OPTIONS = [
  { k: 'level', label: 'Niveau', v: [[0, 'Débutant'], [1, 'Habitué'], [2, 'Patron'], [3, 'Champion']] },
  { k: 'style', label: 'Adversaire', v: [['neutre', 'Marcel', 'joue un peu de tout'], ['gege', 'Gégé', 'sacrifie et attaque'], ['mado', 'Mado', 'ferme et attend'], ['nino', 'Nino', 'tend des pièges']] },
  { k: 'camp', label: 'Tu joues', v: [['blanc', 'Les blancs'], ['noir', 'Les noirs'], ['sort', 'Au hasard']] },
  { k: 'pendule', label: 'Pendule', v: [['libre', 'Libre'], ['3', '3 min'], ['10', '10 min'], ['30', '30 min']] },
  { k: 'pieces', label: 'Pièces', v: [['staunton', 'Classiques'], ['animaux', 'Animaux']] },
  { k: 'reperes', label: 'Symboles au pied des animaux', v: [[true, 'Oui'], [false, 'Non']] },
  { k: 'aide', label: 'Aide sur l’échiquier', v: [[2, 'Coups possibles'], [1, 'Dernier coup'], [0, 'Aucune']] },
  { k: 'cine', label: 'Zoom et animation des prises', v: [[true, 'Oui'], [false, 'Non']] },
  { k: 'support', label: 'Où poser le jeu', v: [['gueridon', 'Guéridon'], ['table', 'Ma vraie table']], xr: true },
  { k: 'ecoute', label: 'Entendre ton ami', v: [[true, 'Oui'], [false, 'Non']], duo: true },
  { k: 'gfx', label: 'Affichage', v: [['auto', 'Auto'], ['fluide', 'Fluide'], ['beau', 'Beau']] },
  { k: 'sound', label: 'Son', v: [[true, 'Oui'], [false, 'Non']] },
  { k: 'place', label: 'Disposition', v: [['face', 'Face à face'], ['passe', 'La vue tourne']] },
  { k: 'delai', label: 'Temps pour jouer un coup', v: [[1, '24 h'], [3, '3 jours']] },
  { k: 'jeu', label: 'Jeu', v: [['echecs', 'Échecs'], ['dames', 'Dames'], ['quatre', 'Quatre à la suite'], ['chicane', 'Chicane']] },
];
const cfg = { jeu: 'echecs', level: 1, style: 'neutre', camp: 'blanc', delai: 1, pendule: 'libre', pieces: 'staunton', reperes: true, cine: true, aide: 2, support: 'gueridon', ecoute: true, gfx: 'auto', sound: true, place: matchMedia('(pointer:coarse)').matches ? 'face' : 'passe' };
const garde = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }, relis = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
{ const s = relis('echecs-ar') || {}; for (const o of OPTIONS) if (o.v.some(v => v[0] === s[o.k])) cfg[o.k] = s[o.k]; }

const $ = id => document.getElementById(id), V3 = BABYLON.Vector3, Q4 = BABYLON.Quaternion;
const canvas = $('vue'), DPR = window.devicePixelRatio || 1, BASE = 1 / Math.min(matchMedia('(pointer:coarse)').matches ? 1.8 : 2, DPR);
const engine = new BABYLON.Engine(canvas, true, { alpha: true, stencil: false, audioEngine: false, xrCompatible: true }); engine.setHardwareScalingLevel(BASE);
const scene = new BABYLON.Scene(engine), NUIT = new BABYLON.Color4(0.082, 0.071, 0.059, 1);
scene.useRightHandedSystem = true; scene.clearColor = NUIT.clone(); scene.skipPointerMovePicking = true; scene.skipFrustumClipping = true; makeEnv(scene);
const cam = new BABYLON.TargetCamera('cam', new V3(1.2, 1.7, 1.6), scene); cam.minZ = 0.05; cam.maxZ = 30; cam.fov = 0.7;
const table = buildTable(scene), gants = new Gants(scene, table), ami = new Ami(scene, table, gants), snd = new Son();

let state = 'accueil', xrOn = false, msg = null, over = null, boardDirty = true, xr = null; // over : 0 gagné, 1 perdu, 2 nulle
const partie = { j: new Jeu(), coups: [], san: [], t: [0, 0], camp: 0, etat: 'idle', raison: '', gagnant: -1, base: 0, inc: 0, local: '' }; // local : à deux sur le même écran, voir meme.js
const net = new Net(() => ({ coups: partie.coups, t: partie.t, camp: partie.camp, base: partie.base, inc: partie.inc, etat: partie.etat, manches: carnet.manches, jeu: cfg.jeu })), voix = new Voice(net), nomAmi = min => (net.autre && net.autre.nom) || (min ? 'ton ami' : 'Ton ami'), habit = () => { ami.col.albedoColor = BABYLON.Color3.FromHexString(Id.hex(net.autre || Id.inconnu())).toLinearSpace(); }; net.autre = null;
const carnet = { manches: [0, 0], table: '', aides: 0, retours: 0 };

/* ---------- le cerveau : un worker, avec secours sur la page ---------- */
const cerveau = {
  n: 0, att: new Map(), w: null,
  lancer() {
    if (this.w || this.mort) return; try {
      const src = `const LANGUE=${JSON.stringify(window.LANGUE || 'fr')},EN_ESPAGNOL=${!!window.EN_ESPAGNOL},ME=(${MOTEUR})(),MQ=(${MOTEUR4})(),MD=(${MOTEURD})(),MC=(${MOTEURC})();onmessage=e=>{const{id,q,a,g}=e.data,M=[ME,MD,MQ,MC][g];if(q==='bot')postMessage({id,r:M.coupBot(...a)});else if(q==='conseil')postMessage({id,r:M.conseil(...a)});else{M.relire(a[0],(i,s,c)=>postMessage({id,p:[i,s,c]}),a[1]);postMessage({id,r:true})}}`;
      this.w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); this.w.onmessage = e => { const x = this.att.get(e.data.id); if (!x) return; if (e.data.p) return x.suivi && x.suivi(...e.data.p); this.att.delete(e.data.id); x.ok(e.data.r); };
      this.w.onerror = () => { this.mort = true; this.w = null; for (const x of this.att.values()) x.ici(); };
    } catch (e) { this.mort = true; }
  },
  demander(q, a, suivi) { this.lancer(); return new Promise(ok => { const id = ++this.n, g = JEUX.indexOf(cfg.jeu), E = [M, MD, M4, MC][g], ici = () => setTimeout(() => { this.att.delete(id); if (q === 'relire') { E.relire(a[0], suivi, 40); ok(true); } else ok(q === 'bot' ? E.coupBot(...a) : E.conseil(a[0], 400)); }, 30); this.att.set(id, { ok, suivi, ici }); if (this.mort) ici(); else this.w.postMessage({ id, q, a, g }); }); },
  annuler() { if (this.att.size) { this.att.clear(); if (this.w) { this.w.terminate(); this.w = null; } } },
};

/* ---------- réglages ---------- */
function apply() { snd.on = cfg.sound; voix.setHear(cfg.ecoute); table.support(cfg.support === 'table' && xrOn); garde('echecs-ar', cfg); marquer(); }
const options = () => OPTIONS.filter(o => o.k !== 'jeu' && o.k !== 'delai' && !(chicane() && ['pieces', 'cine'].includes(o.k)) && (o.k !== 'place' || partie.local) && (o.k !== 'reperes' || cfg.pieces === 'animaux' && echecs()) && (!o.duo || net.on) && (!net.on || !['level', 'style', 'camp'].includes(o.k) && (net.host || o.k !== 'pendule')));
function setOpt(k, v) { if (k === 'jeu') return changerJeu(v); cfg[k] = v; apply(); if (k === 'pieces') habiller(); if (k === 'place') Loc.changer(v); if (k === 'reperes') plaquer(); if (k === 'gfx') { garde(KEY(), null); startQuality(); } if (k === 'support' && xrOn) { table.freeze(false); table.root.position.y = 0; table.freeze(true); } if (net.on && net.host && k === 'pendule') net.tell({ k: 'regles', pendule: v, jeu: cfg.jeu }); drawDom(); if (panel.kind) dessiner(); }

/* ---------- messages ---------- */
const say = (t, sub = '', d = 2.2, c = COL.mint) => { msg = { t, sub, until: performance.now() + d * 1000, c }; boardDirty = true; $('annonce').textContent = t; if (sub) { const e = document.createElement('small'); e.textContent = sub; $('annonce').append(e); } $('annonce').style.color = c; $('annonce').classList.add('on'); $('annonce2').innerHTML = $('annonce').innerHTML; $('annonce2').style.color = c; $('annonce2').classList.add('on'); clearTimeout(say.h); say.h = setTimeout(() => { for (const i of ['annonce', 'annonce2']) $(i).classList.remove('on'); }, d * 1000); };
const taire = () => { msg = null; for (const i of ['annonce', 'annonce2']) $(i).classList.remove('on'); boardDirty = true; };
const nomDe = k => OPTIONS[1].v.find(v => v[0] === k)[1], who = () => partie.local ? nomCamp(partie.camp ^ 1) : partie.loin ? Loin.nom(Loin.R) : net.on ? (net.autre && net.autre.nom) || 'Ami' : nomDe(cfg.style);
const REPLIQUES = {
  neutre: { prise: ['Merci bien', 'Je prends', 'Ça fera l’affaire'], perte: ['Ah, bien vu', 'Je l’avais oubliée, celle-là'], echec: ['Échec, mon ami'], gagne: ['Une autre ?'], perd: ['Belle partie, je t’offre un café'] },
  gege: { prise: ['Et hop !', 'Paf, dans la boîte', 'Allez, ça dégage'], perte: ['M’en fiche, j’attaque', 'Garde-la, je vise ton roi'], echec: ['Échec ! Alors ?', 'Il a chaud, ton roi'], gagne: ['Qui ne tente rien…'], perd: ['J’ai tout donné'] },
  mado: { prise: ['Je t’attendais là', 'La patience, mon petit'], perte: ['Tiens, un trou', 'Tu ne l’auras pas deux fois'], echec: ['Échec, doucement'], gagne: ['Rien ne presse, tu vois'], perd: ['Bien joué, petit'] },
  nino: { prise: ['Tu regardais où ?', 'C’était un piège'], perte: ['C’est ce que je voulais. Presque', 'Je note'], echec: ['Échec. Joli, non ?'], gagne: ['Tout en finesse'], perd: ['Pas mal du tout'] },
};
const replique = (k, p = 0.4) => { if (net.on || partie.local || partie.loin || Math.random() > p) return ''; const l = (quatre() ? REPLIQUES4 : chicane() ? REPLIQUESC : dames() ? REPLIQUESD : REPLIQUES)[cfg.style][k]; return !l ? '' : `« ${l[Math.floor(Math.random() * l.length)]} »`; };

/* ============================================================
   LES PIÈCES SUR LA TABLE
   Chaque pièce physique garde son identité : elle glisse d'une case
   à l'autre, part au bord du plateau quand elle est prise, revient
   quand on reprend un coup.
   ============================================================ */
const CALME = matchMedia('(prefers-reduced-motion:reduce)'), vis = [], sens = () => partie.camp ? -1 : 1;
const lieu = s => dames() ? Da.lieu(s) : [((s & 7) - 3.5) * CASE * sens(), (3.5 - (s >> 4)) * CASE * sens()];
const caseDe = (x, z) => { if (dames()) return Da.caseDe(x, z); const f = Math.round(x * sens() / CASE + 3.5), r = Math.round(3.5 - z * sens() / CASE); return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : r * 16 + f; };
const surface = (x, z) => Math.abs(x) < 0.2505 && Math.abs(z) < 0.2505 ? EPA : 0;
// sur un écran vertical, les prises s'alignent devant et derrière l'échiquier au lieu des côtés, qui sortent de l'écran
const enPortrait = () => !xrOn && innerWidth < innerHeight, reduite = v => v.sq < 0 && enPortrait() ? 0.94 : 1;
const rangCote = v => {
  if (enPortrait()) { const L = vis.filter(q => q.sq < 0 && q.noir === v.noir).sort((a, b) => b.type - a.type || a.bac - b.bac), p = Math.min(0.0385, 0.47 / Math.max(1, L.length - 1)); return [-0.235 + L.indexOf(v) * p, v.noir === partie.camp ? -0.291 : 0.286]; }
  const i = v.bac, s = v.noir === partie.camp ? -1 : 1; return [s * (0.303 + (i % 4) * 0.045), s * (0.092 + (i >> 2) * 0.045)]; }; // prises de chacun de son côté
function creer(type, noir, x, y, z) { const v = table.nouvelle(type, noir); Object.assign(v, { sq: -1, bac: -1, x, y, z, a: null, tenu: '', px: 0, pz: 0, tombe: 0 }); vis.push(v); orienter(v); if (cfg.reperes && table.jeu() === 'animaux') v.r = table.medaillon(type, noir); montrer(v); return v; }
// change de jeu : chaque pièce garde sa place, son geste en cours et son identité
function habiller() {
  Fin.arreter();
  if (chicane()) return; if (quatre()) return Qu.habiller(); if (dames()) return Da.habiller();
  const nom = cfg.pieces; table.preparer(nom).then(() => { if (!echecs() || nom !== cfg.pieces || !table.choisir(nom)) return; tailler(); for (const v of vis) { const n = table.nouvelle(v.type, v.noir); table.jeter({ m: v.m, o: v.o }); v.m = n.m; v.o = n.o; v.b = n.b; v.ry = n.ry; orienter(v); montrer(v); } plaquer(); bouge = true; table.ombrer(true); }).catch(e => { console.error(e); cfg.pieces = 'staunton'; drawDom(); });
}
// symbole au pied de chaque animal
function plaquer() { const on = cfg.reperes && cfg.pieces === 'animaux' && table.jeu() === 'animaux'; for (const v of vis) { if (on && !v.r) v.r = table.medaillon(v.type, v.noir); else if (!on && v.r) { v.r.dispose(); v.r = null; } montrer(v); } }
const orienter = v => { if (dames()) { v.ry0 = ((v.m.uniqueId * 7) % 10 - 5) * 0.02; return; } const moi = v.noir === partie.camp; v.ry0 = cfg.pieces !== 'staunton' ? (moi ? 0 : Math.PI) + (v.type === 6 && v.noir ? (moi ? 0.75 : 0.25) : v.type === 2 ? 0.35 : 0) + ((v.m.uniqueId * 7) % 10 - 5) * 0.012 : v.type === 2 ? (v.noir === partie.camp ? 1.0 : Math.PI + 0.7) + ((v.m.uniqueId * 7) % 10 - 5) * 0.03 : v.ry; };
function montrer(v) {
  if (Loc.plat && !quatre()) return Loc.poser(v); if (v.cache) Loc.figurine(v);
  const e = v.e || 0; v.m.position.set(v.x + (v.sx || 0), v.y + (v.saut || 0) + (v.perche || 0), v.z); v.m.rotation.set(v.px, v.ry0 + (v.tourne || 0), v.pz + (v.roule || 0)); const ec = (v.ech || 1) * (v.loupe || 1); v.m.scaling.set(ec * (1 + e * 0.55), ec * (1 - e), ec * (1 + e * 0.55)); if (v.r) { v.r.position.set(v.x, v.y + 0.0105 * ec, v.z + (PIED[v.type] + 0.0045) * ec); v.r.scaling.setAll(ec); v.r.setEnabled(!v.tombe && !v.couche && !v.film); } const s = surface(v.x, v.z), h = Math.max(0, v.y + (v.saut || 0) - s), on = h < 0.055 && !v.tombe; if (v.o.isEnabled() !== on) v.o.setEnabled(on);
  if (on) { v.o.position.set(v.x + h * 0.34, s + 0.0006, v.z - h * 0.3); v.o.scaling.setAll(PIED[v.type] * 2.75 * (1 + h * 9) * ec); }
}
const code = v => v.type | v.noir << 3;
// remet chaque pièce physique à sa place d'après la position
function ranger(direct) {
  if (aPart()) return JP().ranger(direct); if (dames()) return Da.ranger(direct);
  const b = partie.j.b, libres = [], pris = new Set(); for (const v of vis) { if (v.sq >= 0 && b[v.sq] === code(v) && !pris.has(v.sq)) pris.add(v.sq); else libres.push(v); }
  for (let s = 0; s < 120; s++) {
    if (s & 136 || !b[s] || pris.has(s)) continue; const [x, z] = lieu(s); let t = null, d = 1e9; for (const v of libres) if (code(v) === b[s]) { const q = Math.hypot(v.x - x, v.z - z) + (v.sq < 0 ? 5 : 0); if (q < d) { d = q; t = v; } }
    if (!t) { t = creer(b[s] & 7, b[s] >> 3, x, EPA, z); if (!direct) { const p = libres.find(v => v.noir === t.noir && v.type === 1); [t.x, t.y, t.z] = [(b[s] >> 3 === partie.camp ? 1 : -1) * 0.40, 0, (b[s] >> 3 === partie.camp ? 1 : -1) * 0.27]; } } else libres.splice(libres.indexOf(t), 1);
    t.sq = s; t.bac = -1;
  }
  for (const v of libres) { v.sq = -1; if (v.bac < 0) { const o = new Set(vis.filter(q => q !== v && q.noir === v.noir && q.bac >= 0).map(q => q.bac)); let i = 0; while (o.has(i)) i++; v.bac = i; } }
  if (direct) table.ombrer(true); for (const v of vis) {
    if (v.tenu) continue; const [x, z] = v.sq >= 0 ? lieu(v.sq) : rangCote(v), y = v.sq >= 0 ? EPA : 0; if (v.tombe && partie.etat !== 'fini') { v.tombe = 0; v.px = v.pz = 0; }
    if (direct) { v.a = null; v.x = x; v.y = y; v.z = z; v.px = v.pz = 0; v.ech = reduite(v); montrer(v); } else if (Math.hypot(v.x - x, v.y - y, v.z - z) > 2e-4 && !(v.a && v.a.x1 === x && v.a.z1 === z)) glisser(v, x, y, z);
  }
}
function glisser(v, x, y, z, o = {}) { const L = Math.hypot(x - v.x, z - v.z); v.plat = 0; v.a = { e0: v.ech || 1, e1: reduite(v), t: -(o.delai || 0), d: o.d || 0.16 + Math.min(0.5, L * 1.15), x0: v.x, y0: v.y, z0: v.z, x1: x, y1: y, z1: z, h: o.h !== undefined ? o.h : L < 0.012 ? 0 : gene(v, x, z) ? 0.105 : 0.028, fin: o.fin, bonds: 1 }; if (vivant() && o.h === undefined && L > 0.02) { const g = v.type === 2 || v.a.h > 0.1; v.a.bonds = g ? 1 : clamp(Math.round(L / 0.075), 1, 5); v.a.d = g ? 0.42 + L * 0.5 : 0.20 + v.a.bonds * 0.17; v.a.h = g ? 0.115 : 0.036; } }
// d'autres pièces sur le chemin ?
function gene(v, x, z) { const dx = x - v.x, dz = z - v.z, l = dx * dx + dz * dz || 1; return vis.some(q => { if (q === v || q.sq < 0 && v.sq >= 0) return false; const t = ((q.x - v.x) * dx + (q.z - v.z) * dz) / l; return t > 0.02 && t < 0.98 && Math.hypot(q.x - v.x - dx * t, q.z - v.z - dz * t) < 0.036; }); }
let bouge = false;
function animer(dt) {
  if (aPart()) { Fin.maj(dt); JP().animer(dt); return Qu.etoiles(dt); }
  Loc.maj(dt); bouge = gants.occupe; Fin.maj(dt); for (const v of vis) {
    if (v.fin) continue;
    if (v.tombe) { bouge = true; v.tombe += dt; const k = Math.min(1, v.tombe / 0.42), a = k < 1 ? k * k * 1.53 : 1.53 + 0.10 * Math.exp(-(v.tombe - 0.42) * 9) * Math.abs(Math.sin((v.tombe - 0.42) * 17)) * -1; v.pz = a * v.cote; v.y = EPA + 0.0198 * Math.sin(Math.min(1.5708, a)); montrer(v); if (v.tombe > 1.3) { v.tombe = 0; v.couche = true; } continue; }
    if (v.tenu) { bouge = true; montrer(v); continue; }
    if (!v.a) { if (v.px || v.pz) if (!v.couche) { const k = Math.exp(-dt * 18); v.px *= k; v.pz *= k; if (Math.abs(v.px) + Math.abs(v.pz) < 0.002) v.px = v.pz = 0; montrer(v); bouge = true; } continue; }
    bouge = true; const a = v.a; a.t += dt; const k = clamp(a.t / a.d, 0, 1), u = k * k * (3 - 2 * k); v.x = a.x0 + (a.x1 - a.x0) * u; v.z = a.z0 + (a.z1 - a.z0) * u; v.ech = a.e0 + (a.e1 - a.e0) * u; const m = Math.pow(Math.abs(Math.sin(Math.PI * Math.min(1, k) * a.bonds)), 0.65); v.y = a.y0 + (a.y1 - a.y0) * u + a.h * m; if (a.bonds > 1) { const b = Math.floor(k * a.bonds); if (b !== (a.b || 0)) { a.b = b; ecraser(v, 0.24); if (k < 1 && state !== 'accueil') snd.pose(monde(v), 0.7, 0.35); } } if (a.vrille) { v.px = u * 6.2832 * a.vrille; if (k >= 1) v.px = 0; }
    if (k >= 1) { v.a = null; v.y = a.y1; v.plat = 0; if (vivant() && a.h > 0.02) ecraser(v, 0.32); a.fin && a.fin(); } montrer(v);
  }
  vivre(dt); table.ombrer(bouge || state === 'placement');
}
/* ---------- la vie des animaux : regards, sauts, rebonds, étoiles ---------- */
const vivant = () => cfg.pieces === 'animaux' && !CALME.matches;
const ecraser = (v, f) => { if (vivant()) v.es = (v.es || 0) + f * 21; }; // impulsion d'écrasement, puis rebond élastique
const faire = (v, k, d, attend = 0) => { if (vivant()) v.g = { k, d, t: -attend }; };
function feter(camp) { for (const v of vis) if (v.sq >= 0 && v.noir === camp) faire(v, 'joie', 3.4, Math.random() * 0.5); }
function exploser(x, y, z, n = 10) { if (!vivant()) return; for (const e of table.etoiles) { if (n <= 0) break; if (e.t < e.d) continue; n--; const a = Math.random() * 6.283, q = 0.12 + Math.random() * 0.16; Object.assign(e, { t: 0, d: 0.55 + Math.random() * 0.3, x, y, z, vx: Math.cos(a) * q, vz: Math.sin(a) * q * 0.8, vy: 0.30 + Math.random() * 0.35, r: Math.random() * 6 }); } }
let ennui = 1.5; const GESTES_REPOS = ['saut', 'danse', 'regard', 'penche'];
function vivre(dt) {
  for (const e of table.etoiles) { if (e.t >= e.d || e.d === undefined) { if (e.m.isEnabled()) e.m.setEnabled(false); if (e.d === undefined) e.d = 0; continue; } e.t += dt; e.vy -= 1.5 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.m.setEnabled(true); e.m.position.set(e.x, Math.max(e.y, 0.004), e.z); e.m.rotation.set(-0.95, 0, e.r + e.t * 7); e.m.scaling.setAll(Math.min(1, (e.d - e.t) * 5) * (0.7 + 0.5 * Math.min(1, e.t * 8))); }
  if (!vivant()) return;
  if ((ennui -= dt) < 0 && state !== 'placement') { ennui = 0.7 + Math.random() * 1.6; const L = vis.filter(v => v.sq >= 0 && !v.a && !v.tenu && !v.g && !v.tombe && !v.couche && !(prise && prise.v === v)); if (L.length) { const v = L[Math.floor(Math.random() * L.length)]; faire(v, v.b ? 'penche' : GESTES_REPOS[Math.floor(Math.random() * 4)], 0.9 + Math.random() * 0.5); } }
  const h = Math.min(dt, 0.1) / 4;
  for (const v of vis) {
    if (v.fin) continue; const choisie = prise && prise.v === v, vise = choisie && !dames() && v.noir === partie.camp ? Math.PI - (v.ry0 % 6.2832) + 0.12 : 0, t0 = v.tourne || 0; let agit = false, base = vise;
    if (v.es || v.e || v.plat) { let e = v.e || 0, s = v.es || 0; for (let i = 0; i < 4; i++) { s += (-(e - (v.plat || 0)) * 420 - s * 13) * h; e += s * h; } v.e = clamp(e, -0.28, 0.80); v.es = s; if (!v.plat && Math.abs(e) < 0.002 && Math.abs(s) < 0.03) v.e = v.es = 0; agit = true; }
    v.saut = v.sx = v.roule = 0; const g = v.g;
    if (g) {
      g.t += dt; const k = clamp(g.t / g.d, 0, 1), w = Math.sin(Math.PI * k); agit = true;
      if (g.t > 0) { if (g.k === 'saut') { v.saut = 0.014 * Math.abs(Math.sin(k * 6.2832)); bouge = true; } else if (g.k === 'danse') { v.roule = 0.13 * Math.sin(k * 18.85) * w; } else if (g.k === 'penche') v.roule = 0.12 * w * (v.m.uniqueId % 2 ? 1 : -1); else if (g.k === 'regard') base += 0.85 * Math.sin(k * 6.2832) * w; else if (g.k === 'peur') { v.sx = 0.0016 * Math.sin(g.t * 62) * (1 - k); v.roule = 0.05 * Math.sin(g.t * 55) * (1 - k); } else if (g.k === 'joie') { v.saut = 0.026 * Math.abs(Math.sin(g.t * 8.2)); v.roule = 0.10 * Math.sin(g.t * 8.2); base += Math.sin(g.t * 4.1) * 0.5; bouge = true; } }
      if (k >= 1) { v.g = null; v.saut = v.sx = v.roule = 0; if (g.k === 'saut' || g.k === 'joie') ecraser(v, 0.14); }
    }
    const d = base - t0; if (Math.abs(d) > 0.002) { v.tourne = t0 + d * (1 - Math.exp(-dt * 11)); agit = true; } else v.tourne = base;
    if (agit && !v.a && !v.tenu && !v.tombe && !v.couche) montrer(v);
  }
}
const poids = v => [0, 0.7, 1, 1, 1.15, 1.3, 1.4][v.type], monde = v => V(v.x, v.y, v.z);
function V(x, y, z) { return V3.TransformCoordinates(new V3(x, y, z), table.top.getWorldMatrix()); }

/* ---------- marques sur les cases ---------- */
let prise = null, conseilCase = null, survol = -1; // prise : pièce choisie ou tenue
const poserM = (m, s) => { const [x, z] = lieu(s); m.position.x = x; m.position.z = z; m.setEnabled(true); };
function consigneEchec(j) {
  const roi = j.roi[j.trait], coups = j.legaux();
  if (coups.every(m => de(m) === roi)) return 'Déplace le roi';
  if (coups.every(m => de(m) !== roi)) return 'Protège le roi';
  return 'Déplace ou protège le roi';
}
function marquer() {
  const K = table.marques; for (const k in K) K[k].forEach(m => m.setEnabled(false)); Qu.marquer(); Ch.marquer(); if (aPart() || Fin.on && Fin.choc) return; if (dames()) return ['jeu', 'revue', 'menu'].includes(state) ? Da.marquer(K) : undefined; if (state !== 'jeu' && state !== 'revue' && state !== 'menu') return; const j = partie.j, d = j.pile[j.pile.length - 1];
  if (cfg.aide > 0 && d) { poserM(K.dernier[0], de(d.m)); poserM(K.dernier[1], vers(d.m)); }
  if (cfg.aide > 0 && j.echec()) poserM(K.echec[0], j.roi[j.trait]);
  if (prise && prise.legaux) { if (prise.v.sq >= 0) poserM(K.choix[0], prise.v.sq); const vu = new Set(); let a = 0, b = 0; if (cfg.aide > 1) for (const m of prise.legaux) { const s = vers(m); if (vu.has(s)) continue; vu.add(s); if (s === survol) continue; if (j.b[s] || drap(m) === 1) poserM(K.prise[a++], s); else poserM(K.point[b++], s); } if (survol >= 0 && survol !== prise.v.sq) poserM(K.choix[1], survol); }
  if (conseilCase) conseilCase.forEach((s, i) => poserM(K.conseil[i], s));
}

/* ============================================================
   DÉROULÉ DE LA PARTIE
   ============================================================ */
const aMoi = () => aPart() ? JP().aMoi() : state === 'jeu' && partie.etat === 'jeu' && partie.j.trait === acteur() && !Loc.att && !Loc.vir && !gants.occupe && !choix && !(cine.on && !cine.attend) && !(dames() && Da.route) && (!net.on || net.live);
function nouvelle(camp, base, inc) {
  cine.annuler(); cerveau.annuler(); gants.arreter(); lacherTout(); fermerChoix(); const P = partie, tourne = P.local && P.camp !== camp; Loc.arreter(); P.camp = camp; P.j = neuf(); P.coups = []; P.san = []; P.base = base; P.inc = inc; P.t = [base, base]; P.etat = 'jeu'; P.raison = ''; P.gagnant = -1; over = null; conseilCase = null; revue.data = null; carnet.aides = carnet.retours = 0;
  for (const v of vis) { v.tenu = ''; v.couche = false; v.tombe = 0; } camper(); ranger(!!tourne); marquer(); boardDirty = true; sauver();
}
// oriente l'échiquier et les cavaliers selon mon camp
function camper() { table.retourner(!!partie.camp); Ch.orienter(); for (const v of vis) { orienter(v); montrer(v); } document.body.classList.toggle('noirs', !!partie.camp); }
const CADENCE = { libre: [0, 0], 3: [180, 2], 10: [600, 5], 30: [1800, 0] };
function sauver() { if (partie.loin) return Loin.note(); if (net.on) return net.save(); const P = partie; if (state === 'accueil') return; garde(CLE(), P.etat === 'jeu' && P.coups.length ? { coups: P.coups, t: P.t, camp: P.camp, base: P.base, inc: P.inc, style: cfg.style, level: cfg.level, local: P.local } : null); }
function charger(q) { // reprend une partie enregistrée ; rend faux si elle est illisible
  if (q.jeu && q.jeu !== cfg.jeu && JEUX.includes(q.jeu)) { cfg.jeu = q.jeu; poserJeu(); if (echecs()) habiller(); } const camp0 = partie.camp; partie.camp = q.camp ? 1 : 0;
  const j = neuf(), san = []; for (const c of q.coups || []) { const m = typeof c === 'string' && (quatre() ? /^[1-7]$/ : chicane() ? /^[a-i][1-9][hv]?$/ : dames() ? /^\d{1,2}(-\d{1,2}|(x\d{1,2})+)$/ : /^[a-h][1-8][a-h][1-8][nbrq]?$/).test(c) ? j.lire(c) : null; if (!permis(m)) { partie.camp = camp0; return false; } san.push(j.noter(m)); j.jouer(m); }
  cine.annuler(); cerveau.annuler(); gants.arreter(); lacherTout(); fermerChoix(); const P = partie; Loc.arreter(); P.local = ['face', 'passe', 'cote'].includes(q.local) ? q.local : ''; P.loin = q.loin || ''; P.j = j; P.coups = q.coups.slice(); P.san = san; P.t = [num(+q.t[0], -9, 1e6), num(+q.t[1], -9, 1e6)]; P.camp = q.camp ? 1 : 0; P.base = num(+q.base, 0, 1e5); P.inc = num(+q.inc, 0, 600); P.etat = 'jeu'; P.raison = ''; P.gagnant = -1; over = null; Loc.cote = j.trait; for (const v of vis) { v.tenu = ''; v.couche = false; v.tombe = 0; } camper(); ranger(true); marquer(); boardDirty = true; return true;
}
/* Joue un coup légal déjà choisi. `v` est la pièce qui bouge si elle est déjà en main. */
function valider(m, v) {
  if (aPart()) return JP().valider(m, v); if (dames()) return Da.valider(m, v);
  const P = partie, j = P.j, c = j.trait, mien = c === P.camp, uci = j.ecrire(m), san = j.noter(m), pris = j.b[vers(m)] || drap(m) === 1; if (!v) v = vis.find(q => q.sq === de(m)); const zp = drap(m) === 1 ? vers(m) + (c ? 16 : -16) : vers(m), victime = pris ? vis.find(q => q.sq === zp && q !== v) : null; const porte = v && v.tenu; if (v) { v.tenu = ''; v.sq = vers(m); }
  if (msg?.t === 'Échec') taire();
  j.jouer(m); P.coups.push(uci); P.san.push(san); if (P.base) P.t[c] += P.inc; prise = null; survol = -1; conseilCase = null; ranger(false);
  const film = !!victime && !!victime.a && !!v && state === 'jeu' && cine.actif() && P.local !== 'face', plat = P.local === 'face' && cine.actif(); if (film) cine.lancer(v, victime, porte === 'gant');
  else if (victime && victime.a && (vivant() && cfg.cine || plat)) { if (plat) Loc.plonger(...lieu(vers(m))); const w = victime, dl = v && v.a ? Math.max(0, v.a.d - 0.03) : 0; w.a.t = -(dl + 0.20); w.a.d = 0.85; w.a.h = plat ? 0.12 : 0.20; w.a.bonds = 1; w.a.vrille = plat ? 0 : Math.random() < 0.5 ? -1 : 1; setTimeout(() => { if (w.a) { if (plat) return; w.es = 0; w.e = 0.72; exploser(w.x, EPA + 0.03, w.z); if (state !== 'accueil' && vivant()) { snd.boing(monde(w)); snd.cri(monde(w), w.type, w.noir); } } }, dl * 1000); }
  else if (v && vivant() && !v.a) ecraser(v, 0.3);
  const p = v ? (() => { const [x, z] = lieu(vers(m)); return V(x, EPA, z); })() : V(0, EPA, 0), loin = v && v.a ? Math.max(0, v.a.d - 0.05) : 0; if (state !== 'accueil' && !film) { if (pris) setTimeout(() => snd.prise(p), loin * 1000); else snd.pose(p, v ? poids(v) : 1, 1, loin); if (drap(m) === 2) snd.pose(p, 1.1, 0.9, 0.34); }
  if (state === 'accueil') return; if (net.on && mien) net.tell({ k: 'coup', c: uci, n: P.coups.length, t: P.t[c] });
  marquer(); sauver(); drawDom(); boardDirty = true; const f = j.fin(), attente = film ? 0 : loin, suite = () => {
    if (P.j !== j || P.etat !== 'jeu') return; if (f) return finir(f, f === 'mat' ? c : -1);
    if (j.echec()) { setTimeout(() => snd.echec(p), 120 + attente * 1000); { const roi = vis.find(q => q.sq === j.roi[j.trait]); if (roi) faire(roi, 'peur', 1.1, attente); } say('Échec', P.local || !mien ? consigneEchec(j) : '', P.local || !mien ? 3 : 1.5, mien && !P.local ? COL.mint : COL.rose); pulseAll(0.4, 60); }
    else if (pris) { const r = replique(mien ? 'perte' : 'prise', 0.35); if (r) say(who(), r, 2, EMAIL.creme); }
    if (P.local === 'passe') Loc.passer(film ? 380 : attente * 1000 + (victime && vivant() && cfg.cine ? 1250 : 430));
  };
  if (film) cine.apres = suite; else suite(); if (f) return;
  if (!net.on && j.trait !== P.camp) penser();
}
/* ---------- le film d'une prise : la caméra plonge, le vainqueur bondit, le perdant décolle ---------- */
const LE = [['', 'le lapin', 'le border terrier', 'le pingouin', 'la girafe', 'l’éléphante', 'le capybara'], ['', 'le pion', 'le cavalier', 'le fou', 'la tour', 'la dame', 'le roi']];
const nomme = v => cfg.pieces === 'animaux' ? LE[0][v.type] + (v.type === 4 || v.type === 5 ? [' blanche', ' noire'] : [' blanc', ' noir'])[v.noir] : LE[1][v.type], auHasard = l => l[Math.floor(Math.random() * l.length)];
const cine = {
  on: false, t: 0, apres: null, ti: 0, tf: 0, choc: 0, p: new V3(), c: new V3(),
  actif: () => cfg.cine && !CALME.matches,
  cadre(x, z) { // plan rapproché, de trois quarts, tourné vers le centre
    const port = innerWidth < innerHeight, D = port ? 0.46 : 0.34, a = 0.70, l = x > 0.02 ? -0.55 : 0.55; this.c.set(x, H_TABLE + EPA + 0.028, z); this.p.set(x + Math.sin(l) * Math.cos(a) * D, this.c.y + Math.sin(a) * D, z + Math.cos(l) * Math.cos(a) * D);
  },
  approcher(x, z) { if (!this.actif()) return; this.on = true; this.attend = true; this.v = this.w = null; this.t = 0; this.cadre(x, z); if (!xrOn) document.body.classList.add('film'); },
  lancer(v, w, gant) {
    const proche = this.on && this.attend; if (this.on && !proche) this.fin(); const [x, z] = lieu(v.sq); this.on = true; this.attend = false; this.t = 0; this.v = v; this.w = w; this.fait = false; this.choc = 0; this.cadre(x, z); ficher(null); if (!xrOn) document.body.classList.add('film');
    const A = gant ? 0 : xrOn ? 0.15 : 0.5; this.ti = gant ? 0.03 : A + 0.58; this.tf = this.ti + 1.35; if (!gant) { const pose = Math.hypot(v.x - x, v.z - z) < 0.03; if (pose) v.y = EPA + 0.105; glisser(v, x, EPA, z, { h: pose ? 0.025 : 0.12, d: 0.62 }); v.a.t = -A; } v.film = w.film = true; montrer(v); montrer(w);
    const s = Math.random() < 0.5 ? -1 : 1, f = vivant() ? auHasard([{ d: 1.0, h: 0.20, vrille: 2 * s, bonds: 1 }, { d: 1.35, h: 0.055, bonds: 4, plat: 0.6 }, { d: 1.15, h: 0.40, vrille: 3 * s, bonds: 1 }]) : { d: 0.95, h: 0.14, vrille: s, bonds: 1 }; this.plat = f.plat || 0; Object.assign(w.a, f, { t: -(this.ti + 0.42) });
    const t = `${nomme(v)} ${auHasard(['aplatit', 'éjecte', 'catapulte', 'bouscule'])} ${nomme(w)} !`; say(t[0].toUpperCase() + t.slice(1), '', 60, v.noir === partie.camp ? COL.mint : COL.rose);
  },
  // dames : la caméra accompagne le pion de prise en prise
  accompagner(v) { if (!this.actif() || xrOn) return; this.on = this.attend = true; this.v = this.w = null; this.t = 0; this.tf = 14; this.suivre(v); },
  rafle(v, d, f) { const deja = this.on && this.suit === v; if (this.on && !deja) this.fin(); this.on = true; this.attend = this.fait = false; this.v = this.w = null; this.t = 0; this.tf = d; if (!deja) this.suivre(v); this.apres = f; },
  suivre(v) { this.suit = v; this.sx = v.x; this.sz = v.z; this.choc = 0; this.l = v.x > 0.02 ? -0.45 : 0.45; this.plan(); ficher(null); document.body.classList.add('film'); },
  plan() { const D = innerWidth < innerHeight ? 0.44 : 0.36, a = 0.82; this.c.set(this.sx, H_TABLE + EPA + 0.008, this.sz); this.p.set(this.sx + Math.sin(this.l) * Math.cos(a) * D, this.c.y + Math.sin(a) * D, this.sz + Math.cos(this.l) * Math.cos(a) * D); },
  // fait avancer le film et rend le temps à donner aux pièces : ralenti autour du choc
  temps(dt) {
    if (this.on && this.suit) { const k = 1 - Math.exp(-dt * 7), v = this.suit; this.t += dt; this.choc *= Math.exp(-dt * 7); this.sx += (v.x - this.sx) * k; this.sz += (v.z - this.sz) * k; this.plan(); if (this.t >= this.tf) this.fin(); return dt; }
    if (!this.on || this.attend) { if (this.on && (this.t += dt) > 6) this.fin(); return dt; } const d = Math.abs(this.t - this.ti - 0.06), q = dt * (d < 0.16 ? 0.38 : d < 0.34 ? 0.7 : 1); this.t += q; const { v, w } = this;
    if (!this.fait && this.t >= this.ti) { this.fait = true; this.choc = 1; const M = monde(w); if (vivant()) { w.es = 0; w.e = 0.74; w.plat = this.plat; ecraser(v, 0.3); exploser(w.x, EPA + 0.03, w.z, 14); snd.boing(M); snd.cri(M, w.type, w.noir); setTimeout(() => { if (v.sq >= 0 && !v.a) faire(v, 'joie', 1.1); }, 480); } snd.prise(M); pulseAll(0.7, 90); vibre([25, 30, 45]); }
    if (this.fait) { const h = w.a && w.a.t < 0 ? HAUT[w.type] * 0.27 : 0, p = v.perche || 0; if (h !== p) { v.perche = h ? h : Math.abs(p) < 4e-4 ? 0 : p * Math.exp(-dt * 16); if (!v.a) montrer(v); } } // debout sur le perdant aplati
    this.choc *= Math.exp(-dt * 7); if (xrOn) { const k = 1 + 0.75 * lisse(this.ti - 0.5, this.ti - 0.1, this.t) * lisse(this.tf, this.tf - 0.45, this.t); v.loupe = w.loupe = k; if (!v.a) montrer(v); }
    if (this.t >= this.tf) this.fin(); return q;
  },
  fin() { if (!this.on) return; this.on = false; this.suit = null; document.body.classList.remove('film'); if (this.v) taire(); for (const v of [this.v, this.w]) if (v) { v.loupe = 1; v.perche = 0; v.film = false; if (!v.a) montrer(v); } const f = this.apres; this.apres = null; if (f) f(); },
  passer() { const { v, w } = this; if (this.attend) return; if (this.suit) { Da.ranger(true); this.fin(); marquer(); return; } if (v && v.a) v.a.t = Math.max(v.a.t, v.a.d * 0.8); if (w && w.a) w.a.t = Math.max(w.a.t, 0); taire(); this.fin(); },
  annuler() { this.apres = null; Fin.arreter(); this.fin(); },
};
function penser() {
  if (partie.local || partie.loin) return;
  const P = partie, n = P.coups.length, t0 = performance.now(), reste = P.base ? P.t[P.camp ^ 1] : 999; cerveau.demander('bot', [P.coups, cfg.level, cfg.style]).then(async r => {
    const mini = (P.coups.length < 8 ? 500 : 700 + Math.random() * 1100) * (reste < 40 ? 0.35 : 1), d = mini - (performance.now() - t0); if (d > 0) await new Promise(ok => setTimeout(ok, d)); penser.pret = { n, c: r.c }; });
}
// quand la réponse est prête et que la partie tourne, le gant joue
function repondre() {
  const r = penser.pret, P = partie; if (!r || state !== 'jeu' || gants.occupe || cine.on || (dames() && Da.route)) return; penser.pret = null; if (r.n !== P.coups.length || P.etat !== 'jeu' || net.on || P.j.trait === P.camp) return; if (quatre() && Qu.vide > 0) { penser.pret = r; return; } const m = P.j.lire(r.c); if (permis(m)) jouerGant(m);
}
function jouerGant(m) {
  if (aPart()) return JP().gant(m); if (dames()) return Da.gant(m);
  const v = vis.find(q => q.sq === de(m)), [x, z] = lieu(vers(m)), H = HAUT[v.type] - 0.010, h = gene(v, x, z) || partie.j.b[vers(m)] ? 0.12 : 0.045, L = Math.hypot(x - v.x, z - v.z), P = [];
  P.push({ x: v.x, y: v.y + H + 0.055, z: v.z, d: 0.42, arc: 0.03 }, { x: v.x, y: v.y + H, z: v.z, d: 0.15, fait: () => { if (partie.etat !== 'jeu') return gants.arreter(); v.a = null; v.tenu = 'gant'; snd.leve(monde(v)); } });
  P.push({ x, y: EPA + H, z, d: 0.36 + L * 1.1, arc: h, part: () => { if (partie.j.b[vers(m)] || drap(m) === 1) cine.approcher(x, z); }, suit: p => { if (v.tenu !== 'gant') return; v.x = p.x; v.y = Math.max(EPA, p.y - H); v.z = p.z; }, fait: () => { v.y = EPA; v.x = x; v.z = z; valider(m, v); } });
  if (table.pend.isEnabled(false)) { const q = V3.TransformCoordinates(new V3(0.044, 0.114, 0), table.pend.computeWorldMatrix(true)), i = V3.TransformCoordinates(q, table.top.getWorldMatrix().clone().invert()); P.push({ x: i.x, y: i.y + 0.035, z: i.z, d: 0.34, arc: 0.05 }, { x: i.x, y: i.y, z: i.z, d: 0.09, fait: () => snd.clac(V(i.x, i.y, i.z)) }); }
  else P.push({ x: x + 0.01, y: EPA + H + 0.05, z: z - 0.03, d: 0.14 }); P.push({ x: 0.10, y: 0.20, z: -0.62, d: 0.42 }); gants.geste(P);
}
const RAISON = { arrive: 'pion arrivé au bout', coince: 'plus aucun coup possible', bloque: 'plus aucun coup possible', vingtcinq: 'vingt-cinq coups de dames sans prise', finale: 'finale que personne ne peut gagner', aligne: 'quatre à la suite', plein: 'grille pleine', mat: 'échec et mat', pat: 'pat, plus aucun coup possible', materiel: 'plus assez de pièces pour mater', cinquante: 'cinquante coups sans prise ni pion', repetition: 'trois fois la même position', temps: 'temps écoulé', abandon: 'abandon', accord: 'd’un commun accord' };
// sans score, la longueur de la partie donne le ton
const genreFin = f => { const n = partie.coups.length, [c, l] = quatre() ? [15, 34] : chicane() ? [26, 70] : dames() ? [50, 110] : [40, 100]; return !gagnee(f) ? 'normal' : n <= c ? 'large' : n >= l ? 'longue' : 'normal'; };
const QUATRE = [['Quatre, gagné !', 'Quatre à la suite !', 'Et de quatre !', 'Bien alignés !'], ['Quatre, perdu', 'Quatre pour l’autre', 'Tu ne l’as pas vu']];
function finir(raison, gagnant) {
  const P = partie; if (P.etat !== 'jeu') return; P.etat = 'fini'; P.raison = raison; P.gagnant = gagnant; over = gagnant < 0 ? 2 : P.local ? gagnant : gagnant === P.camp ? 0 : 1; cerveau.annuler(); penser.pret = null; lacherTout(); fermerChoix(); for (const v of vis) if (v.tenu) { v.tenu = ''; gants.arreter(); if (v.sq >= 0) reposer(v); } P.loin ? Loin.fini(raison, gagnant) : garde(CLE(), null); if (aPart()) JP().finir(raison); const id = P.loin ? 'loin' + P.loin : P.local ? 'meme' + cfg.jeu : net.on ? 'duo' + net.code : cfg.style + cfg.level + cfg.jeu; if (carnet.table !== id) { carnet.table = id; carnet.manches = [0, 0]; } if (over < 2) carnet.manches[over]++; else { carnet.manches[0] += 0.5; carnet.manches[1] += 0.5; }
  const film = Fin.possible(); // les pièces jouent la fin, voir final.js
  if (over < 2 && !film) { const r = vis.find(v => v.type === 6 && v.noir === (gagnant ^ 1)); if (r) setTimeout(() => { if (P.etat === 'fini' && r.sq >= 0) { r.a = null; r.tombe = 1e-3; r.cote = Math.random() < 0.5 ? -1 : 1; setTimeout(() => snd.roi(monde(r)), 330); } }, 650); }
  Verdict.raz(); if (over < 2) { Verdict.rendre({ d: P.local ? 0 : over, genre: genreFin(raison), style: cfg.style, sansDit: net.on || P.local || !!P.loin, nom: who(), mots: raison === 'aligne' ? QUATRE[over] : raison === 'arrive' ? ARRIVE[over] : null }); setTimeout(() => { if (snd.ok) Verdict.salle(Verdict.par(snd, () => snd.out, 0.5)); }, 900); }
  if (P.local) { say(raison === 'mat' ? 'Échec et mat' : over === 2 ? 'Partie nulle' : raison === 'aligne' ? 'Quatre !' : raison === 'arrive' ? 'Arrivé !' : 'C’est fini', over === 2 ? RAISON[raison] : lesCamp(gagnant) + ' gagnent' + (raison === 'mat' || raison === 'aligne' || raison === 'arrive' ? '' : ', ' + RAISON[raison]), 3); }
  else say(raison === 'mat' ? 'Échec et mat' : over === 2 ? 'Partie nulle' : Verdict.r.mot, over === 2 || !gagnee(raison) ? RAISON[raison] : Verdict.r.cite, 3, over === 1 ? COL.rose : COL.mint); snd.final(P.local && over < 2 ? 0 : over); pulseAll(0.6, 150); marquer(); drawDom(); if (net.on) net.save();
  const d = film && Fin.lancer(gagnant); if (over < 2 && !d) setTimeout(() => { if (P.etat === 'fini') feter(gagnant); }, 900); revue.analyser(); clearTimeout(finir.h); finir.h = setTimeout(() => { Qu.finFilm(); if (state === 'jeu' && P.etat === 'fini') toMenu(); }, d ? d * 1000 : raison === 'aligne' ? 4600 : 3200);
}
function defaire() { // solo : revient à mon dernier choix
  const P = partie; if (net.on || P.loin && !Loin.peutReprendre() || !P.coups.length || (P.etat !== 'jeu' && P.etat !== 'fini') || P.coups.length < (P.camp && !P.local && !P.loin ? 2 : 1)) return; Loc.arreter(); cine.annuler(); cerveau.annuler(); penser.pret = null; gants.arreter(); lacherTout(); fermerChoix(); clearTimeout(finir.h); for (const v of vis) { v.tenu = ''; v.couche = false; v.tombe = 0; }
  let n = P.j.trait === P.camp && !P.local ? 2 : 1; while (n-- && P.coups.length) { P.j.annuler(); P.coups.pop(); P.san.pop(); } if (P.etat === 'fini') { const i = over < 2 ? over : -1; if (i >= 0) carnet.manches[i]--; else { carnet.manches[0] -= 0.5; carnet.manches[1] -= 0.5; } } Qu.finFilm(); P.etat = 'jeu'; over = null; carnet.retours++; conseilCase = null; taire(); ranger(false); marquer(); P.loin ? Loin.recule() : sauver(); drawDom(); boardDirty = true; if (quatre() && P.local === 'face') Loc.rouler(450); else if (P.local === 'passe') { if (P.j.trait !== P.camp) Loc.passer(520); } else if (P.j.trait !== P.camp) penser();
}
function souffler() { if (net.on || partie.local || partie.loin || !aMoi() || souffler.en) return; souffler.en = true; const n = partie.coups.length; say('Hmm…', '', 1.2, EMAIL.creme); cerveau.demander('conseil', [partie.coups, 900]).then(r => { souffler.en = false; if (!r || n !== partie.coups.length || state !== 'jeu') return; carnet.aides++; const m = partie.j.lire(r.c), n4 = partie.j.noter(m); conseilCase = aPart() ? [m] : [de(m), vers(m)]; say(quatre() || chicane() ? n4[0].toUpperCase() + n4.slice(1) : n4, 'le patron te souffle à l’oreille', 2.4, '#7fd6a2'); snd.tick(true); marquer(); }); setTimeout(() => { souffler.en = false; }, 4000); }
function abandonner() { if (partie.etat !== 'jeu') return; const perd = acteur(); demander('Abandonner ?', partie.local ? `C’est au tour des ${nomCamp(perd).toLowerCase()}. ${lesCamp(perd ^ 1)} gagnent.` : net.on ? nomAmi() + ' gagne la partie.' : who() + ' gagne la partie.', [['Oui, j’abandonne', () => { if (state === 'menu') { state = 'jeu'; hidePanel(); } if (net.on) net.tell({ k: 'abandon' }); finir('abandon', perd ^ 1); drawDom(); }], ['Non', () => { if (state === 'menu') { drawDom(); if (xrOn) showPanel('menu'); } }]]); }

/* ---------- question posée au joueur : promotion, nulle, abandon ---------- */
let choix = null;
function demander(titre, sous, liste) { choix = { titre, sous, liste }; $('c-titre').textContent = titre; $('c-sous').textContent = sous; $('c-sous').hidden = !sous; $('c-liste').replaceChildren(...liste.map(([l, f], i) => { const b = document.createElement('button'); b.type = 'button'; b.id = 'choix-' + i; b.textContent = l; b.onclick = () => repondreChoix(f); return b; })); $('choix').hidden = false; $('choix').classList.toggle('envers', titre === 'Promotion' && aPlat() && acteur() === 1); document.body.classList.add('question'); if (xrOn) showPanel('choix'); drawDom(); }
function fermerChoix() { if (!choix) return; choix = null; $('choix').hidden = true; document.body.classList.remove('question'); if (panel.kind === 'choix') hidePanel(); }
function repondreChoix(f) { fermerChoix(); f(); }
const PROMO = [['Dame', 5], ['Tour', 4], ['Fou', 3], ['Cavalier', 2]];

/* ---------- prendre et poser ---------- */
function saisir(v, tenir) { if (!v || !aMoi() || v.noir !== acteur() || v.sq < 0) return false; const prise0 = prise && prise.v; const L = partie.j.legaux(v.sq); if (dames() && !L.length) { Da.oblige(v); return false; } prise = { v, legaux: L }; conseilCase = null; if (vivant() && !(prise0 === v)) { ecraser(v, 0.2); if (!tenir) snd.cri(monde(v), v.type, v.noir); } if (tenir) { v.a = null; v.tenu = 'moi'; snd.leve(monde(v)); } survol = -1; marquer(); return true; }
function survoler(s) { const n = prise && prise.legaux.some(m => dames() ? Da.touche(m, s) : vers(m) === s) ? s : -1; if (n === survol) return false; survol = n; if (cfg.aide > 0) marquer(); return n >= 0; }
function reposer(v) { v.tenu = ''; const [x, z] = lieu(v.sq); glisser(v, x, EPA, z, { fin: () => snd.pose(monde(v), poids(v), 0.6) }); }
// rend vrai si le coup est joué
function tenter(s) {
  if (!prise) return false; if (dames()) return Da.tenter(s); const { v, legaux } = prise, L = legaux.filter(m => vers(m) === s), tenait = v.tenu;
  if (!L.length || !aMoi()) { if (tenait) { reposer(v); if (s >= 0 && s !== v.sq) pulseAll(0.15, 40); } if (!tenait || s === v.sq) { marquer(); return false; } prise = null; marquer(); return false; }
  v.tenu = ''; if (L.length > 1) { const [x, z] = lieu(s); glisser(v, x, EPA, z); prise = null; marquer(); demander('Promotion', 'Que devient ton pion ?', PROMO.map(([n, t]) => [n, () => valider(L.find(m => promo(m) === t), v)])); return true; }
  valider(L[0], v); return true;
}
function lacherTout() { if (prise && prise.v.tenu === 'moi') { prise.v.tenu = ''; if (prise.v.sq >= 0) reposer(prise.v); } prise = null; survol = -1; if (Qu.G) Qu.lacher(); if (Ch.root) Ch.lacher(); for (const h of hands) h.v = null; flat.id = null; flat.cible = -1; ficher(null); marquer(); }

/* ---------- vie de la partie ---------- */
const DEMO = 'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8'.split(' '); // Morphy à l'Opéra de Paris, 1858
let demoT = 0, demoN = 0;
function demo(dt) { const D = quatre() ? DEMO4 : chicane() ? DEMOC : dames() ? DEMOD : DEMO; demoT += dt; if (demoN < D.length ? demoT < 1.5 : demoT < 6) return; demoT = 0; if (demoN >= D.length) { demoN = 0; partie.j.raz(); partie.coups = []; partie.san = []; ranger(false); return; } const m = partie.j.lire(D[demoN++]); if (permis(m)) valider(m); }
function montrerDemo(glisse) { cine.annuler(); cerveau.annuler(); gants.arreter(); lacherTout(); fermerChoix(); const P = partie; Qu.finFilm(); Loc.arreter(); P.local = ''; P.loin = ''; P.camp = 0; P.j = neuf(); P.coups = []; P.san = []; P.etat = 'demo'; P.base = 0; P.t = [600, 600]; over = null; demoT = 0; demoN = 0; for (const v of vis) { v.tenu = ''; v.couche = false; v.tombe = 0; } camper(); ranger(glisse !== true); marquer(); }
function toMenu() { if (state !== 'jeu') return; if (cine.attend) cine.annuler(); cine.fin(); if (state !== 'jeu') return; if (vue === 'reglages') vue = avant; state = 'menu'; document.body.classList.remove('film'); lacherTout(); drawDom(); if (xrOn) showPanel('menu'); }
const tuCommences = () => quatre() ? 'tu commences' : dames() && cfg.pieces === 'animaux' ? 'tu as les capybaras' : 'tu as les blancs';
const tuAs = () => !quatre() && !(dames() && cfg.pieces === 'animaux') ? 'Tu as les noirs' : cfg.pieces === 'animaux' ? 'Tu as les border terriers' : 'Tu as les rouges';
function play(resume) {
  snd.init(); apply(); taire(); hidePanel(); revue.fermer(); eveil(true);
  if (net.on) { state = 'jeu'; if (partie.etat !== 'jeu') demarre = true; if (!net.peerReady) say('En attente de ton ami', 'il doit s’installer aussi', 600); drawDom(); boardDirty = true; return; }
  state = 'jeu'; if (!resume || partie.etat !== 'jeu') { const c = partie.local ? 0 : cfg.camp === 'sort' ? Math.random() < 0.5 ? 0 : 1 : cfg.camp === 'noir' ? 1 : 0; nouvelle(c, ...CADENCE[cfg.pendule]); if (partie.local) { partie.camp && camper(); say(lesCamp(0) + ' commencent', partie.local === 'face' ? quatre() ? 'la grille se tournera vers toi' : 'le téléphone à plat, entre vous' : partie.local === 'passe' ? 'la vue tournera après chaque coup' : 'chacun son tour', 2.2); }
    else say(c ? tuAs() : 'À toi de jouer', c ? who() + ' commence' : xrOn ? quatre() ? 'prends un jeton, lâche-le au-dessus d’une colonne' : chicane() ? 'avance ton pion, ou pose une barrière' : dames() ? 'prends un pion' : 'prends une pièce blanche' : '', 1.8); }
  if (!xrOn && quatre() && !relis('quatre-astuce2')) { garde('quatre-astuce2', 1); setTimeout(() => state === 'jeu' && astuce(matchMedia('(pointer:coarse)').matches ? 'Glisse le doigt jusqu’à ta colonne, puis lâche. Écarte deux doigts pour zoomer.' : 'Clique au-dessus d’une colonne pour lâcher ton jeton.'), partie.local ? 3400 : 1900); }
  if (chicane() && !relis('chicane-astuce')) { garde('chicane-astuce', 1); setTimeout(() => { if (state !== 'jeu') return; if (xrOn) say('Atteins le bord d’en face', 'tourne le poignet pour tourner une barrière', 4); else astuce(matchMedia('(pointer:coarse)').matches ? 'Atteins le bord d’en face avant l’autre. Touche une case pour avancer, ou fais glisser une barrière dans une rainure.' : 'Atteins le bord d’en face avant l’autre. Clique une case pour avancer, ou une rainure pour poser une barrière.', 8000); }, partie.local ? 3400 : 1900); }
  if (dames() && !relis('dames-astuce')) { garde('dames-astuce', 1); setTimeout(() => state === 'jeu' && !xrOn && astuce('Prendre est obligatoire : les pions qui le peuvent s’éclairent. Touche la case d’arrivée, la rafle se fait toute seule.'), partie.local ? 3400 : 1900); }
  if (!xrOn && echecs() && matchMedia('(pointer:coarse)').matches && !relis('echecs-zoom')) { garde('echecs-zoom', 1); setTimeout(() => state === 'jeu' && astuce('Écarte deux doigts pour zoomer. Glisse à côté des pièces pour te déplacer.'), partie.local ? 3400 : 1900); }
  { const f = partie.etat === 'jeu' && !cine.on && partie.j.fin(); if (f) return finir(f, gagnee(f) ? partie.j.trait ^ 1 : -1); }
  if (partie.j.trait !== partie.camp && !gants.occupe) penser(); marquer(); drawDom(); boardDirty = true;
}
function reprendreSauvee(meme) { const k = meme === true ? Loc.cle() : CLE(), q = relis(k); if (!q) return; if (OPTIONS[1].v.some(v => v[0] === q.style)) cfg.style = q.style; if ([0, 1, 2, 3].includes(q.level)) cfg.level = q.level; if (!charger(q)) { garde(k, null); montrerDemo(); drawDom(); return; } play(true); }
function pause() { if (state !== 'jeu') return; if (choix && choix.titre === 'Promotion') { const v = vis.find(q => q.type === 1 && q.noir === acteur() && q.sq >= 0 && Math.hypot(q.x - lieu(q.sq)[0], q.z - lieu(q.sq)[1]) > 0.01); fermerChoix(); if (v) reposer(v); } else if (choix && partie.loin) fermerChoix(); toMenu(); }
function home() { dezoomer(); guide(false); taire(); revue.fermer(); eveil(false); hidePanel(); clearTimeout(finir.h); if (vue === 'reglages') vue = 'accueil'; if (net.on) { state = 'menu'; lacherTout(); drawDom(); return; } state = 'accueil'; if (!xrOn) { table.freeze(false); table.root.position.setAll(0); table.root.rotation.y = 0; table.freeze(true); } if (ENTREE && cfg.jeu !== ENTREE) { cfg.jeu = ENTREE; poserJeu(); if (echecs()) habiller(); } montrerDemo(); drawDom(); }

/* ---------- relire la partie : le tournant, les erreurs ---------- */
const revue = {
  data: null, i: 0,
  analyser() { const C = partie.coups.slice(), n = this.n = (this.n || 0) + 1; this.data = { C, e: [], best: [], fini: false }; if (C.length < 2) { this.data = null; return; } cerveau.demander('relire', [C, C.length > 90 ? 70 : 110], (i, s, b) => { if (n !== this.n || !this.data) return; this.data.e[i] = s; this.data.best[i] = b; if (i % 6 === 0) this.maj(); }).then(() => { if (n === this.n && this.data) { this.data.fini = true; this.bilan(); this.maj(); drawDom(); if (panel.kind) dessiner(); } }); },
  perte(k) { const d = this.data, a = d.e[k], b = d.e[k + 1]; if (a === undefined || b === undefined) return 0; const q = v => clamp(v, -900, 900), s = k % 2 ? -1 : 1; return Math.max(0, (q(a) - q(b)) * s); },
  bilan() { const d = this.data; d.moi = [0, 0]; d.tous = [[0, 0], [0, 0]]; let m = 90; d.tournant = -1; d.C.forEach((_, k) => { const p = this.perte(k); if (p >= 110) d.tous[k % 2][p >= 250 ? 0 : 1]++; if (k % 2 === partie.camp) { if (p >= 250) d.moi[0]++; else if (p >= 110) d.moi[1]++; } if (p > m) { m = p; d.tournant = k; } }); },
  ouvrir(k) { if (!this.data) return; Fin.arreter(); state = 'revue'; clearTimeout(finir.h); taire(); lacherTout(); for (const v of vis) { v.couche = false; v.tombe = 0; } this.fin = partie.etat; $('revue').hidden = false; this.aller(k === undefined ? 0 : k); drawDom(); if (xrOn) showPanel('revue'); },
  aller(i) { const d = this.data, P = partie; this.i = i = clamp(i, 0, d.C.length); const j = neuf(d.C.slice(0, i)), avance = i - P.j.pile.length; P.j = j; for (const v of vis) { v.couche = false; v.px = v.pz = 0; } ranger(false); if (!aPart()) snd.pose(V(0, EPA, 0), 1, 0.7, 0.2); conseilCase = null; const k = i - 1; if (k >= 0 && this.perte(k) >= 60 && d.best[k] && d.best[k] !== d.C[k]) { const m = d.best[k]; conseilCase = quatre() ? [+m - 1] : chicane() ? [neuf(d.C.slice(0, k)).lire(m)] : dames() ? (L => [L[0], L[L.length - 1]])(Da.cases(m)) : [M.laCase(m), M.laCase(m.slice(2))]; } marquer(); this.maj(); },
  texte() {
    const d = this.data, k = this.i - 1; if (k < 0) return ['Position de départ', d.fini ? 'Avance coup par coup, ou va droit au tournant.' : 'Le patron relit la partie…']; const qui = partie.local ? nomCamp(k % 2) : k % 2 === partie.camp ? 'Toi' : who(), t = quatre() ? `${k + 1}. ${partie.san[k]}` : `${(k >> 1) + 1}${k % 2 ? '… ' : '. '}${partie.san[k]}`; if (d.e[k + 1] === undefined) return [t, qui + '. Le patron relit la partie…']; const p = this.perte(k), b = d.best[k]; let s = '';
    if (p >= 60 && b && b !== d.C[k]) { const j = neuf(d.C.slice(0, k)); s = `${p >= 250 ? 'Grosse erreur' : p >= 110 ? 'Erreur' : 'Imprécision'}. Mieux : ${j.noter(j.lire(b))}, en vert.`; } else s = b === d.C[k] ? 'Le meilleur coup.' : 'Bon coup.'; return [t, `${qui}. ${s}`];
  },
  jauge() { const e = this.data && this.data.e[this.i]; return e === undefined ? 50 : clamp(50 + 50 * Math.tanh(e / 420), 3, 97); }, // part des blancs
  maj() { if (state !== 'revue') return; const [a, b] = this.texte(), d = this.data; $('r-coup').textContent = a; $('r-note').textContent = b; $('r-jauge').firstChild.style.width = this.jauge() + '%'; $('r-av').disabled = this.i === 0; $('r-ap').disabled = this.i === d.C.length; $('r-tour').disabled = !(d.tournant >= 0); $('r-tour').textContent = d.fini && d.tournant < 0 ? 'Pas de tournant net' : 'Le tournant'; if (panel.kind === 'revue') dessiner(); },
  fermer() { $('revue').hidden = true; if (state === 'revue') { partie.j = neuf(this.data.C); conseilCase = null; state = 'menu'; ranger(false); marquer(); } },
  terminer() { this.fermer(); drawDom(); if (xrOn) showPanel('menu'); },
};
const bilan = () => { const d = revue.data, n = partie.coups.length, [a, b] = carnet.manches, f = x => String(x).replace('.5', '½').replace(/^0½/, '½'); const nb = ([g, e]) => g + e ? `${g + e}${g ? `, dont ${g} grosse${g > 1 ? 's' : ''}` : ''}` : 'aucune, bravo'; return [['Fin', RAISON[partie.raison] || ''], ['Coups', `${Math.ceil(n / 2)}`], ...(partie.local ? [0, 1].map(c => ['Erreurs des ' + nomCamp(c).toLowerCase(), d && d.tous ? nb(d.tous[c]) : d ? 'le patron relit…' : 'aucune, bravo']) : d && d.moi ? [['Tes erreurs', d.moi[0] + d.moi[1] ? `${d.moi[0] + d.moi[1]}${d.moi[0] ? `, dont ${d.moi[0]} grosse${d.moi[0] > 1 ? 's' : ''}` : ''}` : 'aucune, bravo']] : d ? [['Tes erreurs', 'le patron relit…']] : []), ...(carnet.aides ? [['Coups soufflés', `${carnet.aides}`]] : []), ...(a + b > 1 ? [['Manches', `${f(a)} à ${f(b)}`]] : [])]; };

/* ============================================================
   MANETTES ET MAINS : on prend la pièce entre les doigts,
   ou de loin en la visant.
   ============================================================ */
const mkHand = side => ({ side, src: null, ok: false, main: false, p: new V3(), q: new Q4(), ro: new V3(), rd: new V3(), rq: new Q4(), bout: new V3(), l: new V3(), sq: false, tr: false, b4: false, b5: false, ax: 0, ay: 0, v: null, near: null, loin: false, point: null, ray: null, hot: null, drag: null, vx: 0, vz: 0 });
const hands = [mkHand('left'), mkHand('right')], mRay = table.lum('rayon', COL.mint, 0.55), mBout = table.lum('bout', '#fff4d6', 0.9), mAnneau = table.lum('anneau', COL.mint, 0.9);
for (const h of hands) {
  h.point = BABYLON.MeshBuilder.CreateSphere('bout', { diameter: 0.007, segments: 8 }, scene); h.point.material = mBout; h.point.isVisible = false; h.point.isPickable = false;
  h.ray = BABYLON.MeshBuilder.CreateCylinder('rayon', { height: 1, diameterTop: 0.0012, diameterBottom: 0.004, tessellation: 8 }, scene); h.ray.bakeTransformIntoVertices(BABYLON.Matrix.Translation(0, 0.5, 0)); h.ray.material = mRay; h.ray.isVisible = false; h.ray.isPickable = false; h.ray.rotationQuaternion = new Q4();
  h.halo = BABYLON.MeshBuilder.CreateTorus('halo', { diameter: 1, thickness: 0.07, tessellation: 32 }, scene); h.halo.material = mAnneau; h.halo.parent = table.top; h.halo.isVisible = false; h.halo.isPickable = false;
}
function pulse(h, a, ms) { const g = h.src && h.src.gamepad, act = g && g.hapticActuators && g.hapticActuators[0]; if (act && act.pulse) try { act.pulse(clamp(a, 0, 1), ms); } catch (e) { } }
function pulseAll(a, ms) { for (const h of hands) pulse(h, a, ms); }
const doigt = (f, src, n, ref) => { const j = src.hand && src.hand.get(n), p = j && f.getJointPose && f.getJointPose(j, ref); return p ? p.transform.position : null; };
function readPads(frame, ref) {
  for (const h of hands) { h.ok = false; h.src = null; }
  for (const src of frame.session.inputSources) {
    if (src.handedness === 'none') continue; const h = hands[src.handedness === 'left' ? 0 : 1], sq0 = h.sq, tr0 = h.tr; h.src = src; h.main = !!src.hand; h.ax = h.ay = 0; h.aDown = h.bDown = false;
    const a = frame.getPose(src.targetRaySpace, ref); if (a) { const p = a.transform.position, m = a.transform.matrix, o = a.transform.orientation; h.ro.set(p.x, p.y, p.z); h.rd.set(-m[8], -m[9], -m[10]); h.rq.set(o.x, o.y, o.z, o.w); }
    if (h.main) { // mains nues : pincer pour prendre
      const p = doigt(frame, src, 'thumb-tip', ref), i = doigt(frame, src, 'index-finger-tip', ref); if (!p || !i) continue; const d = Math.hypot(p.x - i.x, p.y - i.y, p.z - i.z); h.bout.set((p.x + i.x) / 2, (p.y + i.y) / 2, (p.z + i.z) / 2); h.p.copyFrom(h.bout); h.sq = h.tr = sq0 ? d < 0.028 : d < 0.018; h.ecart = d; h.ok = true; h.ray0 = !!a;
    } else {
      const g = src.gripSpace && frame.getPose(src.gripSpace, ref); if (!g || !a) continue; const p = g.transform.position; h.p.set(p.x, p.y, p.z); h.bout.copyFrom(h.ro).addInPlaceFromFloats(h.rd.x * 0.035, h.rd.y * 0.035, h.rd.z * 0.035); h.ok = h.ray0 = true;
      const b = src.gamepad ? src.gamepad.buttons : [], val = i => b[i] ? b[i].value || +b[i].pressed : 0, dn = i => !!(b[i] && b[i].pressed), v = Math.max(val(1), val(0)); h.sq = sq0 ? v > 0.35 : v > 0.55; h.tr = val(0) > 0.5; h.aDown = dn(4) && !h.b4; h.b4 = dn(4); h.bDown = dn(5) && !h.b5; h.b5 = dn(5); const x = src.gamepad ? src.gamepad.axes : []; h.ax = Math.abs(x[2] || 0) > 0.15 ? x[2] : 0; h.ay = Math.abs(x[3] || 0) > 0.15 ? x[3] : 0;
    }
    h.sqDown = h.sq && !sq0; h.trDown = h.tr && !tr0;
  }
  for (const h of hands) if (!h.ok) { h.sq = h.tr = h.sqDown = h.trDown = false; }
}
// du monde vers le plateau (la table ne tourne que sur elle-même)
function versPlateau(p, o, dir) { const r = table.root, a = r.rotation.y, c = Math.cos(a), s = Math.sin(a), dx = dir ? p.x : p.x - r.position.x, dz = dir ? p.z : p.z - r.position.z; o.set(c * dx - s * dz, dir ? p.y : p.y - r.position.y - H_TABLE, s * dx + c * dz); return o; }
// pièce visée par un rayon (repère du plateau)
const _o = new V3(), _d = new V3();
function viser(o, d, ok) {
  if (aPlat()) { const t = (EPA - o.y) / d.y, sol = [o.x + d.x * t, o.z + d.z * t], s = caseDe(...sol); return { v: s >= 0 && vis.find(v => v.sq === s && ok(v)) || null, sol }; } // vue du dessus : la case fait foi
  let best = null, bt = 1e9; const n = d.x * d.x + d.z * d.z; for (const v of vis) { if (v.sq < 0 || !ok(v) || n < 1e-9) continue; const t = ((v.x - o.x) * d.x + (v.z - o.z) * d.z) / n; if (t < 0 || t > bt) continue; const q = Math.hypot(o.x + d.x * t - v.x, o.z + d.z * t - v.z), y = o.y + d.y * t - v.y; if (q < PIED[v.type] * 1.2 && y > -0.004 && y < HAUT[v.type] + 0.004) { best = v; bt = t; } }
  const t = (EPA - o.y) / d.y, sol = d.y < -1e-3 && t > 0 ? [o.x + d.x * t, o.z + d.z * t] : null; if (!best && sol) { const s = caseDe(...sol); if (s >= 0) best = vis.find(v => v.sq === s && ok(v)) || null; } return { v: best, sol };
}
const mienne = v => v.noir === acteur();
// pause en AR : le bouton au milieu du petit tableau, touché du doigt ou visé
const PAUSE_Y = 196; let pauseVisee = false, viseeA = -1e9; const _po = new V3(), _pd = new V3();
function viserPause(h) {
  if (state !== 'jeu' || !board.m.isVisible || !h.ok) return false; const y = board.h * (0.5 - PAUSE_Y / board.ph); board.m.computeWorldMatrix(true).invertToRef(_inv);
  V3.TransformCoordinatesToRef(h.bout, _inv, _po); const sur = Math.hypot(_po.x, _po.y - y) < 0.030 && Math.abs(_po.z) < 0.022; if (sur && !h.sonne) { h.sonne = true; snd.tick(false); pulse(h, 0.4, 30); pause(); return true; } if (!sur && Math.abs(_po.z) > 0.04) h.sonne = false;
  if (!h.ray0) return false; V3.TransformCoordinatesToRef(h.ro, _inv, _po); V3.TransformNormalToRef(h.rd, _inv, _pd); const t = -_po.z / _pd.z; if (!(t > 0 && t < 4) || Math.hypot(_po.x + _pd.x * t, _po.y + _pd.y * t - y) > 0.042) return false;
  h.near = null; viseeA = performance.now(); rayon(h, t); if (h.sqDown || h.trDown) { snd.tick(false); pulse(h, 0.4, 30); pause(); } return true;
}
function tenirAR(h, dt) {
  if (aPart()) return JP().tenir(h, dt);
  const l = versPlateau(h.bout, h.l), moi = aMoi(); h.halo.isVisible = false;
  if (h.v) { // pièce en main
    const v = h.v; if (v.tenu !== 'moi') { h.v = null; return; }
    if (!h.sq) { h.v = null; pulse(h, 0.35, 16); tenter(caseDe(v.x, v.z)); return; } // avant de suivre la main : ouvrir les doigts ne décale pas la pièce
    let tx, ty, tz;
    if (h.loin) { versPlateau(h.ro, _o); versPlateau(h.rd, _d, true); const { sol } = viser(_o, _d, () => false); if (sol) { h.sx = clamp(sol[0], -0.45, 0.45); h.sz = clamp(sol[1], -0.32, 0.32); } tx = h.sx; tz = h.sz; ty = EPA + 0.035; }
    else { const k = Math.exp(-dt * 10); h.dx *= k; h.dy *= k; h.dz *= k; tx = l.x + h.dx; ty = l.y - HAUT[v.type] + 0.012 + h.dy; tz = l.z + h.dz; ty = Math.max(ty, surface(tx, tz)); }
    const k = 1 - Math.exp(-dt * (h.loin ? 16 : 45)), x0 = v.x, z0 = v.z; v.x += (tx - v.x) * k; v.y += (ty - v.y) * k; v.z += (tz - v.z) * k; const s = 1 - Math.exp(-dt * 9), hh = v.y - surface(v.x, v.z); v.px += (clamp((v.z - z0) / dt * 0.22, -0.3, 0.3) * Math.min(1, hh * 30) - v.px) * s; v.pz += (clamp(-(v.x - x0) / dt * 0.22, -0.3, 0.3) * Math.min(1, hh * 30) - v.pz) * s;
    if (survoler(caseDe(v.x, v.z))) pulse(h, 0.18, 10);
    return;
  }
  if (viserPause(h)) return;
  let best = null, bd = 0.042, loin = false; const pres = Math.abs(l.x) < 0.32 && Math.abs(l.z) < 0.33 && l.y < 0.24;
  if (moi && !hands.some(o => o.v)) {
    if (pres) { for (const v of vis) if (v.sq >= 0 && mienne(v) && l.y < EPA + HAUT[v.type] + 0.07) { const d = Math.hypot(l.x - v.x, l.z - v.z) + Math.max(0, l.y - EPA - HAUT[v.type]) * 0.5 - (h.near === v ? 0.006 : 0); if (d < bd) { bd = d; best = v; } } }
    else if (h.ray0) { versPlateau(h.ro, _o); versPlateau(h.rd, _d, true); best = viser(_o, _d, mienne).v; loin = !!best; }
  }
  h.ray.isVisible = false; if (!pres && h.ray0 && (moi || state === 'jeu')) { versPlateau(h.ro, _o); versPlateau(h.rd, _d, true); const t = (EPA - _o.y) / _d.y; if (_d.y < 0 && t > 0 && t < 3 && Math.abs(_o.x + _d.x * t) < 0.55 && Math.abs(_o.z + _d.z * t) < 0.4) { rayon(h, best ? Math.max(0.05, Math.hypot(best.x - _o.x, EPA + HAUT[best.type] * 0.6 - _o.y, best.z - _o.z)) : t); } }
  if (best && best !== h.near) pulse(h, 0.10, 8); if (best !== h.near) { designee = best; boardDirty = true; } h.near = best; if (!best) return;
  h.halo.isVisible = true; h.halo.position.set(best.x, EPA + 0.0015, best.z); const e = PIED[best.type] * 2.25; h.halo.scaling.set(e, 0.02, e);
  if (h.sqDown && saisir(best, true)) { h.v = best; h.loin = loin; h.sx = best.x; h.sz = best.z; h.dx = best.x - l.x; h.dy = best.y - (l.y - HAUT[best.type] + 0.012); h.dz = best.z - l.z; h.halo.isVisible = false; pulse(h, 0.45, 18); }
}
function rayon(h, L) { h.ray.isVisible = true; h.ray.position.copyFrom(h.ro); h.ray.scaling.y = L; Q4.FromUnitVectorsToRef(V3.UpReadOnly, _d.copyFrom(h.rd).normalize(), h.ray.rotationQuaternion); }

/* ---------- placement dans la pièce ---------- */
function placeFront() { const c = xr.baseExperience.camera, f = c.getForwardRay().direction, l = Math.hypot(f.x, f.z) || 1, fx = f.x / l, fz = f.z / l; table.root.position.set(c.position.x + fx * 0.72, cfg.support === 'table' ? clamp(c.position.y - 0.42 - H_TABLE, -0.4, 0.4) : 0, c.position.z + fz * 0.72); table.root.rotation.y = Math.atan2(-fx, -fz); }
function place(dt) {
  const R = table.root, libre = cfg.support === 'table'; if (!libre) R.position.y = 0;
  for (const h of hands) {
    if (!h.ok) { h.drag = null; continue; } const yaw = Math.atan2(-h.rd.x, -h.rd.z);
    if (h.sq && !h.hot && !hands.some(o => o !== h && o.drag)) {
      if (!h.drag) h.drag = { x: h.p.x, y: h.p.y, z: h.p.z, yaw, rx: R.position.x, ry: R.position.y, rz: R.position.z, a: R.rotation.y }; const d = h.drag; let a = h.main ? 0 : yaw - d.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); const ox = d.rx - d.x, oz = d.rz - d.z, c = Math.cos(a), s = Math.sin(a);
      R.position.x = h.p.x + c * ox + s * oz; R.position.z = h.p.z - s * ox + c * oz; R.rotation.y = d.a + a; if (libre) R.position.y = clamp(d.ry + h.p.y - d.y, -0.7, 0.7); break;
    } h.drag = null; const f = xr.baseExperience.camera.getForwardRay().direction, l = Math.hypot(f.x, f.z) || 1, fx = f.x / l, fz = f.z / l;
    if (h.side === 'left') { R.position.x += (-fz * h.ax - fx * h.ay) * dt * 0.6; R.position.z += (fx * h.ax - fz * h.ay) * dt * 0.6; } else { R.rotation.y -= h.ax * dt * 1.1; if (libre) R.position.y = clamp(R.position.y - h.ay * dt * 0.25, -0.7, 0.7); }
  }
}
function placed() { table.freeze(true); pulseAll(0.4, 30); if (attente) { const f = attente; attente = null; f(); } else { state = 'menu'; showPanel('menu'); drawDom(); } }
let attente = null;

/* ============================================================
   PANNEAU 3D ET ARDOISE
   ============================================================ */
function mkPanel(name, w, h, pw, ph) {
  const m = BABYLON.MeshBuilder.CreatePlane(name, { width: w, height: h, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene), t = new BABYLON.DynamicTexture(name, { width: pw, height: ph }, scene, true), mt = new BABYLON.StandardMaterial(name, scene);
  t.hasAlpha = true; mt.diffuseTexture = t; mt.emissiveTexture = t; mt.opacityTexture = t; mt.disableLighting = true; mt.emissiveColor = BABYLON.Color3.White(); mt.diffuseColor = BABYLON.Color3.Black(); mt.specularColor = BABYLON.Color3.Black(); mt.imageProcessingConfiguration = new BABYLON.ImageProcessingConfiguration(); m.material = mt; m.parent = table.top; m.isVisible = false; m.isPickable = false; return { m, t, w, h, pw, ph, g: t.getContext(), btn: [], kind: '' };
}
const panel = mkPanel('panneau', 0.66, 0.517, 1200, 940), board = mkPanel('ardoise', 0.40, 0.12, 1040, 312);
panel.m.position.set(0, 0.50, -0.36); panel.m.rotation.x = -0.14; board.m.position.set(0, 0.235, -0.44); board.m.rotation.x = -0.30;
const FONT = 'Jost, Futura, system-ui, sans-serif', AFFICHE = '"Abril Fatface", Didot, Georgia, serif', EMAIL = { vert: '#133a2b', vert2: '#245843', creme: '#f4ecd8', doux: '#b9c9ba', encre: '#12281e', filet: 'rgba(244,236,216,.34)', buis: '#e9cf9c', ebene: '#2a1812' };
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function text(g, s, x, y, size, w = 400, c = EMAIL.creme, al = 'left', f = FONT, max) { g.font = `${w} ${size}px ${f}`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y, max); }
function wrap(g, s, x, y, w, size, lh, c) { g.font = `400 ${size}px ${FONT}`; let l = ''; for (const m of (s || '').split(' ')) { if (g.measureText(l + m).width > w && l) { text(g, l, x, y, size, 400, c); y += lh; l = ''; } l += m + ' '; } if (l) text(g, l, x, y, size, 400, c); }
function button(P, x, y, w, h, label, on, fn, strong, sub) {
  const g = P.g, id = label + x + y, hot = hands.some(o => o.hot && o.hot.id === id), full = strong || on; rr(g, x, y, w, h, 12); g.fillStyle = full ? (hot ? '#ffffff' : EMAIL.creme) : hot ? EMAIL.vert2 : 'rgba(0,0,0,0)'; g.fill(); if (!full) { g.lineWidth = 2; g.strokeStyle = EMAIL.filet; g.stroke(); } const c = full ? EMAIL.encre : EMAIL.creme;
  if (sub) { text(g, label, x + 24, y + h * 0.36, 46, 400, c, 'left', AFFICHE); text(g, sub, x + 24, y + h * 0.72, 28, 400, full ? '#3d5247' : EMAIL.doux); } else text(g, label, x + w / 2, y + h / 2 + 2, strong ? 42 : 32, full ? 600 : 400, c, 'center', FONT, w - 18); P.btn.push({ x, y, w, h, fn, id });
}
function backdrop(P) { const g = P.g; g.clearRect(0, 0, P.pw, P.ph); rr(g, 3, 3, P.pw - 6, P.ph - 6, 26); g.fillStyle = EMAIL.vert; g.fill(); rr(g, 19, 19, P.pw - 38, P.ph - 38, 16); g.lineWidth = 3; g.strokeStyle = EMAIL.filet; g.stroke(); P.btn = []; }
const camps = () => partie.camp ? [[EMAIL.ebene, EMAIL.creme], [EMAIL.buis, EMAIL.ebene]] : [[EMAIL.buis, EMAIL.ebene], [EMAIL.ebene, EMAIL.creme]];
const heure = s => { s = Math.max(0, s); if (s < 20 && partie.base) return s.toFixed(1).replace('.', ','); const t = partie.base ? Math.ceil(s) : Math.floor(s), h = Math.floor(t / 3600); return (h ? h + ':' + String(Math.floor(t / 60) % 60).padStart(2, '0') : Math.floor(t / 60)) + ':' + String(t % 60).padStart(2, '0'); };
let page = 'menu';
function dessiner() { panel.kind === 'menu' ? drawMenu() : panel.kind === 'placement' ? drawPlacement() : panel.kind === 'choix' ? drawChoix() : panel.kind === 'revue' && drawRevue(); }
function drawMenu() {
  const P = panel, g = P.g, Mg = 60, W = P.pw - Mg * 2, vif = partie.etat === 'jeu', fini = partie.etat === 'fini'; backdrop(P); const opt = k => OPTIONS.find(o => o.k === k);
  const row = (o, y, h = 68) => { text(g, o.label, Mg, y + h / 2, 32, 400, EMAIL.doux, 'left', FONT, page === 'reglages' ? 390 : 310); const x0 = page === 'reglages' ? 470 : 380, ww = P.pw - Mg - x0, n = o.v.length, bw = (ww - (n - 1) * 10) / n; o.v.forEach((v, i) => button(P, x0 + i * (bw + 10), y, bw, h, v[1], cfg[o.k] === v[0], () => setOpt(o.k, v[0]))); };
  if (page === 'reglages') { text(g, 'Réglages', Mg, 92, 66, 400, EMAIL.creme, 'left', AFFICHE); button(P, P.pw - Mg - 210, 52, 210, 76, 'Retour', false, () => { page = 'menu'; dessiner(); }); { const L = options().filter(o => !['level', 'style', 'camp', 'pendule'].includes(o.k)), p = Math.min(92, 600 / L.length); let y = 172; for (const o of L) { row(o, y, Math.min(68, p - 10)); y += p; } } if (cfg.pieces === 'animaux' && echecs()) button(P, P.pw - Mg - 330, P.ph - 150, 330, 92, 'Qui est qui ?', false, () => { page = 'qui'; dessiner(); }); if (perf.fps) text(g, `${perf.fps} images/s`, Mg, P.ph - 66, 28, 400, EMAIL.doux); P.t.update(); return; }
  if (page === 'qui') { text(g, 'Qui est qui ?', Mg, 92, 66, 400, EMAIL.creme, 'left', AFFICHE); button(P, P.pw - Mg - 210, 52, 210, 76, 'Retour', false, () => { page = 'reglages'; dessiner(); }); text(g, 'Clairs pour les blancs, sombres pour les noirs', Mg, 176, 34, 400, EMAIL.doux); [6, 5, 4, 3, 2, 1].forEach((t, i) => { const y = 252 + i * 112; g.fillStyle = EMAIL.filet; g.fillRect(Mg, y - 50, W, 1.5); tracer(g, t, Mg, y - 36, 76, COL.mint); text(g, ROLE[t], Mg + 100, y + 4, 44, 600); text(g, BETE[t], 470, y + 4, 44); }); P.t.update(); return; }
  { const onglets = !vif && (!net.on || net.host); text(g, over !== null ? ['Gagné !', 'Perdu', 'Partie nulle'][over] : vif ? 'Pause' : net.on ? 'Table ' + net.code : quatre() ? 'Quatre' : nomJeu(), Mg, 98, 78, 400, EMAIL.creme, 'left', AFFICHE, onglets ? 370 : 1000); if (onglets) opt('jeu').v.forEach((v, i) => button(P, 452 + i * 175, 56, 163, 80, v[0] === 'quatre' ? 'Quatre' : v[1], cfg.jeu === v[0], () => setOpt('jeu', v[0]))); } let y = 178; const [cA, cB] = camps(), go = P.ph - 160;
  if (net.on || vif || fini) {
    const w = (W - 14) / 2, h = net.on ? 200 : 150; [[cA, 'Toi', vif && partie.base ? heure(partie.t[partie.camp]) : fini ? carnet.manches[0] : '', 'Installe-toi'], [cB, who(), vif && partie.base ? heure(partie.t[partie.camp ^ 1]) : fini ? carnet.manches[1] : '', net.cut ? 'Liaison coupée' : net.peerReady ? 'Prêt, il t’attend' : 'S’installe']].forEach((t, i) => { const x = Mg + i * (w + 14), mid = y + h / 2; rr(g, x, y, w, h, 12); g.fillStyle = t[0][0]; g.fill(); text(g, t[1], x + 32, net.on ? mid - 30 : mid, 60, 400, t[0][1], 'left', AFFICHE); if (net.on) text(g, t[3], x + 32, mid + 46, 34, 400, t[0][1]); text(g, `${t[2]}`.replace('.5', '½'), x + w - 32, mid + 4, 84, 400, t[0][1], 'right', AFFICHE); }); y += h + 28;
  }
  if (fini) { for (const [l, v] of bilan()) { text(g, l, Mg, y + 26, 34, 400, EMAIL.doux); text(g, v, P.pw - Mg, y + 26, 38, 600, EMAIL.creme, 'right'); g.fillStyle = EMAIL.filet; g.fillRect(Mg, y + 52, W, 1.5); y += 62; } if (revue.data) button(P, Mg, go - 100, W, 82, 'Revoir la partie', false, () => revue.ouvrir(0)); }
  else if (vif) { const n = partie.san.length; text(g, n ? `Dernier coup : ${partie.san[n - 1]}` : 'La partie commence.', Mg, y + 30, 42); y += 84; const L = net.on ? [['Proposer la nulle', proposerNulle], ['Abandonner', abandonner]] : [['Reprendre mon coup', () => { play(true); defaire(); }], ['Souffle-moi un coup', () => { play(true); setTimeout(souffler, 60); }], ['Abandonner', abandonner]], w = (W - 14 * (L.length - 1)) / L.length; L.forEach(([l, f], i) => button(P, Mg + i * (w + 14), y, w, 96, l, false, f)); y += 124; if (net.on) text(g, voix.err ? 'Micro refusé. Quitte l’AR pour l’autoriser.' : 'La partie reprend quand vous êtes là tous les deux.', Mg, y + 20, 34, 400, EMAIL.doux); }
  else if (!net.on) { const o = opt('style'), bw = (W - 14) / 2; o.v.forEach((v, i) => button(P, Mg + (i % 2) * (bw + 14), y + (i >> 1) * 124, bw, 110, v[1], cfg.style === v[0], () => setOpt('style', v[0]), false, v[2])); y += 262; for (const k of ['level', 'camp', 'pendule']) { row(opt(k), y); y += 84; } }
  else { row(opt('pendule'), y); if (!net.host) { g.fillStyle = 'rgba(19,58,43,.6)'; } y += 100; text(g, voix.err ? 'Micro refusé. Quitte l’AR pour l’autoriser.' : net.host ? 'La partie démarre quand vous êtes prêts tous les deux.' : nomAmi() + ' règle la pendule. La partie démarre à deux.', Mg, y + 26, 34, 400, EMAIL.doux); }
  button(P, Mg, go, 300, 104, vif ? 'Reprendre' : net.on ? 'Je suis prêt' : fini ? 'Revanche' : 'Jouer', false, () => play(vif), true); let x = Mg + 314;
  const small = [...(net.on ? [[voix.mic ? 'Micro ouvert' : 'Micro coupé', 210, () => voix.toggle()]] : fini ? [['Changer', 170, () => { montrerDemo(); partie.etat = 'idle'; drawMenu(); }]] : vif ? [['Recommencer', 210, () => play(false)]] : []), ['Réglages', 170, () => { page = 'reglages'; dessiner(); }], ['Déplacer', 170, () => { table.freeze(false); state = 'placement'; showPanel('placement'); }], ['Quitter', 0, () => xr.baseExperience.exitXRAsync()]];
  for (const [l, w, f] of small) { const ww = w || P.pw - Mg - x; button(P, x, go, ww, 104, l, false, f); x += ww + 12; } P.t.update();
}
function drawPlacement() {
  const P = panel, g = P.g, libre = cfg.support === 'table'; backdrop(P); text(g, 'Place le jeu', 60, 98, 74, 400, EMAIL.creme, 'left', AFFICHE);
  const bw = (P.pw - 134) / 2; button(P, 60, 160, bw, 118, 'Guéridon', !libre, () => setOpt('support', 'gueridon'), false, 'une table de bistrot apparaît'); button(P, 74 + bw, 160, bw, 118, 'Ma vraie table', libre, () => setOpt('support', 'table'), false, 'pose le jeu sur ta table');
  const L = [['Gâchette ou pincement', libre ? 'déplace, et règle la hauteur' : 'le jeu suit ta main'], ['Stick gauche', 'avancer, reculer, décaler'], ['Stick droit', libre ? 'tourner, monter, descendre' : 'tourner'], ['Pause, sortie, réglages', 'le bouton du tableau, ou B']]; L.forEach((l, i) => { const y = 350 + i * 84; text(g, l[0], 60, y, 38, 600); text(g, l[1], 540, y, 38, 400, EMAIL.doux); g.fillStyle = EMAIL.filet; g.fillRect(60, y + 40, P.pw - 120, 1.5); });
  button(P, 60, P.ph - 178, P.pw - 120, 118, 'C’est bien placé', false, placed, true); P.t.update();
}
function drawChoix() { const P = panel, g = P.g, c = choix; if (!c) return; backdrop(P); text(g, c.titre, P.pw / 2, 250, 90, 400, EMAIL.creme, 'center', AFFICHE); if (c.sous) text(g, c.sous, P.pw / 2, 350, 42, 400, EMAIL.doux, 'center'); const n = c.liste.length, w = (P.pw - 120 - (n - 1) * 16) / n; c.liste.forEach(([l, f], i) => button(P, 60 + i * (w + 16), 460, w, 190, l, false, () => repondreChoix(f), true)); P.t.update(); }
function drawRevue() {
  const P = panel, g = P.g, [a, b] = revue.texte(), d = revue.data; backdrop(P); const j = revue.jauge() / 100, W = P.pw - 120; rr(g, 60, 70, W, 26, 13); g.save(); g.clip(); g.fillStyle = EMAIL.ebene; g.fillRect(60, 70, W, 26); g.fillStyle = EMAIL.buis; g.fillRect(60, 70, W * j, 26); g.restore(); text(g, a, P.pw / 2, 240, 110, 400, EMAIL.creme, 'center', AFFICHE, W); g.textAlign = 'left'; wrap(g, b, 60, 380, W, 46, 58, EMAIL.creme); text(g, `${revue.i} / ${d.C.length}`, P.pw - 60, 530, 34, 400, EMAIL.doux, 'right');
  button(P, 60, 590, (W - 16) / 2, 130, 'Précédent', false, () => revue.aller(revue.i - 1)); button(P, 76 + (W - 16) / 2, 590, (W - 16) / 2, 130, 'Suivant', false, () => revue.aller(revue.i + 1), true); if (d.tournant >= 0) button(P, 60, 740, (W - 16) / 2, 120, 'Le tournant', false, () => revue.aller(d.tournant + 1)); button(P, 76 + (W - 16) / 2, 740, (W - 16) / 2, 120, 'Terminer', false, () => revue.terminer()); P.t.update();
}
function showPanel(k) { page = 'menu'; if (!xrOn) return; panel.kind = k; panel.m.isVisible = true; board.m.isVisible = false; for (const h of hands) { h.hot = null; h.drag = null; h.halo.isVisible = false; } dessiner(); }
function hidePanel() { panel.kind = ''; panel.m.isVisible = false; for (const h of hands) { h.ray.isVisible = false; h.hot = null; } }
function drawBoard() {
  const P = board, g = P.g, m = P.pw / 2, H = P.ph; g.clearRect(0, 0, P.pw, H);
  if (msg && performance.now() < msg.until) { rr(g, 4, 4, P.pw - 8, H - 8, 26); g.fillStyle = EMAIL.vert; g.fill(); rr(g, 18, 18, P.pw - 36, H - 36, 16); g.lineWidth = 3; g.strokeStyle = EMAIL.filet; g.stroke(); text(g, msg.t, m, msg.sub ? 122 : 158, 112, 400, msg.c, 'center', AFFICHE, P.pw - 90); if (msg.sub) text(g, msg.sub, m, 234, 50, 400, EMAIL.creme, 'center', FONT, P.pw - 80); }
  else {
    msg = null; if (designee && echecs() && cfg.pieces === 'animaux') { const v = designee; rr(g, 4, 4, P.pw - 8, H - 8, 26); g.fillStyle = EMAIL.vert; g.fill(); tracer(g, v.type, 44, 52, 210, COL.mint); text(g, ROLE[v.type], 290, 116, 118, 400, EMAIL.creme, 'left', AFFICHE); text(g, BETE[v.type], 294, 226, 60, 400, EMAIL.doux, 'left', FONT, P.pw - 330); P.t.update(); return; }
    const [a, b] = camps(), c = partie.camp, n = partie.san, der = k => n.length ? (n[n.length - 1 - ((n.length - 1 - k) & 1)] || '').replace('colonne', 'col.').replace('barrière', 'barr.') : '', val = k => partie.base ? heure(partie.t[k]) : der(k); rr(g, 4, 4, P.pw - 8, H - 8, 26); g.save(); g.clip(); g.fillStyle = a[0]; g.fillRect(0, 0, m, H); g.fillStyle = b[0]; g.fillRect(m, 0, m, H); const t = partie.j.trait === c ? 0 : 1; g.fillStyle = COL.mint; if (partie.etat === 'jeu') g.fillRect(t * m, H - 26, m, 26); g.restore();
    const alerte = echecs() && partie.etat === 'jeu' && partie.j.echec();
    text(g, alerte && !t ? 'Échec' : 'Toi', 48, 78, 52, 400, a[1]); text(g, alerte && t ? 'Échec' : who(), m + 44, 78, 52, 400, b[1]); text(g, val(c), m / 2 - 16, 190, 128, 400, a[1], 'center', AFFICHE, m - 130); text(g, val(c ^ 1), m * 1.5 + 16, 190, 128, 400, b[1], 'center', AFFICHE, m - 130); g.beginPath(); g.arc(m, PAUSE_Y, 46, 0, 7); g.fillStyle = pauseVisee ? COL.mint : EMAIL.vert; g.fill(); g.lineWidth = 4; g.strokeStyle = EMAIL.creme; g.stroke(); g.fillStyle = pauseVisee ? EMAIL.vert : EMAIL.creme; g.fillRect(m - 16, PAUSE_Y - 20, 11, 40); g.fillRect(m + 5, PAUSE_Y - 20, 11, 40); if (partie.base) { text(g, der(c), m - 40, 78, 48, 400, a[1], 'right'); text(g, der(c ^ 1), P.pw - 44, 78, 48, 400, b[1], 'right'); }
  } P.t.update();
}
// chaque jeu a son entrée dans la bibliothèque : …/echecs/#dames ouvre directement les dames, sans le choix du jeu
const ENTREE = JEUX.includes(location.hash.slice(1)) ? location.hash.slice(1) : '';
/* le menu du casque, commun aux jeux Ludaro : bouton « Menu », ou B ou Y */
const enPartie = () => partie.etat === 'jeu' && state !== 'placement';
const casque = MenuCasque({
  scene, mains: () => hands, tete: () => xr.baseExperience.camera, pulse, tic: () => snd.tick(false), quitter: () => xr.baseExperience.exitXRAsync(), theme: { fond: EMAIL.vert, fond2: '#1c4a37', texte: EMAIL.creme, doux: EMAIL.doux, filet: EMAIL.filet, fort: EMAIL.creme, surFort: EMAIL.encre, rayon: COL.mint, police: FONT, affiche: AFFICHE, rond: 12 }, panneau: panel.m,
  pret: () => xrOn && !needPlace && !choix && state !== 'accueil', enJeu: () => state === 'jeu', pause, auto: () => state === 'menu' && panel.kind === 'menu' && page === 'menu' && partie.etat === 'jeu',
  discret: () => state === 'jeu' && board.m.isVisible, occupee: h => !!h.v || !!h.drag, ou: p => V3.TransformCoordinatesToRef(new V3(-0.43, 0.24, -0.30), table.top.computeWorldMatrix(true), p),
  perte: jeux => net.on && jeux ? `Tu quittes la table et ${nomAmi()} se retrouve seul.` : '',
  menu: () => {
    const vif = enPartie(), n = partie.san.length, reglages = () => { showPanel('menu'); page = 'reglages'; dessiner(); }, bouger = () => { table.freeze(false); state = 'placement'; showPanel('placement'); };
    return {
      titre: vif ? 'Pause' : 'Menu', fort: vif && { t: 'Reprendre', f: () => play(true) },
      infos: vif ? `Contre ${who()}. ${n ? 'Dernier coup : ' + partie.san[n - 1] + '.' : 'La partie commence.'}${net.on ? ' Elle reprend quand vous êtes prêts tous les deux.' : ''}` : '',
      liste: [
        ...(vif && !net.on ? [{ t: 'Recommencer', sur: { t: 'Recommencer ?', x: 'La partie en cours sera perdue.', oui: 'Oui, recommencer' }, f: () => play(false) }, { t: 'Changer d’adversaire', sur: { t: 'Changer d’adversaire ?', x: 'La partie en cours sera perdue.', oui: 'Oui, changer' }, f: () => { montrerDemo(); partie.etat = 'idle'; state = 'menu'; sauver(); showPanel('menu'); drawDom(); } }, n && { t: 'Reprendre mon coup', f: () => { play(true); defaire(); } }, { t: 'Souffle-moi un coup', f: () => { play(true); setTimeout(souffler, 60); } }] : []),
        vif && net.on && { t: 'Proposer la nulle', f: proposerNulle }, vif && { t: 'Abandonner', f: abandonner },
        net.on && { t: voix.mic ? 'Couper le micro' : 'Ouvrir le micro', f: () => { voix.toggle(); return true; } },
        ...(state === 'placement' ? [{ t: 'Remettre devant moi', f: () => { placeFront(); } }] : state === 'menu' ? [{ t: 'Déplacer le jeu', f: bouger }, { t: 'Réglages', f: reglages }] : [])]
    };
  }
});
const _inv = new BABYLON.Matrix();
function pointPanel() {
  let changed = false; panel.m.computeWorldMatrix(true).invertToRef(_inv);
  for (const h of hands) {
    const prev = h.hot; h.hot = null; let len = 0.3; if (h.ok && h.ray0) { V3.TransformCoordinatesToRef(h.ro, _inv, _o); V3.TransformNormalToRef(h.rd, _inv, _d); const t = -_o.z / _d.z; if (t > 0 && t < 5) { const x = (_o.x + _d.x * t) / panel.w, y = (_o.y + _d.y * t) / panel.h; if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) { len = t; const px = (x + 0.5) * panel.pw, py = (0.5 - y) * panel.ph; h.hot = panel.btn.find(b => px > b.x && px < b.x + b.w && py > b.y && py < b.y + b.h) || null; } } rayon(h, len); } else h.ray.isVisible = false;
    if ((prev && prev.id) !== (h.hot && h.hot.id)) { changed = true; if (h.hot) pulse(h, 0.1, 6); }
  }
  for (const h of hands) if (h.ok && h.hot && h.trDown) { const f = h.hot.fn; h.sqDown = h.trDown = false; pulse(h, 0.35, 14); snd.tick(false); f(); return; } if (changed) dessiner();
}

/* ============================================================
   SANS CASQUE : glisser une pièce, ou toucher la pièce puis la case
   ============================================================ */
const flat = { cible: -1, idc: null, id: null, x: 0, y: 0, bouge: false, doigt: false, deja: false };
function rayEcran(x, y) { const r = canvas.getBoundingClientRect(), k = engine.getHardwareScalingLevel(), q = scene.createPickingRay((x - r.left), (y - r.top), BABYLON.Matrix.IdentityReadOnly, cam); versPlateau(q.origin, _o); versPlateau(q.direction, _d, true); return [_o, _d]; }
/* Zoom : deux doigts écartés, molette, et un doigt pour se promener une fois zoomé.
   Le point de l'échiquier sous les doigts reste sous les doigts. */
const zoom = { z: 1, x: 0, y: 0, vif: false }, doigts = new Map(), ZMAX = 3.6; let pince = null, balade = null;
const borner = () => { zoom.z = clamp(zoom.z, 1, ZMAX); const m = 1 - 1 / zoom.z; if (quatre()) { zoom.x = clamp(zoom.x, -0.17 * m, 0.17 * m); zoom.y = clamp(zoom.y, -0.20 * m, 0.20 * m); return; } zoom.x = clamp(zoom.x, -0.30 * m, 0.30 * m); zoom.y = clamp(zoom.y, -0.34 * m, 0.30 * m); };
function viserCam(p, c) { // position et cible de la caméra, zoom compris ; en s'approchant on descend un peu pour voir les figurines
  if (quatre()) { const k = 1 / zoom.z; c.set(vueC.c.x + zoom.x, vueC.c.y + zoom.y, vueC.c.z); p.set(c.x + (vueC.p.x - vueC.c.x) * k, c.y + (vueC.p.y - vueC.c.y) * k, c.z + (vueC.p.z - vueC.c.z) * k); return; } // la grille est debout : on se promène dans son plan
  const dx = vueC.p.x - vueC.c.x, dy = vueC.p.y - vueC.c.y, dz = vueC.p.z - vueC.c.z, D = Math.hypot(dx, dy, dz) / zoom.z, a = Math.asin(dy / Math.hypot(dx, dy, dz)) - (aPlat() ? 0 : 0.26 * lisse(1, 2.6, zoom.z)); c.set(vueC.c.x + zoom.x, vueC.c.y, vueC.c.z + zoom.y); p.set(c.x, c.y + Math.sin(a) * D, c.z + Math.cos(a) * D);
}
const _p = new V3(), _c = new V3(), poserCam = () => { viserCam(_p, _c); cam.position.copyFrom(_p); cam.vu = cam.vu || new V3(); cam.vu.copyFrom(_c); cam.setTarget(_c); cam.computeWorldMatrix(true); scene.updateTransformMatrix(true); };
const solSous = (x, y) => { const [o, d] = rayEcran(x, y); if (quatre()) { const t = (ZP1 - o.z) / d.z; return t > 0 ? [o.x + d.x * t, o.y + d.y * t] : null; } const t = (EPA - o.y) / d.y; return d.y < -1e-3 && t > 0 ? [o.x + d.x * t, o.z + d.z * t] : null; };
function accrocher(x, y, G) { for (let k = 0; k < 3; k++) { poserCam(); const g = solSous(x, y); if (!g || !G) return; zoom.x += G[0] - g[0]; zoom.y += G[1] - g[1]; borner(); } poserCam(); }
function voirZoom() { $('dezoom').hidden = zoom.z < 1.03; }
function zoomer(x, y, z, G) { const g = G || solSous(x, y); zoom.z = clamp(z, 1, ZMAX); accrocher(x, y, g); voirZoom(); }
const dezoomer = () => { zoom.z = 1; zoom.x = zoom.y = 0; voirZoom(); };
const milieu = () => { const [a, b] = [...doigts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; };
const zoomable = () => !xrOn && !choix && (state === 'jeu' || state === 'revue');
function lacherDoigt() { if (flat.id !== null && prise) { if (flat.bouge) reposer(prise.v); prise = null; survol = -1; marquer(); } flat.id = null; flat.cible = -1; balade = null; }
canvas.addEventListener('pointerdown', e => {
  if (aPart()) return JP().doigt(e, 'bas');
  if (!zoomable()) return; if (cine.on && !cine.attend) { cine.passer(); return; } if (Fin.on && state === 'jeu') { clearTimeout(finir.h); return toMenu(); } doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
  if (doigts.size === 2) { lacherDoigt(); poserCam(); const m = milieu(); pince = { d: m.d, z: zoom.z, G: solSous(m.x, m.y) }; ficher(null); return; } if (doigts.size > 2) return;
  flat.x = e.clientX; flat.y = e.clientY; flat.bouge = false; flat.cible = -1; const promener = () => { balade = zoom.z > 1.03 ? { id: e.pointerId, G: solSous(e.clientX, e.clientY) } : null; }; if (state !== 'jeu') return promener();
  const [o, d] = rayEcran(e.clientX, e.clientY), tout = viser(o, d, () => true), q = viser(o, d, mienne); ficher(tout.v);
  if (prise && q.sol && aMoi()) { // le coup part quand le doigt se lève, pour ne rien jouer par erreur en zoomant
    const s = caseDe(...q.sol), adv = viser(o, d, v => !mienne(v)).v, va = k => prise.legaux.some(m => dames() ? Da.touche(m, k) : vers(m) === k), c = adv && va(adv.sq) && !(dames() && va(s)) ? adv.sq : s; if (va(c) && (!q.v || q.v.sq !== prise.v.sq)) { flat.cible = c; flat.idc = e.pointerId; return promener(); } }
  const deja = prise && prise.v === q.v; if (q.v && saisir(q.v, false)) { flat.id = e.pointerId; flat.deja = deja; flat.doigt = e.pointerType === 'touch'; vibre(8); } else { if (prise) { prise = null; marquer(); } promener(); }
});
function suivre(x, y) { const [o, d] = rayEcran(x, y - (flat.doigt ? aPlat() && acteur() ? -46 : 46 : 0)), { sol } = viser(o, d, () => false); if (!sol) return; flat.sx = clamp(sol[0], -0.42, 0.42); flat.sz = clamp(sol[1], -0.3, 0.3); if (survoler(caseDe(flat.sx, flat.sz))) vibre(6); }
canvas.addEventListener('pointerleave', e => { if (aPart()) JP().doigt(e, 'sort'); });
canvas.addEventListener('pointermove', e => {
  if (aPart()) return JP().doigt(e, 'bouge');
  const w = doigts.get(e.pointerId); if (!w) return; w.x = e.clientX; w.y = e.clientY;
  if (pince) { if (doigts.size === 2) { const m = milieu(); zoomer(m.x, m.y, pince.z * m.d / pince.d, pince.G); } return; }
  const loin = Math.hypot(e.clientX - flat.x, e.clientY - flat.y); if (balade && balade.id === e.pointerId) { if (loin > 8) flat.cible = -1; if (loin > 8 || balade.on) { balade.on = true; accrocher(e.clientX, e.clientY, balade.G); } return; } if (flat.cible >= 0 && loin > 14) flat.cible = -1;
  if (e.pointerId !== flat.id || !prise) return; if (!flat.bouge && loin < 7) return; const v = prise.v; if (!flat.bouge) { flat.bouge = true; v.a = null; v.tenu = 'moi'; snd.leve(monde(v)); } suivre(e.clientX, e.clientY);
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => {
  if (aPart()) return JP().doigt(e, n === 'pointerup' ? 'haut' : 'annule');
  if (!doigts.delete(e.pointerId)) return; if (pince) { if (!doigts.size) pince = null; return; } if (balade && balade.id === e.pointerId) { const b = balade.on; balade = null; if (b) return; }
  if (flat.cible >= 0 && flat.idc === e.pointerId) { const c = flat.cible; flat.cible = -1; if (n === 'pointerup') { ficher(null); tenter(c); } return; }
  if (e.pointerId !== flat.id) return; flat.id = null; if (!prise) return; if (flat.bouge) { const s = caseDe(flat.sx, flat.sz); ficher(null); if (!tenter(n === 'pointerup' ? s : -1)) { prise = null; marquer(); } } else if (flat.deja) { prise = null; ficher(null); marquer(); }
});
canvas.addEventListener('wheel', e => { if (!zoomable()) return; e.preventDefault(); poserCam(); zoomer(e.clientX, e.clientY, zoom.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.010 : 0.0016))); }, { passive: false });
$('dezoom').onclick = dezoomer;

/* ---------- qui est qui ---------- */
let designee = null;
function ficher(v) { // fiche de la pièce touchée, avec les animaux
  designee = v; clearTimeout(ficher.h); const f = $('fiche'), on = v && echecs() && cfg.pieces === 'animaux'; boardDirty = true; f.hidden = !on; f.className = on && aPlat() && acteur() === 1 ? 'envers' : ''; if (!on) return; const n = BETE[v.type]; f.innerHTML = `${icone(v.type)}<div><b>${ROLE[v.type]}</b>${aPlat() ? '' : ', ' + n}<span>${MARCHE[v.type]}</span></div>`; ficher.h = setTimeout(() => ficher(null), 6000);
}
function astuce(t, d = 5000) { const f = $('fiche'); f.className = 'mot'; f.textContent = t; f.hidden = false; clearTimeout(ficher.h); ficher.h = setTimeout(() => ficher(null), d); }
$('g-liste').innerHTML = [6, 5, 4, 3, 2, 1].map(t => `<tr><td>${icone(t)}${ROLE[t]}</td><td>${BETE[t]}</td></tr>`).join('');
const guide = on => { $('guide').hidden = !on; document.body.classList.toggle('guide', on); if (on) $('g-ok').focus(); }; $('qui').onclick = () => guide(true); $('g-ok').onclick = () => guide(false);

function flatUpdate(dt) { if (flat.id === null || !flat.bouge || !prise || prise.v.tenu !== 'moi') return; const v = prise.v, k = 1 - Math.exp(-dt * 24), w = doigts.get(flat.id);
  if (w && zoom.z > 1.05) { const b = 46, mx = w.x < b ? -1 : w.x > innerWidth - b ? 1 : 0, my = w.y < b + 40 ? -1 : w.y > innerHeight - b - 30 ? 1 : 0; if (mx || my) { zoom.x += mx * dt * 0.22; zoom.y += my * dt * 0.22; borner(); poserCam(); suivre(w.x, w.y); } } // tenue au bord : la vue défile
  v.x += (flat.sx - v.x) * k; v.z += (flat.sz - v.z) * k; v.y += (EPA + 0.032 - v.y) * k; }
var vibre = ms => { if (!xrOn && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } };
let veille = null;
async function eveil(on) { try { if (on && navigator.wakeLock && !veille) { veille = await navigator.wakeLock.request('screen'); veille.addEventListener('release', () => { veille = null; }); } else if (!on && veille) await veille.release(); } catch (e) { } }
document.addEventListener('visibilitychange', () => { if (document.hidden) sauver(); else { lastT = performance.now(); if (state === 'jeu') eveil(true); const R = Loin.R; if (R && state === 'jeu' && !choix && R.coups.length > partie.coups.length && !gants.occupe) Loin.ouvrir(R.id); else if (vue === 'loin') drawDom(); } });

/* Caméra : l'échiquier remplit au mieux la place libre de l'écran. */
const vueC = { p: new V3(), c: new V3(), k: '' };
function cadrer() {
  if (quatre()) return Qu.cadrer(); if (aPlat()) return Loc.cadrer();
  const w = innerWidth, h = innerHeight, port = w < h, rev = state === 'revue', ch = chicane(), key = w + 'x' + h + rev + cfg.jeu; if (vueC.k === key) return; vueC.k = key; const bas = rev && w < 900 ? 215 : 72, haut = port ? 74 : 20, asp = w / h, tan = Math.tan(cam.fov / 2), pitch = ch ? port ? 1.17 : 1.04 : dames() ? port ? 1.27 : 1.14 : port ? 1.02 : h < 480 ? 1.05 : 0.97, X = port ? 0.262 : 0.30, pts = []; for (const x of [-X, X]) for (const [y, z] of [[0, 0.26], [EPA + (dames() ? 0.01 : 0.05), 0.26], [EPA, -0.26], [EPA + (dames() ? 0.01 : 0.09), -0.21]]) pts.push([x, y, z]); if (ch) for (const x of [-0.25, 0.25]) pts.push([x, 0, 0.300], [x, 0.031, -0.296]); else if (port) for (const x of [-0.25, 0.25]) pts.push([x, 0, 0.322], [x, 0.076, -0.291]); // les rangées de pièces prises
  const cp = Math.cos(pitch), sp = Math.sin(pitch), t = [2 * haut / h - 1, 1 - 2 * bas / h].map(v => v); let D = 1, off = 0; const lim = [-1 + 2 * bas / h, 1 - 2 * haut / h], mx = 1 - 16 / w; // bornes verticales en NDC
  for (let k = 0; k < 40; k++) { let lo = 9, hi = -9, xm = 0; for (const [x, y, z] of pts) { const dy = y - D * sp, dz = z - off - D * cp, f = -(dy * sp + dz * cp), u = dy * cp - dz * sp, v = u / (f * tan); lo = Math.min(lo, v); hi = Math.max(hi, v); xm = Math.max(xm, Math.abs(x / (f * tan * asp))); } const s = Math.max(xm / mx, (hi - lo) / (lim[1] - lim[0])); D *= 1 + (s - 1) * 0.6; off += ((lim[0] + lim[1]) / 2 - (hi + lo) / 2) * D * tan * 0.5 / sp; }
  vueC.p.set(0, H_TABLE + D * sp, off + D * cp); vueC.c.set(0, H_TABLE, off);
}

/* ============================================================
   FLUIDITÉ
   ============================================================ */
const perf = { q: 0, n: 0, slow: 0, t: 0, fps: 0, hz: 60, rest: 2 }, KEY = () => 'echecs-q-' + (xrOn ? 'ar' : 'ecran');
function setQuality(q) { perf.q = q; perf.rest = 2; perf.n = perf.slow = perf.t = 0; table.quality(q); if (xrOn) { const s = xr && xr.baseExperience.sessionManager.session, l = s && s.renderState && s.renderState.baseLayer; if (l && 'fixedFoveation' in l) l.fixedFoveation = [0.3, 0.7, 1, 1][q]; } else engine.setHardwareScalingLevel(BASE * [1, 1.15, 1.4, 1.9][q]); }
function startQuality() { let q = 0; if (cfg.gfx === 'fluide') q = 2; else if (cfg.gfx === 'auto') q = clamp(+relis(KEY()) || 0, 0, 3); if (!xrOn) perf.hz = 60; setQuality(q); }
function watch(raw) { if (raw > 0.5) return; perf.n++; perf.t += raw; if (raw > 1.35 / perf.hz) perf.slow++; if (perf.t < 1.5) return; perf.fps = Math.round(perf.n / perf.t); const bad = perf.slow / perf.n; perf.n = perf.slow = perf.t = 0; if (perf.rest > 0) { perf.rest--; return; } if (cfg.gfx === 'auto' && bad > 0.25 && perf.q < 3) { setQuality(perf.q + (perf.fps < perf.hz * 0.5 && perf.q < 2 ? 2 : 1)); garde(KEY(), perf.q); } }

/* ============================================================
   BOUCLE
   ============================================================ */
let lastT = performance.now(), needPlace = 0, orbite = 0, shown = '', tacT = 0, hudT = 0;
function pendule(dt) {
  const P = partie; if (state === 'jeu' && P.etat === 'jeu' && P.coups.length && (!net.on || net.live)) {
    const c = P.j.trait; if (P.base) { P.t[c] -= dt; if (P.t[c] <= 0 && (!net.on || c === P.camp || P.t[c] < -4)) { P.t[c] = 0; if (net.on && c === P.camp) net.tell({ k: 'temps' }); finir('temps', c ^ 1); } } else if (!P.loin) P.t[c] += dt;
    if (P.base && (tacT += dt) > 0.5) { tacT = 0; pendule.h = !pendule.h; snd.tac(V(0.40, 0.05, -0.095), pendule.h); }
  } const c = P.camp, on = P.etat === 'jeu' && P.coups.length ? (P.j.trait === c ? 0 : 1) : -1; table.pendule(P.base ? [P.t[c], P.t[c ^ 1]] : P.etat === 'demo' ? [600, 600] : [3600 - P.t[c] % 3600, 3600 - P.t[c ^ 1] % 3600], on);
}
function update(now) {
  const raw = (now - lastT) / 1000, dt = Math.min(0.1, Math.max(0.001, raw)); lastT = now; watch(raw); Qu.decor(); Loc.majQ(dt);
  if (xrOn) {
    const sm = xr.baseExperience.sessionManager; if (sm.session.visibilityState === 'hidden') { if (net.on) net.setReady(false); return; } if (sm.currentFrame) { casque.avant(); readPads(sm.currentFrame, sm.referenceSpace); }
    if (needPlace && xr.baseExperience.camera.position.y > 0.3 && --needPlace === 0) { placeFront(); table.root.setEnabled(true); showPanel('placement'); }
    for (const h of hands) h.ray.isVisible = false; casque.image(); if (panel.m.isVisible && !casque.ouvert) pointPanel();
    if (state === 'placement' && !casque.ouvert) { place(dt); if (hands.some(h => h.ok && h.aDown)) placed(); }
    else if (state === 'jeu') { if (hands.some(h => h.ok && h.bDown)) pause(); if (state === 'jeu' && !choix) for (const h of hands) if (h.ok && state === 'jeu') tenirAR(h, dt); else if (h.v) { h.v = null; if (prise) { reposer(prise.v); prise = null; marquer(); } } }
    for (const h of hands) { const p = h.ok && !h.main && state === 'jeu' && !h.v; h.point.isVisible = p; if (p) h.point.position.copyFrom(h.bout); if (state !== 'jeu') h.halo.isVisible = false; }
  } else { flatUpdate(dt); if (state === 'accueil') demo(dt); }
  if (net.on) duo(dt); if (state === 'jeu') { repondre(); Loin.tic(dt); gants.update(dt); } if (net.on || !cine.on || cine.attend) pendule(dt); animer(cine.temps(dt)); ami.update(net.on && net.peerReady && !!net.pose, net.pose, dt, xrOn); if (net.on) ami.habit.vivre(net.autre || Id.inconnu(), voix.niveau(), dt, xrOn);
  if (xrOn) { board.m.isVisible = state === 'jeu' && !panel.m.isVisible; const x = net.on ? -0.40 : 0; board.m.position.x = x; board.m.rotation.y = -x * 0.9; if (msg && now > msg.until) boardDirty = true; if (pauseVisee !== performance.now() - viseeA < 90) { pauseVisee = !pauseVisee; boardDirty = true; } hudT += dt; if (partie.base && partie.etat === 'jeu' && hudT > (Math.min(...partie.t) < 20 ? 0.1 : 0.5)) { hudT = 0; boardDirty = true; } if (boardDirty && board.m.isVisible) { boardDirty = false; drawBoard(); } }
  else {
    const port = innerWidth < innerHeight; let k = 1 - Math.exp(-dt * 5); if (state === 'jeu' || state === 'menu' || state === 'revue') cadrer();
    if (state === 'accueil') { vueC.k = ''; orbite += dt; const a = 0.5 + Math.sin(orbite * 0.10) * 0.55, d = port ? 1.05 : 0.98, s = port ? 0 : 0.24; vueC.p.set(Math.sin(a) * d, H_TABLE + d * (port ? 0.62 : 0.55), Math.cos(a) * d); vueC.c.set(-Math.cos(a) * s, H_TABLE - (port ? 0.26 : 0.03), Math.sin(a) * s); if (quatre()) { const b = 0.16 + Math.sin(orbite * 0.10) * 0.42, D = port ? 1.36 : 0.98, S = port ? 0 : 0.21; vueC.p.set(Math.sin(b) * D, H_TABLE + (port ? 0.30 : 0.34), Math.cos(b) * D); vueC.c.set(-Math.cos(b) * S, H_TABLE + (port ? -0.10 : 0.14), Math.sin(b) * S); } }
    if (!cam.vu || matchMedia('(prefers-reduced-motion:reduce)').matches) { k = 1; cam.vu = vueC.c.clone(); } if (state === 'accueil') { _p.copyFrom(vueC.p); _c.copyFrom(vueC.c); } else if (Fin.on && state !== 'revue') { _p.copyFrom(Fin.p); _c.copyFrom(Fin.c); k = 1 - Math.exp(-dt * 4.5); } else if (cine.on) { _p.copyFrom(cine.p); _c.copyFrom(cine.c); const w = cine.w; if (w && cine.fait) { _c.x += clamp(w.x - _c.x, -0.05, 0.05); _c.z += clamp(w.z - _c.z, -0.03, 0.03); _c.y += clamp(w.y - EPA, 0, 0.05); } k = 1 - Math.exp(-dt * 7.5); } else if (Qu.film) { const f = Qu.camera(dt); _p.copyFrom(f.p); _c.copyFrom(f.c); k = 1 - Math.exp(-dt * 4); } else { viserCam(_p, _c); if (Loc.plonge) { Loc.camera(dt, _p, _c); k = 1 - Math.exp(-dt * 10); } if (Loc.vir) { Loc.virer(dt, _p, _c); k = 1; } } if (pince || balade) k = 1; V3.LerpToRef(cam.position, _p, k, cam.position); V3.LerpToRef(cam.vu, _c, k, cam.vu); if (cine.on && cine.choc > 0.02) { const q = cine.choc * 0.006; cam.position.x += Math.sin(now * 0.09) * q; cam.position.y += Math.sin(now * 0.13) * q; } cam.setTarget(cam.vu); hud();
  }
  if (snd.ctx) { const c = scene.activeCamera; snd.listener(c.globalPosition, c.getForwardRay(1).direction, V3.UpReadOnly); }
}
function hud() {
  const P = partie, c = P.camp, ch = chicane(), m = ch ? 0 : P.j.materiel() * (c ? -1 : 1), nm = k => `${P.j.r[k]} barrière${P.j.r[k] > 1 ? 's' : ''}`, d = [ch && nm(0) + nm(1), heure(P.t[c]), heure(P.t[c ^ 1]), m, P.j.trait, P.etat, who(), P.coups.length, net.on, cfg.pieces, cfg.jeu, P.local, P.loin && Loin.temps(P.j.trait) + Loin.peutReprendre()].join('|'); if (d === shown) return; shown = d; const sans = aPart() && !P.base, tr = P.etat === 'jeu' ? P.j.trait : -1; $('tm').textContent = sans ? tr === c ? 'à jouer' : '' : heure(P.t[c]); $('tb').textContent = sans ? tr === (c ^ 1) ? P.local ? 'à jouer' : net.on ? 'joue' : 'réfléchit' : '' : heure(P.t[c ^ 1]); $('am').textContent = ch ? nm(c) : m > 0 ? '+' + m : ''; $('ab').textContent = ch ? nm(c ^ 1) : m < 0 ? '+' + -m : ''; $('nb').textContent = who(); $('nm').textContent = P.local ? nomCamp(c) : 'Toi'; if (P.loin) { $('tm').textContent = Loin.temps(c); $('tb').textContent = Loin.temps(c ^ 1); }
  if (echecs() && tr >= 0 && P.j.echec()) $(tr === c ? 'nm' : 'nb').textContent = 'Échec';
  $('tm').classList.toggle('vite', !!P.base && P.t[c] < 20); $('tb').classList.toggle('vite', !!P.base && P.t[c ^ 1] < 20); const t = P.etat === 'jeu'; document.querySelector('.eq.moi').classList.toggle('trait', t && P.j.trait === c); document.querySelector('.eq.lui').classList.toggle('trait', t && P.j.trait !== c); $('qui').hidden = !echecs() || cfg.pieces !== 'animaux'; $('souffler').hidden = net.on || !!P.local || !!P.loin; $('defaire').hidden = net.on || !!P.loin && !Loin.peutReprendre(); $('defaire').disabled = P.coups.length < (c && !P.local && !P.loin ? 2 : 1); $('souffler').disabled = P.j.trait !== c || !t;
}
scene.onBeforeRenderObservable.add(() => update(performance.now()));

/* ============================================================
   PARTIE À DEUX
   ============================================================ */
let demarre = false, amiPret = false;
function local(p, q, o) { const r = table.root, a = r.rotation.y; versPlateau(p, _o); const e = new Q4(0, Math.sin(-a / 2), 0, Math.cos(-a / 2)).multiply(q); return [_o.x, _o.y, _o.z, e.x, e.y, e.z, e.w]; }
function duo(dt) {
  net.setReady(state === 'jeu'); const P = partie; if (net.live && net.host && demarre && P.etat !== 'jeu') debut();
  const q4 = aPart(), Q = JP(), v = q4 ? Q.main && Q.main.tenu === 'moi' ? Q.main : null : prise && prise.v.tenu === 'moi' ? prise.v : null, haut = v ? chicane() ? (v.type === 'mur' ? HMUR : HPION) - 0.008 : q4 ? RJ : dames() ? HAUT[v.type] + 0.0015 : HAUT[v.type] - 0.01 : 0, t = chicane() ? Ch.tenue() : q4 ? v ? [0, v.x, v.y, v.z] : null : v ? [v.sq, v.x, v.y, v.z] : null; let h = null, m = [null, null];
  if (xrOn) { const c = xr.baseExperience.camera; h = local(c.position, c.rotationQuaternion); m = hands.map(q => q.ok ? q.v ? [q.v.x, q.v.y + haut, q.v.z] : local(q.bout, q.rq) : null); } else if (v) m[1] = [v.x, v.y + haut, v.z];
  net.send(h, m, t); if (q4) return Q.ami(net.pose && net.pose.t, dt);
  // la pièce que mon ami tient se soulève chez moi
  const q = net.pose && net.pose.t, w = q && P.etat === 'jeu' && P.j.trait !== P.camp ? vis.find(x => x.sq === q[0] && !mienne(x)) : null; for (const x of vis) if (x.tenu === 'ami' && x !== w) { x.tenu = ''; reposer(x); }
  if (w) { w.a = null; w.tenu = 'ami'; const k = 1 - Math.exp(-dt * 22); w.x += (-num(q[1], -1, 1) - w.x) * k; w.y += (num(q[2], -0.5, 1) - w.y) * k; w.z += (-num(q[3], -1, 1) - w.z) * k; }
}
function debut() { demarre = false; const [base, inc] = CADENCE[cfg.pendule], c = debut.der === undefined ? 0 : debut.der ^ 1; debut.der = c; net.tell({ k: 'debut', camp: c ^ 1, base, inc, jeu: cfg.jeu }); nouvelle(c, base, inc); say(c ? tuAs() : 'À toi de jouer', c ? nomAmi(1) + ' commence' : tuCommences(), 2); snd.tick(true); drawDom(); }
net.onMessage = m => {
  const P = partie, j = P.j;
  if (m.k === 'mic' || m.k === 'rtc') return voix.signal(m);
  if (m.k === 'moi') { net.autre = Id.propre(m); habit(); drawDom(); boardDirty = true; if (panel.kind === 'menu') dessiner(); return; }
  if (m.k === 'coup') { if (P.etat !== 'jeu') return; if (m.n === P.coups.length + 1 && j.trait !== P.camp && typeof m.c === 'string') { const x = quatre() && j.fin() ? null : j.lire(m.c); if (permis(x)) { if (P.base) P.t[P.camp ^ 1] = num(+m.t, 0, 1e5) - P.inc; const v = quatre() ? Qu.J.find(t => t.tenu === 'ami') : chicane() ? x < 100 ? Ch.P[P.camp ^ 1] : Ch.B.find(t => t.tenu === 'ami') : vis.find(q => q.sq === de(x)); valider(x, v); return; } } if (m.n > P.coups.length) net.tell({ k: 'redis' }); }
  else if (m.k === 'redis') net.tell({ k: 'etat', p: net.etat() });
  else if (m.k === 'etat' && m.p) recoller(m.p);
  else if (m.k === 'debut' && !net.host) { suivreJeu(m.jeu); nouvelle(m.camp ? 1 : 0, num(+m.base, 0, 1e5), num(+m.inc, 0, 600)); demarre = false; say(P.camp ? tuAs() : 'À toi de jouer', P.camp ? nomAmi(1) + ' commence' : tuCommences(), 2); snd.tick(true); drawDom(); }
  else if (m.k === 'temps') finir('temps', P.camp);
  else if (m.k === 'abandon') finir('abandon', P.camp);
  else if (m.k === 'nulle' && P.etat === 'jeu') { if (nulleDite) { nulleDite = false; net.tell({ k: 'nulleok' }); finir('accord', -1); } else { snd.tick(true); demander('Nulle ?', nomAmi() + ' propose de partager le point.', [['Accepter', () => { net.tell({ k: 'nulleok' }); if (state === 'menu') { state = 'jeu'; hidePanel(); } finir('accord', -1); }], ['Continuer', () => { net.tell({ k: 'nullenon' }); if (state === 'menu' && xrOn) showPanel('menu'); }]]); } }
  else if (m.k === 'nulleok' && nulleDite) { nulleDite = false; if (state === 'menu') { state = 'jeu'; hidePanel(); } finir('accord', -1); }
  else if (m.k === 'nullenon') { nulleDite = false; say(nomAmi() + ' continue', 'la partie se poursuit', 2); }
  else if (m.k === 'regles' && !net.host && CADENCE[m.pendule]) { cfg.pendule = m.pendule; suivreJeu(m.jeu); drawDom(); if (panel.kind === 'menu') dessiner(); }
};
// l'hôte choisit le jeu, l'invité suit
function suivreJeu(k) { if (k !== cfg.jeu && JEUX.includes(k)) { if (partie.etat === 'jeu') partie.etat = 'fini'; changerJeu(k); } }
let nulleDite = false;
function proposerNulle() { if (partie.local && partie.etat === 'jeu') return demander('Partie nulle ?', 'Vous êtes d’accord tous les deux ?', [['Oui', () => { if (state === 'menu') state = 'jeu'; finir('accord', -1); drawDom(); }], ['Non', () => drawDom()]]); if (!net.on || partie.etat !== 'jeu') return; nulleDite = true; net.tell({ k: 'nulle' }); if (state === 'menu') play(true); say('Nulle proposée', nomAmi(1) + ' va répondre', 2.5); }
// après une coupure, la partie la plus avancée fait foi
function recoller(p) { const P = partie; if (!Array.isArray(p.coups) || p.coups.length > 1200) return; if (Array.isArray(p.manches) && P.etat === 'idle') carnet.manches = [num(+p.manches[1], 0, 999), num(+p.manches[0], 0, 999)]; if (p.etat !== 'jeu') return; if (P.etat === 'jeu' && P.coups.length >= p.coups.length) return; const avant = P.camp; if (charger({ ...p, camp: p.camp ^ 1, t: p.t })) { const f = P.j.fin(); if (f) finir(f, gagnee(f) ? P.j.trait ^ 1 : -1); } drawDom(); }
net.onEvent = (e, v) => {
  if (e === 'coupe') { voix.cut(); taire(); lacherTout(); if (state === 'jeu') say('Liaison coupée', 'on garde la table, ton ami revient', 600, COL.rose); drawDom(); if (panel.kind === 'menu') dessiner(); return; }
  if (e === 'connecte' || e === 'retour') net.tell(Id.dire());
  if (e === 'connecte') { cerveau.annuler(); gants.arreter(); if (state === 'revue') revue.fermer(); const q = net.garde; net.garde = null; if (q && charger(q)) { if (q.manches) carnet.manches = q.manches; carnet.table = 'duo' + net.code; } else { montrerDemo(); partie.etat = 'idle'; carnet.manches = [0, 0]; carnet.table = 'duo' + net.code; debut.der = undefined; } if (state !== 'placement') state = 'menu'; vue = 'duo'; demarre = false; apply(); snd.tick(true); if (net.host) net.tell({ k: 'regles', pendule: cfg.pendule, jeu: cfg.jeu }); net.tell({ k: 'etat', p: net.etat() }); if (xrOn && state === 'menu') showPanel('menu'); }
  else if (e === 'retour') { taire(); if (state === 'jeu') say('Te revoilà', '', 1.4); voix.back(); net.tell({ k: 'etat', p: net.etat() }); }
  else if (e === 'parti') { voix.quit(); say('Ton ami est parti', '', 4, COL.rose); vue = 'duo'; fermerChoix(); if (xrOn) { montrerDemo(); partie.etat = 'idle'; state = 'menu'; showPanel('menu'); } else home(); }
  else if (e === 'pret') { if (state === 'jeu') { if (v) { taire(); if (partie.etat === 'jeu') say(partie.j.trait === partie.camp ? 'À toi' : 'C’est à lui', '', 1.4); } else if (partie.etat === 'jeu') say(nomAmi() + ' est en pause', 'la pendule attend', 600, COL.rose); } if (panel.kind === 'menu') dessiner(); }
  drawDom(); boardDirty = true;
};
net.onChange = () => { drawDom(); if (inviter && net.status !== 'ouverture') { inviter = false; if (net.status === 'attente') envoyerLien(true); } }; // la table est prête, le partage du téléphone s'ouvre tout seul voix.onChange = () => { drawDom(); if (panel.kind === 'menu') dessiner(); };
const cadre = window.self !== window.top; let vue = 'accueil', avant = 'accueil', arOk = false, nouvelleV = 0;
const aller = v => { avant = vue; vue = v; drawDom(); $('menu').scrollTop = 0; }, ecran = () => vue === 'reglages' ? 'reglages' : net.on ? 'duo' : state === 'menu' ? 'pause' : vue;
function duoDom() {
  const s = net.status, wait = s === 'attente', att = ['ouverture', 'attente', 'recherche'].includes(s); $('maj').hidden = !(net.old || nouvelleV); $('b-micro').hidden = $('micro').hidden = !net.on; $('b-micro').textContent = voix.err || (voix.mic ? 'Micro ouvert, couper' : 'Micro coupé, ouvrir'); for (const b of [$('b-micro'), $('micro')]) b.setAttribute('aria-pressed', voix.mic); $('micro').setAttribute('aria-label', voix.mic ? 'Couper le micro' : 'Ouvrir le micro');
  $('libre').hidden = $('venir').hidden = cadre || net.on || att; $('ticket').hidden = $('copier').hidden = net.on || !wait; $('lecode').textContent = net.code; $('places').hidden = !net.on || partie.etat === 'fini'; $('o-duo').innerHTML = net.on && net.host && partie.etat !== 'jeu' ? segment(OPTIONS[3]) : '';
  if (net.on) { $('e-moi').textContent = 'Lance quand tu veux'; document.querySelector('.place.b b').textContent = nomAmi(); $('e-ami').textContent = net.cut ? 'Liaison coupée' : (net.peerReady ? 'Prêt, il t’attend' : 'S’installe') + (voix.foe ? ', micro ouvert' : ''); document.querySelector('.place.b').classList.toggle('ok', net.peerReady); }
  $('etatduo').textContent = cadre ? 'Le jeu en direct ne marche pas dans cet aperçu. Ouvre le jeu depuis son adresse en https.' : net.cut ? `On essaie de vous reconnecter. La table est gardée encore ${Math.max(0, Math.ceil((KEEP - performance.now() + net.cut) / 1000))} s.` : net.on ? (partie.etat === 'idle' ? (net.host ? '' : `${nomJeu()}. Pendule : ${OPTIONS[3].v.find(v => v[0] === cfg.pendule)[1].toLowerCase()}. `) + 'La partie démarre quand vous êtes prêts tous les deux.' : '') : s === 'ouverture' ? 'On prépare la table…' : wait ? net.note || 'Garde cette page ouverte. Dès qu’il arrive, tu pourras lancer la partie.' : s === 'recherche' ? `On cherche la table ${net.code}…` : s === 'erreur' ? net.err || $('etatduo').textContent : s === 'parti' ? 'Ton ami a quitté la table.' : '';
}
Id.champs($('identite'), () => { if (net.on) net.tell(Id.dire()); });
$('b-micro').onclick = $('micro').onclick = () => { snd.init(); voix.toggle(); };
$('maj').onclick = () => { const h = net.oldCode ? '#' + net.oldCode : location.hash; location.replace(location.pathname + '?v=' + (nouvelleV || Date.now()) + h); };
if (!cadre && location.protocol === 'https:') fetch('version.json?' + Date.now(), { cache: 'no-store' }).then(q => q.json()).then(q => { if (+q.v > VERSION) { nouvelleV = +q.v; drawDom(); } }).catch(() => { });
document.body.classList.toggle('casque', casqueSeul);
let inviter = false; $('creer').onclick = () => { snd.init(); net.create(); inviter = !casqueSeul && !!navigator.share && matchMedia('(pointer:coarse)').matches; };
$('code').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); };
$('rejoindre').onsubmit = e => { e.preventDefault(); snd.init(); const c = $('code').value; if (/^\d{6}$/.test(c)) net.join(c); else { $('etatduo').textContent = 'Le code fait six chiffres.'; $('code').focus(); } };
$('annuler').onclick = () => { if (net.on) { net.gone(true); net.status = ''; } else net.close(); vue = 'duo'; drawDom(); };
const envoyerLien = async tout => { const u = location.href.split('#')[0] + '#' + net.code; if (navigator.share) try { await navigator.share({ title: nomJeu(), text: `${nomJeu()} : rejoins ma table, code ${net.code}`, url: u }); return; } catch (e) { if (tout || e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(u); $('copier').textContent = 'Lien copié, colle-le dans un message'; } catch (e) { $('copier').textContent = u; } setTimeout(() => { $('copier').textContent = 'Envoyer le lien'; }, 2500); };
$('copier').onclick = () => envoyerLien();

/* ============================================================
   SESSION AR
   ============================================================ */
async function enterAR() {
  snd.init(); $('erreur').textContent = ''; const reprise = state === 'menu' && partie.etat === 'jeu', solo = !net.on;
  try {
    if (!xr) {
      xr = await BABYLON.WebXRDefaultExperience.CreateAsync(scene, { disableDefaultUI: true, disableTeleportation: true, disablePointerSelection: true, disableNearInteraction: true, disableHandTracking: true, ignoreNativeCameraTransformation: true, inputOptions: { doNotLoadControllerMeshes: true, disableOnlineControllerRepository: true }, optionalFeatures: false });
      xr.baseExperience.onStateChangedObservable.add(s => {
        if (s === BABYLON.WebXRState.IN_XR) {
          xrOn = true; document.body.classList.add('xr'); scene.clearColor = new BABYLON.Color4(0, 0, 0, 0); lacherTout(); recaser(); state = 'placement'; apply(); marquer(); table.freeze(false); table.root.setEnabled(false); table.floor.setEnabled(false); needPlace = 3; lastT = performance.now(); boardDirty = true;
          const ses = xr.baseExperience.sessionManager.session, fr = ses.supportedFrameRates; if (fr && ses.updateTargetFrameRate) { const l = Array.from(fr); perf.hz = l.includes(90) ? 90 : l.includes(72) ? 72 : Math.max(...l); ses.updateTargetFrameRate(perf.hz).catch(() => { perf.hz = 72; }); } startQuality();
        } else if (s === BABYLON.WebXRState.NOT_IN_XR && xrOn) {
          xrOn = false; casque.ranger(); attente = null; startQuality(); document.body.classList.remove('xr'); scene.clearColor = NUIT.clone(); scene.activeCamera = cam; board.m.isVisible = false; for (const h of hands) { h.point.isVisible = h.halo.isVisible = h.ray.isVisible = false; h.v = null; } table.support(false); table.root.setEnabled(true); table.floor.setEnabled(true); table.freeze(false); table.root.position.setAll(0); table.root.rotation.y = 0; table.freeze(true); recaser(); lastT = performance.now(); revue.fermer(); hidePanel(); if (choix) $('choix').hidden = false;
          if (partie.etat === 'jeu' || net.on) { state = 'menu'; lacherTout(); drawDom(); } else home();
        }
      });
    }
    attente = solo && (reprise || vue === 'solo' || over !== null) ? () => play(reprise) : null; await xr.baseExperience.enterXRAsync('immersive-ar', 'local-floor', undefined, { optionalFeatures: ['hand-tracking'] });
  } catch (e) { attente = null; $('erreur').textContent = 'L’AR n’a pas pu démarrer : ' + (e && e.message || e); }
}

/* ---------- page 2D ---------- */
const segment = o => `<fieldset><legend>${o.label}</legend><div>${o.v.map((v, i) => `<button type="button" id="o-${o.k}-${i}" aria-pressed="${cfg[o.k] === v[0]}">${v[1]}</button>`).join('')}</div></fieldset>`;
function drawDom() {
  if (typeof arOk === 'undefined') return; const e = ecran(), menu = state === 'menu', aEnvoyer = Loin.dom(e), opt = k => OPTIONS.find(o => o.k === k), vif = partie.etat === 'jeu', fini = partie.etat === 'fini'; document.body.dataset.etat = state; if (drawDom.v !== e + state) { drawDom.v = e + state; $('menu').scrollTop = 0; } $('menu').inert = !!choix; for (const q of document.querySelectorAll('#menu section')) q.hidden = !q.dataset.v.split(' ').includes(e);
  if (e === 'duo' && !fini) $('fin').hidden = true; $('bilan').hidden = !fini; $('stats').innerHTML = fini ? bilan().map(q => `<div><dt>${q[0]}</dt><dd>${q[1]}</dd></div>`).join('') : ''; $('revoir').hidden = !(fini && revue.data);
  const loc = partie.local, fin = over !== null ? loc && over < 2 ? lesCamp(over) + ' gagnent' : over < 2 && Verdict.r ? Verdict.r.mot : ['Gagné !', 'Perdu', 'Partie nulle'][over] : ''; document.body.classList.toggle('local', !!loc); $('titre').textContent = e === 'reglages' ? 'Réglages' : e === 'meme' ? 'Même écran' : e === 'loin' ? 'Chacun son tour' : e === 'solo' ? 'Contre un bot' : e === 'duo' ? (net.on ? fin || (vif ? 'Pause' : 'Table ' + net.code) : 'En direct') : e === 'pause' ? fin || 'Pause' : e === 'accueil' && !ENTREE ? 'Le Guéridon' : nomJeu(); document.title = (ENTREE ? nomJeu() : 'Le Guéridon') + ' AR · sons elevenlabs.io'; $('jeux').hidden = !!ENTREE || !(e === 'accueil' || (e === 'duo' && net.on && net.host && !vif)); for (const [i, k] of JEUX.entries()) $('o-jeu-' + i).setAttribute('aria-pressed', cfg.jeu === k);
  const n = partie.san.length; $('note').textContent = e === 'accueil' ? arOk ? 'Assieds-toi, la table arrive devant toi.' : window.isSecureContext ? 'Pour jouer en AR, ouvre cette page dans un casque Quest.' : 'L’AR demande une adresse en https.' : ''; $('sous').textContent = e === 'accueil' ? 'Comment veux-tu jouer ?' : e === 'duo' && !net.on && !net.status ? 'Chacun son appareil, connectés en même temps.' : e === 'meme' ? Loc.mot() : e === 'loin' ? 'Un coup quand tu peux, envoyé par message. Pas besoin d’être là en même temps.' : loc && e === 'pause' && vif ? `Au tour des ${nomCamp(partie.j.trait).toLowerCase()}.` + (n ? ` Dernier coup : ${partie.san[n - 1]}` : '') : e === 'pause' && vif ? (n ? `Contre ${who()}. Dernier coup : ${partie.san[n - 1]}` : `Contre ${who()}.`) : fin && !loc && Verdict.r && (e === 'pause' || e === 'duo') ? Verdict.r.sous : ''; $('sous').hidden = !$('sous').textContent;
  $('arriere').hidden = !(e === 'reglages' || (!net.on && !menu && (e === 'solo' || e === 'duo' || e === 'meme' || e === 'loin') && !['ouverture', 'attente', 'recherche'].includes(net.status))); const sv = e === 'accueil' && relis(CLE()); $('v-reprise').hidden = !sv; if (sv && sv.coups) $('m-reprise').textContent = `ta partie contre ${(OPTIONS[1].v.find(v => v[0] === sv.style) || [0, 'Marcel'])[1]}`;
  $('habitues').innerHTML = opt('style').v.map((v, i) => `<button type="button" id="o-style-${i}" aria-pressed="${cfg.style === v[0]}"><b>${v[1]}</b><span>${v[2]}</span></button>`).join(''); $('v-reprisem').hidden = !(e === 'meme' && relis(Loc.cle())); $('o-meme').innerHTML = e === 'meme' ? ['place', 'pendule'].map(k => segment(opt(k))).join('') : ''; $('o-solo').innerHTML = net.on || e === 'meme' ? '' : ['level', 'camp', 'pendule'].map(k => segment(opt(k))).join(''); $('options').innerHTML = options().filter(o => !o.xr && !['level', 'style', 'camp', 'pendule'].includes(o.k)).map(segment).join(''); duoDom();
  for (const o of OPTIONS) o.v.forEach((v, i) => { const id = `o-${o.k}-${i}`; for (const b of document.querySelectorAll('#' + id)) b.onclick = () => { setOpt(o.k, v[0]); const q = $(id); q && q.focus(); }; });
  const jouer = e === 'solo' || e === 'meme' || e === 'pause' || (e === 'duo' && net.on); document.querySelector('.go').hidden = !jouer; const sansAR = !arOk || e === 'meme' || !!loc || !!partie.loin; $('ar').hidden = sansAR; $('ar').disabled = !arOk; const sur = sansAR ? '' : ' sur cet écran'; $('essai').textContent = (fini ? 'Revanche' : vif ? 'Reprendre' : net.on ? 'Je suis prêt' : 'Jouer') + sur; $('ar').textContent = fini ? 'Revanche en AR' : vif ? 'Reprendre en AR' : 'Jouer en AR'; const f = (sansAR || (menu && !net.on)) && !aEnvoyer; $('essai').classList.toggle('fort', f); $('ar').classList.toggle('fort', !f); if (f) $('essai').after($('ar')); else $('ar').after($('essai'));
  const z = x => String(x).replace('.5', '½').replace(/^0½/, '½'); $('b-moi').textContent = z(carnet.manches[0]); $('b-lui').textContent = z(carnet.manches[1]); $('b-nom').textContent = loc ? nomCamp(1) : who(); $('b-qui').textContent = loc ? nomCamp(0) : 'Toi'; $('regler').hidden = e === 'reglages'; $('changer').hidden = !(e === 'pause' && fini && !loc && !partie.loin); $('retour').textContent = partie.loin ? 'Mes parties' : 'Quitter la partie'; $('abandon').hidden = !(menu && vif && e !== 'reglages'); $('nulle').textContent = loc ? 'Partie nulle' : 'Proposer la nulle'; $('nulle').hidden = !((net.on || loc) && menu && vif && e !== 'reglages'); $('retour').hidden = !(e === 'pause'); $('annuler').hidden = !(e === 'duo' && (net.on || ['ouverture', 'attente', 'recherche'].includes(net.status))); $('annuler').textContent = net.on ? 'Quitter la table' : 'Annuler';
}
$('v-reprise').onclick = () => reprendreSauvee(); $('v-reprisem').onclick = () => reprendreSauvee(true); $('v-meme').onclick = () => aller('meme'); $('v-solo').onclick = () => aller('solo'); $('v-loin').onclick = () => { Loin.form = false; aller('loin'); }; $('l-neuve').onclick = () => { Loin.form = true; drawDom(); $('l-form').scrollIntoView({ block: 'nearest' }); }; $('l-creer').onclick = () => { snd.init(); Loin.creer(cfg.jeu, cfg.camp === 'sort' ? Math.random() < 0.5 ? 0 : 1 : cfg.camp === 'noir' ? 1 : 0, cfg.delai); }; $('l-envoi').onclick = () => Loin.envoyer(); $('l-oter').onclick = () => demander('Retirer cette partie ?', 'Elle disparaît de ce téléphone. Un ancien lien permet de la rouvrir.', [['Retirer', () => { Loin.oter(partie.loin); vue = 'loin'; home(); }], ['Garder', () => drawDom()]]); $('v-duo').onclick = () => { if (net.status === 'parti' || net.status === 'erreur') net.status = ''; aller('duo'); }; $('regler').onclick = () => aller('reglages');
$('arriere').onclick = () => { if (vue === 'reglages') vue = avant === 'reglages' ? 'accueil' : avant; else { vue = 'accueil'; net.status = ''; } drawDom(); };
$('ar').onclick = enterAR; $('essai').onclick = () => { if (partie.loin) { const R = Loin.R; Loin.reveil(); return partie.etat === 'jeu' ? play(true) : Loin.creer(R.jeu, R.camp ^ 1, R.delai, R.nom); } if (state === 'accueil') partie.local = vue === 'meme' ? quatre() && cfg.place !== 'face' ? 'cote' : cfg.place : ''; play(state === 'menu' && partie.etat === 'jeu'); }; $('pause').onclick = pause; $('retour').onclick = () => { vue = partie.loin ? 'loin' : 'accueil'; home(); }; $('changer').onclick = () => { vue = 'solo'; home(); }; $('abandon').onclick = abandonner; $('nulle').onclick = proposerNulle;
$('revoir').onclick = () => revue.ouvrir(0); $('r-av').onclick = () => revue.aller(revue.i - 1); $('r-ap').onclick = () => revue.aller(revue.i + 1); $('r-tour').onclick = () => revue.aller(revue.data.tournant + 1); $('r-fin').onclick = () => revue.terminer(); $('defaire').onclick = defaire; $('souffler').onclick = souffler;
addEventListener('keydown', e => { if (quatre() && !xrOn && Qu.touche(e)) { e.preventDefault(); return; } if (state === 'revue') { if (e.key === 'ArrowLeft') revue.aller(revue.i - 1); else if (e.key === 'ArrowRight') revue.aller(revue.i + 1); else if (e.key === 'Escape') revue.terminer(); } else if (e.key === 'Escape') { if (!$('guide').hidden) guide(false); else pause(); } });
let portrait0 = enPortrait(); const recaser = () => { portrait0 = enPortrait(); ranger(true); }; addEventListener('resize', () => { engine.resize(); borner(); if (enPortrait() !== portrait0 && !vis.some(v => v.tenu)) recaser(); }); addEventListener('pagehide', () => { sauver(); });
(async () => { let ok = false; try { ok = !!navigator.xr && !(/Android|iPhone/.test(navigator.userAgent) && /Mobile/.test(navigator.userAgent) && !/Oculus|Quest|Pico/i.test(navigator.userAgent)) && await navigator.xr.isSessionSupported('immersive-ar'); } catch (e) { } arOk = ok; drawDom(); })();
if (ENTREE) { cfg.jeu = ENTREE; for (const a of document.querySelectorAll('a[href="credits.html"]')) a.href += '#' + ENTREE; }
poserJeu(); montrerDemo(); if (cfg.pieces !== 'staunton' && echecs()) habiller(); drawDom(); table.freeze(true); startQuality(); engine.runRenderLoop(() => scene.render()); cerveau.lancer();
if (document.fonts) Promise.all([document.fonts.load('40px "Abril Fatface"'), document.fonts.load('40px Jost'), document.fonts.load('600 40px Jost')]).then(() => { table.lettres(); if (Qu.G) Qu.G.lettres(); Da.lettres(); Ch.lettres(); boardDirty = true; });
$('charge').remove();
// un lien de partie à distance : au chargement, ou quand la page est déjà ouverte
const lienLoin = () => { const m = /^#loin=(.+)$/.exec(location.hash); if (!m) return false; history.replaceState(null, '', location.pathname + location.search + (ENTREE ? '#' + ENTREE : '')); if (net.on) { say('Partie reçue', 'termine d’abord celle-ci, puis rouvre le lien', 4); return true; } if (state !== 'accueil') { fermerChoix(); if (state === 'jeu') toMenu(); home(); } fermerChoix(); vue = 'loin'; drawDom(); Loin.recevoir(m[1]); return true; };
addEventListener('hashchange', lienLoin);
{ const m = /^#(\d{6})$/.exec(location.hash); if (!cadre && lienLoin()) { } else if (!cadre && net.restore()) { } else if (m && !cadre) { vue = 'duo'; $('code').value = m[1]; setTimeout(() => net.join(m[1]), 400); } }
