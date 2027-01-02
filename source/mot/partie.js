const net=new Net(()=>g),base=location.href.split('#')[0]
const voix=new Voice(net)
$('micro').onclick=()=>voix.toggle()
voix.onChange=()=>{
 $('micro').textContent=voix.mic?'Couper le micro':'Activer le micro'
 if(voix.err){note=voix.err;dessiner()}
}
function commencer(m,partie=debut(+$("format").value),camp=0){
 if(m!=='direct'||mode!=='direct'||!partie.tour)conservees=[0,0]
 $('micro').hidden=m!=='direct';mode=m;g=partie;moi=camp;cache=false;attente=false;note='';pose={};choix=confirme=-1;drag=null
 $('menu').hidden=true;$('actions').hidden=false;document.body.className=''
 $('envoyer').hidden=true;initialiserTour();if(fondN!==taille(g)||ancienFond!==!g.n)fond();dessiner()
}
function quitter(){
 voix.quit();net.gone(true);net.close(true)
 location.replace(base.split('?')[0]+'?menu')
 if(location.search==='?menu')location.reload()
}
$('rejouer').onclick=()=>commencer(mode)
function salon(){
 $('modes').hidden=true;$('duo').hidden=false;$('etat').textContent='Crée une table ou indique le code reçu.'
}
function rejoindre(){
 if(/^\d{6}$/.test($('code').value))net.join($('code').value)
 else $('etat').textContent='Entre six chiffres.'
}
async function partager(url){
 try{
  if(navigator.share)return await navigator.share({title:'Le Mot juste',url})
  await navigator.clipboard.writeText(url)
  if(mode){note='Lien copié · envoie-le à ton ami';dessiner()}
  else $('etat').textContent='Invitation copiée · code '+net.code
 }catch(e){
  if(e.name==='AbortError')return
  const el=$('copie');(mode?$('actions'):$('duo')).after(el);el.value=url;el.hidden=false;el.select()
 }
}
$('invite').onclick=()=>partager(base+'#table-'+net.code)
net.onChange=()=>{
 $('invite').hidden=net.status!=='attente'
 $('etat').textContent=net.err||net.note||(net.status==='attente'?'Code de la table · '+net.code:'Connexion…')
}
function synchroniser(){
 // L'invité ne reçoit que son chevalet et la taille de la pioche.
 net.tell({k:'plateau',partie:{...g,mains:['',g.mains[1]],pioche:'?'.repeat(g.pioche.length)}})
}
net.onEvent=e=>{
 if(e==='connecte'&&net.host){commencer('direct');synchroniser()}
 if(e==='retour'){voix.back();note='';if(net.host)synchroniser();dessiner()}
 if(e==='coupe')voix.cut()
 if(e==='parti')voix.quit()
 if(e==='coupe'||e==='parti'){note=e==='coupe'?'Reconnexion…':'Ton ami est parti';dessiner()}
}
net.onMessage=m=>{
 if(m.k==='mic'||m.k==='rtc')return voix.signal(m)
 if(!net.host&&m.k==='plateau'&&valide(m.partie,true))commencer('direct',m.partie,1)
 if(net.host&&m.k==='coup'&&g.tour%2===1&&m.tour===g.tour){
  const c=m.c
  if(c===null||c==='echange'||(c&&typeof c==='object'))jouer(g,c)
  initialiserTour();synchroniser();dessiner()
 }
}
function envoi(c){
 const p=g.tour%2
 const reste=mainVue().length-(c===null?0:c==='echange'?mainVue().length:Object.keys(c).length)
 if(mode==='direct'&&!net.host){
  const erreur=jouer(structuredClone(g),c)
  if(erreur)note=erreur
  else {conservees[p]=reste;attente=true;net.tell({k:'coup',c,tour:g.tour})}
  dessiner();return
 }
 const erreur=jouer(g,c)
 if(erreur){note=erreur;dessiner();return}
 conservees[p]=reste;initialiserTour();note='';clic()
 if(mode==='direct')synchroniser()
 if(mode==='local'&&!g.fin)cache=true
 if(mode==='loin'){
  $('envoyer').hidden=false;note='Envoie le lien à ton ami'
  const lien=location.origin+location.pathname.replace(/index[.]html$/,'')+(g.n?'#3'+coderPartie(g):'#2'+coderTour(g))
  $('envoyer').onclick=()=>partager(lien)
 }
 dessiner()
 if(mode==='solo'&&!g.fin){
  const partie=g
  setTimeout(()=>{if(g===partie){jouer(g,mado(g,+$('niveau').value));initialiserTour();clic();dessiner()}},480)
 }
}
function valide(s,direct=false){
 if(!s||s.n!==undefined&&![11,13].includes(s.n))return false
 const n=taille(s)
 if(!Array.isArray(s.grille)||s.grille.length!==n*n||!s.grille.every(l=>typeof l==='string'&&/^[A-Za-z]?$/.test(l))||
 !Array.isArray(s.mains)||s.mains.length!==2||!s.mains.every(l=>typeof l==='string'&&l.length<=capacite(s)&&/^[A-Z*]*$/.test(l))||
 !Array.isArray(s.points)||s.points.length!==2||!s.points.every(Number.isSafeInteger)||
 !Number.isSafeInteger(s.tour)||s.tour<0||!Number.isInteger(s.passes)||typeof s.fin!=='boolean'||
 !Array.isArray(s.dernier)||typeof s.info!=='string'||s.info.length>80||typeof s.pioche!=='string')return false
 if(s.n&&(!Array.isArray(s.h)||s.h.length!==s.tour||!s.h.every(c=>c==='p'||c==='e'||Array.isArray(c)&&c.length<=7&&c.every(i=>Number.isInteger(i)&&s.grille[i]))))return false
 if(!s.n&&(s.h!==undefined||s.grille.some(l=>l!==l.toUpperCase())))return false
 if(direct)return /^\?{0,110}$/.test(s.pioche)
 const total=s.grille.join('').replace(/[a-z]/g,'*')+s.mains.join('')+s.pioche
 return /^[A-Z*]*$/.test(s.pioche)&&[...total].sort().join('')===[...(s.n?lettres(n):sac)].sort().join('')
}
// V3 : une seule copie des lettres. Chaque tour décrit les cases ajoutées,
// ce qui permet de retrouver le plateau, les scores et le journal.
function coderPartie(s){
 let flux=''
 for(const c of s.h){
  if(typeof c==='string')flux+=c
  else{
   flux+=String.fromCharCode(c.length)
   for(const i of c)flux+=String.fromCharCode(i)+s.grille[i]
  }
 }
 return [s.n,...s.mains,s.pioche,btoa(flux).replaceAll('/','_').replaceAll('+','-').replaceAll('=','')].join('~')+'_'
}
function lirePartie(hash){
 const [format,a,b,pioche,texte]=hash.slice(2,-1).split('~')
 if(!['11','13'].includes(format)||!hash.endsWith('_'))throw Error()
 const s=debut(+format),flux=atob(texte.replaceAll('_','/').replaceAll('-','+'))
 for(let j=0;j<flux.length;){
  if(s.fin)throw Error()
  const t=flux[j++]
  if(t==='e'||t==='p'){
   s.info=t==='e'?'Chevalet échangé':'Tour passé';s.passes++;s.dernier=[];s.h.push(t)
  }else{
   const nb=t.charCodeAt(0),cases=[]
   if(nb<1||nb>7)throw Error()
   for(let k=0;k<nb;k++){
    const i=flux.charCodeAt(j++),l=flux[j++]
    if(!l||!/^[a-zA-Z]$/.test(l)||s.grille[i]!=='')throw Error()
    cases.push(i);s.grille[i]=l
   }
   const r=compter(s,s.grille,cases)
   if(!r.nom)throw Error()
   s.points[s.tour%2]+=r.score;s.info=r.nom+'  +'+r.score;s.passes=0;s.dernier=cases;s.h.push(cases)
  }
  s.tour++;s.fin=s.passes>=4
 }
 s.mains=[a,b];s.pioche=pioche
 if(!a||!b)s.fin=true
 if(s.fin)s.points=s.points.map((v,i)=>v-[...s.mains[i]].reduce((a,l)=>a+valeur(l,s),0))
 if(!valide(s)||coderPartie(s)!==hash.slice(2))throw Error()
 return s
}
// V2 : les nombres dans la grille comptent les cases vides consécutives.
// Les lettres restent dans l'ordre exact des chevalets et de la pioche.
function coderTour(s){
 const grille=s.grille.map(l=>l||'_').join('').replace(/_+/g,v=>v.length)
 const info=s.info==='Tour passé'?'p':s.info==='Chevalet échangé'?'e':s.info.replace('  +','-')
 const dernier=s.dernier.map(i=>i.toString(36).padStart(2,'0')).join('')
 return [s.tour,s.passes,+s.fin,...s.points,info,dernier,grille,...s.mains,s.pioche].join('~')+'_'
}
function lireTour(hash){
 if(hash.length>5000)throw Error()
 if(hash.startsWith('#3'))return lirePartie(hash)
 if(hash.startsWith('#tour-')){
  return JSON.parse(decodeURIComponent(atob(hash.slice(6).replaceAll('_','/').replaceAll('-','+'))))
 }
 if(hash.length>400||!hash.endsWith('_'))throw Error()
 const champs=hash.slice(2,-1).split('~')
 const [tour,passes,fin,a,b,msg,cases,plateau,m1,m2,pioche]=champs
 if(champs.length!==11||!/^[01]$/.test(fin)||!/^([0-3][0-9a-z]){0,6}$/.test(cases)||
    !/^(p|e|[A-Z]{2,11}-[0-9]+)$/.test(msg)||!/^[A-Z0-9]+$/.test(plateau))throw Error()
 const grille=[]
 for(const v of plateau.match(/[A-Z]|[0-9]+/g)){
  if(+v>121)throw Error()
  if(+v)grille.push(...Array(+v).fill(''))
  else grille.push(v)
 }
 const dernier=(cases.match(/../g)||[]).map(v=>parseInt(v,36))
 const info=msg==='p'?'Tour passé':msg==='e'?'Chevalet échangé':msg.replace('-','  +')
 const s={grille,mains:[m1,m2],pioche,points:[+a,+b],tour:+tour,passes:+passes,fin:fin==='1',info,dernier}
 if(dernier.some(i=>!grille[i])||coderTour(s)!==hash.slice(2))throw Error()
 return s
}
async function ouvrir(){
 await document.fonts.load('600 40px Jost');await document.fonts.load('40px "Abril Fatface"')
 fond()
 const exemple=debut()
 Array.from('CAFE').forEach((l,i)=>exemple.grille[58+i]=l)
 Array.from('FLEUR').forEach((l,i)=>exemple.grille[60+i*11]=l)
 exemple.mains[0]='BISTRO';g=exemple;initialiserTour();dessiner()
 try{
  const rep=await fetch('https://cdn.jsdelivr.net/npm/an-array-of-french-words@2.0.0/index.json',{cache:'force-cache'})
  if(!rep.ok)throw Error()
  charger(await rep.json())
  if(!dico.has('MAISON'))throw Error()
 }catch{
  $('etat').textContent='Lexique indisponible. Vérifie ta connexion.';$('retry').hidden=false;return
 }
 $('etat').textContent='';$('modes').hidden=false
 if(/^#table-\d{6}$/.test(location.hash)){salon();$('code').value=location.hash.slice(7);rejoindre()}
 if(location.hash.startsWith('#tour-')||/^#[23]/.test(location.hash)){
  try{
   const s=lireTour(location.hash)
   if(!valide(s))throw Error()
   commencer('loin',s,s.tour%2)
  }catch{$('etat').textContent='Lien incomplet. Redemande le dernier coup.'}
 }
}
ouvrir()
