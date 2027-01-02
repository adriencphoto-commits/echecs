// Le Mot juste — deux formats et compatibilité avec les parties à six lettres.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const quantites=[8,2,2,3,13,2,2,2,7,1,1,5,3,6,5,2,1,6,6,6,5,2,1,1,1,1]
const sac=Array.from(alphabet,(l,i)=>l.repeat(quantites[i])).join('')
const ancienneValeur=l=>quantites[alphabet.indexOf(l)]===1?5:quantites[alphabet.indexOf(l)]<=3?3:1
const dico=new Set(), motsTries=[]
function charger(liste){
 for(let mot of liste){
  mot=mot.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replaceAll('Œ','OE').replaceAll('Æ','AE')
  if(/^[A-Z]{2,13}$/.test(mot)&&!dico.has(mot)){
   dico.add(mot)
   motsTries.push(mot)
  }
 }
 motsTries.sort()
}
function melange(s){
 const a=[...s]
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]
 }
 return a.join('')
}
// Grille sans n = partie différée de la première édition.
const taille=s=>s.n||11, capacite=s=>s.n?7:6
const lettres=(n)=>n===11?'AABBCDEEEEEFGHIIIJLMNNNOOPRRRSSSTTTUUVCDEAILMNORSTUEAEILRSUTQKXYZW**':sac+'**'
const valeur=(l,s)=>!s.n?ancienneValeur(l):l==='*'||l!==l.toUpperCase()?0:
 'KQWXYZ'.includes(l)?8:'JHFV'.includes(l)?5:'BCMPG'.includes(l)?3:'D'.includes(l)?2:1
function debut(n=11){
 const t=melange(lettres(n))
 return {n,h:[],grille:Array(n*n).fill(''),mains:[t.slice(0,7),t.slice(7,14)],pioche:t.slice(14),points:[0,0],tour:0,passes:0,fin:false,info:'Commence sur l’étoile',dernier:[]}
}
function bonus(i,s){
 const n=taille(s),m=n>>1,a=Math.abs(i%n-m),b=Math.abs(Math.floor(i/n)-m)
 if(!s.n)return [a+b===4?2:a===b&&a===4?3:1,1]
 if(a===b&&(a===m||a===2||a===0))return [1,a===m?3:2]
 if(a+b===m+1&&Math.min(a,b)===2)return [3,1]
 return [a+b===m-2||a+b===m&&Math.min(a,b)===0?2:1,1]
}
function voisin(i,d,n){
 const j=i+d
 return j<0||j>=n*n||Math.abs(d)===1&&Math.floor(i/n)!==Math.floor(j/n)?-1:j
}
// La même fonction décompte les poses, les croisements et le journal.
function compter(s,b,cases){
 const n=taille(s),mots=new Map(),refus=new Set()
 for(const i of cases)for(const d of [1,n]){
  let j=i
  while(b[voisin(j,-d,n)])j=voisin(j,-d,n)
  const cle=j+':'+d
  if(mots.has(cle))continue
  let mot='',score=0,mult=1,indices=[]
  while(b[j]){
   const [l,m]=cases.includes(j)?bonus(j,s):[1,1]
   mot+=b[j].toUpperCase();score+=valeur(b[j],s)*l;mult*=m;indices.push(j)
   j=voisin(j,d,n)
  }
  if(mot.length<2)continue
  if(!dico.has(mot))indices.forEach(k=>refus.add(k))
  mots.set(cle,{mot,score:score*mult})
 }
 const liste=[...mots.values()].sort((a,b)=>b.mot.length-a.mot.length)
 const prime=s.n?(cases.length===7?35:0):5*Math.max(0,liste.length-1)
 const score=liste.reduce((a,m)=>a+m.score,0)+prime
 const erreur=!liste.length?'Deux lettres minimum':refus.size?liste.filter(m=>!dico.has(m.mot)).map(m=>m.mot).join(', ')+' hors lexique':''
 return {grille:b,nom:liste[0]?.mot,score,prime,liste,refus,erreur}
}
// Chaque clé est l’indice réel de la lettre, même après rangement du chevalet.
// Une pose de joker transporte [case, lettre] et reste en minuscule sur la grille.
function calcul(s,c){
 const main=s.mains[s.tour%2],b=s.grille.slice(),cases=[],n=taille(s),centre=n*n>>1
 for(const [k,v] of Object.entries(c)){
  if(!/^[0-6]$/.test(k)||!main[k])return {erreur:'Lettre indisponible'}
  let l=main[k],i=v
  if(l==='*'){
   if(!Array.isArray(v)||v.length!==2||typeof v[1]!=='string'||!/^[A-Z]$/.test(v[1]))return {erreur:'Choisis ton joker'}
   i=v[0];l=v[1].toLowerCase()
  }
  if(!Number.isInteger(i)||i<0||i>=n*n||b[i])return {erreur:'Case indisponible'}
  b[i]=l;cases.push(i)
 }
 if(!cases.length)return {erreur:'Pose une lettre'}
 const p=cases[0],d=cases.every(i=>i%n===p%n)?n:1
 if(d===1&&!cases.every(i=>Math.floor(i/n)===Math.floor(p/n)))return {erreur:'Aligne tes lettres'}
 for(let i=Math.min(...cases);i<=Math.max(...cases);i+=d)if(!b[i])return {erreur:'Comble les espaces'}
 if(!b[centre])return {erreur:'Passe par l’étoile'}
 if(s.grille[centre]&&!cases.some(i=>[1,-1,n,-n].some(j=>s.grille[voisin(i,j,n)])))return {erreur:'Relie ton mot aux autres'}
 return {...compter(s,b,cases),cases}
}
function jouer(s,c){
 if(s.fin)return 'Partie terminée'
 const p=s.tour%2,main=s.mains[p]
 if(c===null||c==='echange'||Array.isArray(c)){
  if(c!==null){
   const ids=c==='echange'?[...main].map((_,i)=>i):c
   if(!ids.length||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||!main[i]))return 'Choisis tes lettres'
   if(s.pioche.length<ids.length)return 'Pioche insuffisante'
   s.mains[p]=[...main].filter((_,i)=>!ids.includes(i)).join('')+s.pioche.slice(0,ids.length)
   s.pioche=melange(s.pioche.slice(ids.length)+ids.map(i=>main[i]).join(''))
  }
  s.info=c?'Chevalet échangé':'Tour passé';s.passes++;s.dernier=[]
  s.h?.push(c?'e':'p')
 }else{
  const r=calcul(s,c)
  if(r.erreur)return r.erreur
  s.grille=r.grille;s.points[p]+=r.score;s.info=r.nom+'  +'+r.score;s.passes=0;s.dernier=r.cases
  s.h?.push(r.cases)
  const reste=[...main].filter((_,i)=>!Object.hasOwn(c,i)).join('')
  const nb=capacite(s)-reste.length
  s.mains[p]=reste+s.pioche.slice(0,nb);s.pioche=s.pioche.slice(nb)
 }
 s.tour++
 if(!s.mains[p]||s.passes>=4){
  s.fin=true
  s.points=s.points.map((v,i)=>v-[...s.mains[i]].reduce((a,l)=>a+valeur(l,s),0))
 }
}
function journal(s){
 if(!s.h)return [s.info]
 const b=Array(s.grille.length).fill('')
 return s.h.map((c,t)=>{
  let msg=c==='p'?'Passe':'Échange'
  if(Array.isArray(c)){
   for(const i of c)b[i]=s.grille[i]
   const r=compter(s,b,c)
   msg=r.liste.map(m=>m.mot+' '+m.score).join(' + ')+(r.prime?' + prime '+r.prime:'')+' = '+r.score
  }
  return (t+1)+' · J'+(t%2+1)+'   '+msg
 })
}
// Recherche par préfixe dans le lexique trié. Les départs proches des
// lettres jouées passent en premier. La limite protège le rendu sur mobile.
function mado(s,niveau=1){
 const n=taille(s),b=s.grille,main=s.mains[s.tour%2],milieu=n*n>>1
 const voisins=i=>[1,-1,n,-n].map(d=>voisin(i,d,n)).filter(j=>j>=0)
 const ancrages=b[milieu]?b.flatMap((l,i)=>!l&&voisins(i).some(j=>b[j])?[i]:[]):[milieu]
 const departs=new Map()
 for(const a of ancrages)for(const d of [1,n]){
  let vides=0
  for(let i=a;i>=0;i=voisin(i,-d,n)){
   if(!b[i]&&++vides>main.length)break
   if(!b[voisin(i,-d,n)])departs.set(i+':'+d,[i,d,vides])
  }
 }
 const fin=performance.now()+[55,170,380][niveau],c={},vus=new Set()
 let best=null,points=-Infinity,stop=false,essais=0
 function cherche(i,d,prefixe,reste,lo,hi){
  if(stop||++essais%128===0&&performance.now()>fin){stop=true;return}
  if(!b[i]&&reste.length<main.length&&dico.has(prefixe)){
   const cle=JSON.stringify(c)
   if(!vus.has(cle)){
    vus.add(cle)
    const r=calcul(s,c)
    if(!r.erreur){
     let valeurCoup=r.score
     if(niveau===2){
      // Fermer les accès aux cases mot et limiter celles ouvertes en retour.
      const ouvertes=new Set()
      for(const k of r.cases)for(const j of voisins(k))if(!r.grille[j]&&bonus(j,s)[1]>1&&!voisins(j).some(x=>b[x]))ouvertes.add(j)
      valeurCoup-=ouvertes.size*6
      valeurCoup+=r.cases.filter(k=>bonus(k,s)[1]>1).length*3
     }
     if(valeurCoup>points){best={...c};points=valeurCoup}
     if(niveau===0||niveau===1&&vus.size>180){stop=true;return}
    }
   }
  }
  if(i<0||!reste.length&&!b[i])return
  function borne(t){
   let a=lo,z=hi
   while(a<z){const m=(a+z)>>1;if(motsTries[m]<t)a=m+1;else z=m}
   return a
  }
  function suite(l,r){
   const t=prefixe+l,a=borne(t)
   if(a<hi&&motsTries[a].startsWith(t))cherche(voisin(i,d,n),d,t,r,a,borne(t+'['))
  }
  if(b[i])return suite(b[i].toUpperCase(),reste)
  const deja=new Set()
  for(const k of reste){
   const l=main[k]
   if(deja.has(l))continue
   deja.add(l)
   const r=reste.filter(j=>j!==k)
   for(const v of l==='*'?alphabet:l){
    c[k]=l==='*'?[i,v]:i;suite(v,r);delete c[k]
    if(stop)return
   }
  }
 }
 const ids=[...main].map((_,k)=>k).sort((a,b)=>(main[a]==='*')-(main[b]==='*'))
 for(const [i,d] of [...departs.values()].sort((a,b)=>a[2]-b[2])){
  cherche(i,d,'',ids,0,motsTries.length)
  if(stop)break
 }
 return best||(s.pioche.length>=main.length?'echange':null)
}
