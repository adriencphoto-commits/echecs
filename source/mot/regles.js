// Le Mot juste — six lettres, onze cases et une couronne pour les croisements.
const N=11, centre=60, alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const quantites=[8,2,2,3,13,2,2,2,7,1,1,5,3,6,5,2,1,6,6,6,5,2,1,1,1,1]
const sac=Array.from(alphabet,(l,i)=>l.repeat(quantites[i])).join('')
const valeur=l=>quantites[alphabet.indexOf(l)]===1?5:quantites[alphabet.indexOf(l)]<=3?3:1
const somme=s=>Array.from(s).reduce((a,l)=>a+valeur(l),0)
const dico=new Set(), courts=[]
function charger(liste){
 for(let mot of liste){
  mot=mot.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replaceAll('Œ','OE').replaceAll('Æ','AE')
  if(/^[A-Z]{2,11}$/.test(mot)&&!dico.has(mot)){
   dico.add(mot)
   if(mot.length<=6)courts.push(mot)
  }
 }
}
function melange(s){
 const a=[...s]
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]
 }
 return a.join('')
}
function debut(n=2){
 if(!Number.isInteger(n)||n<2||n>4)throw Error("Nombre de joueurs")
 const s=melange(sac)
 return {grille:Array(121).fill(''),mains:Array.from({length:n},(_,i)=>s.slice(6*i,6*i+6)),pioche:s.slice(6*n),points:Array(n).fill(0),tour:0,passes:0,fin:false,info:'Commence sur l’étoile',dernier:[]}
}
function bonus(i){
 const a=Math.abs(i%N-5),b=Math.abs(Math.floor(i/N)-5)
 return a+b===4?2:a===b&&a===4?3:1
}
function voisin(i,d){
 const j=i+d
 return j<0||j>=121||Math.abs(d)===1&&Math.floor(i/N)!==Math.floor(j/N)?-1:j
}
// Un coup associe les positions du chevalet aux cases du plateau.
function calcul(g,c){
 const main=g.mains[g.tour%g.mains.length],b=g.grille.slice(), cases=Object.values(c)
 if(!cases.length)return 'Pose une lettre'
 for(const [k,i] of Object.entries(c)){
  if(!/^[0-5]$/.test(k)||!main[k]||!Number.isInteger(i)||i<0||i>=121||b[i])return 'Case indisponible'
  b[i]=main[k]
 }
 const p=cases[0],d=cases.every(i=>i%N===p%N)?N:1
 if(d===1&&!cases.every(i=>Math.floor(i/N)===Math.floor(p/N)))return 'Aligne tes lettres'
 for(let i=Math.min(...cases);i<=Math.max(...cases);i+=d)if(!b[i])return 'Comble les espaces'
 if(!b[centre])return 'Passe par l’étoile'
 if(g.grille[centre]&&!cases.some(i=>[1,-1,N,-N].some(j=>g.grille[voisin(i,j)])))return 'Relie ton mot aux autres'
 const mots=new Map()
 for(const i of cases)for(const sens of [1,N]){
  let j=i
  while(b[voisin(j,-sens)])j=voisin(j,-sens)
  const cle=j+':'+sens
  if(mots.has(cle))continue
  let mot='',score=0
  while(b[j]){
   mot+=b[j];score+=valeur(b[j])*(g.grille[j]?1:bonus(j));j=voisin(j,sens)
  }
  if(mot.length<2)continue
  if(!dico.has(mot))return mot+' absent du lexique'
  mots.set(cle,{mot,score})
 }
 if(!mots.size)return 'Deux lettres minimum'
 const liste=[...mots.values()]
 return {grille:b,nom:liste.sort((a,b)=>b.mot.length-a.mot.length)[0].mot,
 score:liste.reduce((a,m)=>a+m.score,0)+5*(liste.length-1)}
}
function jouer(g,c){
 if(g.fin)return 'Partie terminée'
 const p=g.tour%g.mains.length,main=g.mains[p]
 if(c===null||c==='echange'){
  if(c==='echange'){
   if(g.pioche.length<main.length)return 'Pioche insuffisante'
   g.mains[p]=g.pioche.slice(0,main.length);g.pioche=melange(g.pioche.slice(main.length)+main)
  }
  g.info=c?'Chevalet échangé':'Tour passé';g.passes++;g.dernier=[]
 }else{
  const r=calcul(g,c)
  if(typeof r==='string')return r
  g.grille=r.grille;g.points[p]+=r.score;g.info=r.nom+'  +'+r.score;g.passes=0;g.dernier=Object.values(c)
  const reste=[...main].filter((_,i)=>!(i in c)).join('')
  g.mains[p]=reste+g.pioche.slice(0,6-reste.length);g.pioche=g.pioche.slice(6-reste.length)
 }
 g.tour++
 if(!g.mains[p]||g.passes>=2*g.mains.length){
  g.fin=true
  g.points=g.points.map((s,i)=>s-somme(g.mains[i]))
 }
}
// L'habituée cherche un mot passant par une lettre déjà posée.
function mado(g){
 const main=g.mains[g.tour%g.mains.length],b=g.grille
 let best=null,points=0,essais=0
 const anchors=b[centre]?b.flatMap((l,i)=>l?[i]:[]):[centre]
 for(const a of [...anchors].sort(()=>Math.random()-.5)){
  const start=Math.floor(Math.random()*courts.length)
  for(let n=0;n<courts.length;n++){
   const w=courts[(start+n)%courts.length],k=b[a]?w.indexOf(b[a]):Math.floor(w.length/2)
   if(k<0)continue
   for(const d of [1,N]){
    let i=a-k*d,lettres=main,c={}
    if(i<0||d===1&&i%N+w.length>N||i+(w.length-1)*d>=121)continue
    for(const l of w){
     if(b[i]){if(b[i]!==l){c=null;break}}
     else{
      const j=lettres.indexOf(l)
      if(j<0){c=null;break}
      c[j]=i;lettres=lettres.slice(0,j)+' '+lettres.slice(j+1)
     }
     i+=d
    }
    if(!c||lettres===main)continue
    const r=calcul(g,c)
    if(r.score>points){best=c;points=r.score}
    if(++essais>600&&best)return best
   }
  }
  if(best)return best
 }
 return g.pioche.length>=6?'echange':null
}
