const net=new Net(()=>g),base=location.href.split('#')[0]
const voix=new Voice(net)
$('micro').onclick=()=>voix.toggle()
voix.onChange=()=>{
 $('micro').textContent=voix.mic?'Couper le micro':'Activer le micro'
 if(voix.err){note=voix.err;dessiner()}
}
function commencer(m,partie=debut(),camp=0){
 $('micro').hidden=m!=='direct';mode=m;g=partie;moi=camp;cache=false;attente=false;note='';pose={};choix=confirme=-1;drag=null
 $('menu').hidden=true;$('actions').hidden=false;document.body.className=''
 $('envoyer').hidden=true;dessiner()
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
  if(c===null||c==='echange'||(c&&typeof c==='object'&&!Array.isArray(c)))jouer(g,c)
  synchroniser();dessiner()
 }
}
function envoi(c){
 if(mode==='direct'&&!net.host){
  const erreur=jouer(structuredClone(g),c)
  if(erreur)note=erreur
  else {attente=true;net.tell({k:'coup',c,tour:g.tour})}
  dessiner();return
 }
 const erreur=jouer(g,c)
 if(erreur){note=erreur;dessiner();return}
 pose={};choix=confirme=-1;note='';clic()
 if(mode==='direct')synchroniser()
 if(mode==='local'&&!g.fin)cache=true
 if(mode==='loin'){
  $('envoyer').hidden=false;note='Envoie le lien à ton ami'
  const lien=location.origin+location.pathname.replace(/index[.]html$/,'')+'#2'+coderTour(g)
  $('envoyer').onclick=()=>partager(lien)
 }
 dessiner()
 if(mode==='solo'&&!g.fin)setTimeout(()=>{jouer(g,mado(g));clic();dessiner()},550)
}
function valide(s,direct=false){
 const chaine=(v,n)=>typeof v==='string'&&v.length<=n&&/^[A-Z]*$/.test(v)
 if(!s||!Array.isArray(s.grille)||s.grille.length!==121||!s.grille.every(l=>chaine(l,1))||
 !Array.isArray(s.mains)||s.mains.length!==2||!s.mains.every(l=>chaine(l,6))||
 !Array.isArray(s.points)||s.points.length!==2||!s.points.every(Number.isSafeInteger)||
 !Number.isSafeInteger(s.tour)||s.tour<0||!Number.isInteger(s.passes)||typeof s.fin!=='boolean'||
 !Array.isArray(s.dernier)||typeof s.info!=='string'||s.info.length>80||typeof s.pioche!=='string')return false
 return direct?/^\?{0,110}$/.test(s.pioche):chaine(s.pioche,110)&&[...s.grille.join('')+s.mains.join('')+s.pioche].sort().join('')===[...sac].sort().join('')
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
 exemple.mains[0]='BISTRO';g=exemple;dessiner()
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
 if(location.hash.startsWith('#tour-')||location.hash.startsWith('#2')){
  try{
   const s=lireTour(location.hash)
   if(!valide(s))throw Error()
   commencer('loin',s,s.tour%2)
  }catch{$('etat').textContent='Lien incomplet. Redemande le dernier coup.'}
 }
}
ouvrir()
