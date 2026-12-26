/* ============================================================
   REPÈRES : le symbole classique de chaque pièce, sur un médaillon
   au pied des animaux, dans la fiche et dans « Qui est qui ».
   ============================================================ */
const rondS = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`, PLINTHE = 'M20 81h60v10H20z';
const SYMBOLE = ['',
  rondS(50, 29, 14) + 'M37 45h26l-3 8c2 11 6 18 12 24H28c6-6 10-13 12-24z' + PLINTHE,
  'M33 77c0-16 13-21 15-31-6 4-12 6-16 10-4 4-10 1-10-5 0-6 9-14 13-24 2-5 6-8 10-9l2-10 9 9c16 3 25 18 24 41 0 8-1 13-1 19z' + rondS(45, 31, 3) + PLINTHE,
  rondS(50, 14, 6) + 'M50 21c14 10 21 20 21 31 0 8-4 14-9 19l5 6H33l5-6c-5-5-9-11-9-19 0-11 7-21 21-31zM58 33l6 5-15 17-6-5z' + PLINTHE,
  'M25 16h12v9h7v-9h12v9h7v-9h12v20l-9 7v26l6 8H28l6-8V43l-9-7z' + PLINTHE,
  rondS(18, 27, 5) + rondS(35, 17, 5) + rondS(50, 13, 5) + rondS(65, 17, 5) + rondS(82, 27, 5) + 'M20 35l12 21 4-33 14 27 14-27 4 33 12-21-9 42H29z' + PLINTHE,
  'M45 6h10v9h9v9h-9v9H45v-9h-9v-9h9zM50 39c10-9 32-7 32 9 0 12-11 18-13 29H31c-2-11-13-17-13-29 0-16 22-18 32-9z' + PLINTHE];
const ROLE = ['', 'Pion', 'Cavalier', 'Fou', 'Tour', 'Dame', 'Roi'];
const BETE = [['', 'hamster', 'border terrier', 'baleine', 'éléphant', 'girafe', 'capybara'], ['', 'lapin', 'chamois', 'pingouin', 'tour aux marmottes', 'chinchilla', 'ours']];
const MARCHE = ['', 'Avance d’une case, ou deux au départ. Prend en diagonale.', 'Saute en L, par-dessus les autres pièces.', 'File en diagonale, aussi loin qu’il veut.', 'File tout droit, aussi loin qu’elle veut.', 'Va dans toutes les directions, aussi loin qu’elle veut.', 'Une seule case, dans toutes les directions.'];
const icone = t => `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${SYMBOLE[t]}"/></svg>`;
function tracer(g, t, x, y, taille, c) { g.save(); g.translate(x, y); g.scale(taille / 100, taille / 100); g.fillStyle = c; g.fill(new Path2D(SYMBOLE[t]), 'evenodd'); g.restore(); }
// médaillons : une plaquette par rôle et par camp, inclinée vers le joueur
function fabriquerMedaillons(scene) {
  const R = 0.0135, S = [[], []];
  for (const c of [0, 1]) for (let t = 1; t < 7; t++) {
    const tex = texFrom(scene, 'medaillon' + c + t, 256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.beginPath(); g.arc(128, 128, 125, 0, 7); g.fillStyle = c ? '#e2a636' : '#7a4a16'; g.fill(); g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fillStyle = c ? '#15202b' : '#fff6e0'; g.fill(); tracer(g, t, 42, 34, 172, c ? '#fff6e0' : '#2a1812'); }); tex.hasAlpha = true;
    const m = new BABYLON.StandardMaterial('medaillon' + c + t, scene); m.disableLighting = true; m.emissiveTexture = tex; m.diffuseTexture = tex; m.useAlphaFromDiffuseTexture = false; m.opacityTexture = tex; m.diffuseColor = BABYLON.Color3.Black(); m.specularColor = BABYLON.Color3.Black(); m.backFaceCulling = false; m.imageProcessingConfiguration = new BABYLON.ImageProcessingConfiguration(); m.transparencyMode = BABYLON.Material.MATERIAL_ALPHATEST; m.alphaCutOff = 0.5; m.zOffset = -6; m.zOffsetUnits = -60;
    const p = BABYLON.MeshBuilder.CreatePlane('medaillon', { size: R * 2, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene); p.material = m; p.isVisible = false; p.isPickable = false; S[c][t] = p;
  } return S;
}
