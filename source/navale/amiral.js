// Les deux navigateurs connaissent les actions, seul le défenseur résout la cible.
const armes=['Canon','Sonar','Salve','Avion','Torpille','Grenade','Radar']
const aide=[
 null,
 ['Compte les cases occupées dans','un carré de 3 × 3. Passe la main.'],
 ['Tire sur trois cases côte à côte','sur la même ligne.'],
 ['Signale un navire encore à flot','sur la ligne. Passe la main.'],
 ['Traverse la ligne de gauche à droite','jusqu’au premier impact.'],
 ['Frappe la cible et ses voisines','en croix, sans les diagonales.'],
 ['Compte les cases occupées dans','la colonne. Passe la main.']
]
function afficherAide(){
 texte(aide[arme][0],550,46,48,or)
 texte(aide[arme][1],550,99,45)
}
const reconnaissance=w=>w===1||w===3||w===6
const boutonsAmiral=armes.slice(1).map((_,j)=>({
 k:j+1,x:444+j%2*308,y:1220+Math.floor(j/2)*104,l:298,h:97
}))
let arme=0,vibrer=()=>{},prochaineVoix=0
function zone(i,w){
 const ligne=Math.floor(i/10)*10
 if(w===1){
  const centre=Math.max(1,Math.min(8,i%10))+10*Math.max(1,Math.min(8,Math.floor(i/10)))
  return [-11,-10,-9,-1,0,1,9,10,11].map(d=>centre+d)
 }
 if(w===5)return [i,i-10,i+10,i-1,i+1].filter(x=>x===i||voisin(i,x))
 if(w===6)return Array.from({length:10},(_,j)=>j*10+i%10)
 if(w===2)return [0,1,2].map(d=>ligne+Math.min(7,Math.max(0,i%10-1))+d)
 return w?[0,1,2,3,4,5,6,7,8,9].map(d=>ligne+d):[i]
}
function possible(i,w){
 return valide(i)&&Number.isInteger(w)&&w>=0&&w<armes.length&&(!w||g.amiral&&!g.usages[g.tour][w])&&
 (reconnaissance(w)||zone(i,w).some(x=>!g.tirs[1-g.tour][x]))
}
function resoudre(i,w){
 const c=1-g.tour,t={...g.tirs[c]},f=g.f[c],cases=zone(i,w)
 if(w===1||w===6)return {info:cases.filter(x=>f.some(s=>s.includes(x))).length,coups:[]}
 if(w===3)return {info:+f.some(s=>s.some(x=>cases.includes(x))&&s.some(x=>!t[x])),coups:[]}
 const coups=[]
 for(const x of cases){
  if(t[x])continue
  const s=f.find(b=>b.includes(x))
  const r=!s?1:s.every(y=>y===x||t[y])?3:2
  t[x]=r;coups.push({x,r,epave:r===3?s:[]})
  if(w===4&&s)break
 }
 return {coups}
}
function verifier(i,w,r){
 if(!r||!Array.isArray(r.coups))return false
 if(reconnaissance(w))return !r.coups.length&&Number.isInteger(r.info)&&r.info>=0&&r.info<=(w===3?1:zone(i,w).length)
 const t={...g.tirs[1-g.tour]},cases=zone(i,w).filter(x=>!t[x])
 if(!r.coups.length||r.coups.length>cases.length)return false
 for(const [j,h] of r.coups.entries()){
  if(!h||h.x!==cases[j]||![1,2,3].includes(h.r)||!Array.isArray(h.epave))return false
  t[h.x]=h.r
  if(h.r===3){
   const s=h.epave,d=s[1]-s[0]
   if(!tailles.includes(s.length)||![1,10].includes(d)||!s.includes(h.x)||
     !s.every((x,k)=>valide(x)&&t[x]>1&&(!k||x-s[k-1]===d&&voisin(x,s[k-1]))))return false
  }else if(h.epave.length)return false
  if(w===4&&h.r>1)return j===r.coups.length-1
 }
 return r.coups.length===cases.length
}
function appliquer(i,w,resultat){
 const a=g.tour,c=1-a,{coups,info}=resultat
 if(w)g.usages[a][w]=true
 for(const h of coups){
  g.tirs[c][h.x]=h.r
  if(h.r===3)g.epaves[c].push(h.epave)
 }
 const r=Math.max(0,...coups.map(h=>h.r))
 const bilan=w===6?armes[w]+' '+coord(i)[0]+' · '+info+'/10':w===1?'Sonar '+coord(zone(i,w)[4])+' · '+info+'/9':w===3?'Ligne '+(1+Math.floor(i/10))+(info?' · Navire détecté':' · Libre'):
   (w?armes[w]:coord(i))+' · '+['','À l’eau','Touché','Coulé'][r]+(w===2||w===5?' ('+coups.filter(h=>h.r>1).length+')':'')
 if(!r)g.renseignement[a]={bilan,cases:zone(i,w),info}
 g.dernier={i,w,r,a,bilan}
 g.fin=Object.values(g.tirs[c]).filter(v=>v>1).length===17
 if(!g.fin&&(!g.bonus||r<2))g.tour=c
 arme=0;note=''
 const partie=g,n=++g.n
 const e=effet={i,r,c,w,coups,t:performance.now()}
 bruit(r?'canon':'sonar')
 animer(e)
 setTimeout(()=>{
  if(partie!==g||n!==g.n)return
  if(r){clic(r);vibrer(r);bruit(r===1?'eau':'impact');capitaine(r,a)}
 },430)
 setTimeout(()=>{
  if(partie!==g||n!==g.n)return
  effet=null
  if(!g.fin&&mode==='local'&&moi!==g.tour){cache=true;expiration=0;moi=g.tour;window.speechSynthesis?.cancel()}
  dessiner()
  if(!g.fin&&mode==='solo'&&g.tour===1)tirIA()
 },r===3?2100:1550)
}
function tirIA(){
 const t=g.tirs[0],libres=Array.from({length:100},(_,i)=>i).filter(i=>!t[i])
 const proches=libres.filter(i=>[i-10,i+10,i-1,i+1].some(j=>voisin(i,j)&&t[j]===2&&!g.epaves[0].some(s=>s.includes(j))))
 const indice=g.renseignement[1],zoneIA=libres.filter(i=>indice?.cases.includes(i)&&indice.info)
 const groupe=proches.length?proches:zoneIA.length?zoneIA:libres
 const i=groupe[Math.floor(Math.random()*groupe.length)]
 let w=0
 if(g.amiral){
  const u=g.usages[1]
  if(!u[1])w=1
  else if(!u[2]&&(zoneIA.length||proches.length))w=2
  else if(!u[3]&&!proches.length&&g.n>9)w=3
  else if(!u[4]&&u[3])w=4
  else if(!u[5]&&proches.length)w=5
  else if(!u[6]&&u[3])w=6
 }
 appliquer(i,w,resoudre(i,w))
}
function tirer(i){
 if(!pret()||g.fin||g.tour!==moi||!valide(i)||g.demande||effet)return
 if(!possible(i,arme)){note='Déjà visé';dessiner();return}
 if(mode==='direct'){
  if(!net.on||net.cut)return
  g.demande={k:'tir',n:g.n,i,w:arme};net.tell(g.demande);dessiner()
 }else appliquer(i,arme,resoudre(i,arme))
}
function tableauDeBord(joueur){
 const d=g.dernier,intel=g.renseignement[moi]
 const bilan=age()<430?"En approche…":d?(d.a===moi?d.bilan:d.r?'Adversaire · '+d.bilan:'Adversaire · '+armes[d.w]):'Vise le grand bassin'
 const score=g.epaves[1-moi].length+' / 5'
 ctx.save();ctx.translate(744,0);ctx.scale(.96,1)
 function ligne(s,y,t,c=creme){
  ctx.font='600 '+t+'px Jost';ctx.fillStyle=c;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,0,y,612)
 }
 if(g.amiral){
  const retour=note||(g.demande?'Envoi…':arme?'Retouche pour annuler':d&&d.a!==moi&&!effet&&intel?intel.bilan:bilan)
  ligne(retour+'   ·   ⚓ '+score,1180,39,or)
  ctx.restore()
  for(const {k,x,y,l,h} of boutonsAmiral){
   const pris=g.usages[moi][k]
   rect(x,y,l,h,pris?'#233b35':arme===k?or:'#296150')
   ctx.fillStyle=pris?'#aabbb4':arme===k?'#143b2e':creme
   ctx.font='600 43px Jost';ctx.fillText(armes[k]+(pris?' ✓':''),x+l/2,y+h/2,l-16)
  }
  return
 }else{
  ligne(note||(g.demande?'Envoi…':bilan),1191,46,or)
  ligne(mode==='local'?joueur+' · ma flotte':'Ma flotte',1290,48)
  ligne('Navires coulés   '+score,1388,44,or)
  ligne(g.bonus?'Touché ? On rejoue !':'Un tir par tour',1491,39)
 }
 ctx.restore()
}
