const net=new Net('ludaro-mot-salon-', 'mot-salon'),base=location.href.split('#')[0]
let sieges=[], abandon=false, derniereErreur=''
const coupure=()=>!!net.cut||net.autres().some(p=>!p.la)
net.occupe=()=>mode==='direct'
net.sauve=()=>net.host&&mode==='direct'&&!abandon?{g,sieges}:null
$('micro').onclick=()=>net.voix.toggle()
Id.champs($('identite'),()=>net.presenter())
function commencer(m,partie=debut(),camp=0){
 $('micro').hidden=m!=='direct';mode=m;g=partie;moi=camp;cache=false;attente=false;note='';pose={};choix=confirme=-1;drag=null
 $('menu').hidden=true;$('actions').hidden=false;document.body.className=''
 $('envoyer').hidden=true;dessiner()
}
function quitter(){
 net.fini(true);net.close(true)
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
net.change=()=>{
 const actif=net.on||['ouverture','attente','recherche','accord'].includes(net.status)
 $('connexion').hidden=!!actif
 $('invite').hidden=!net.host||!net.code||net.n>=4||mode==='direct'
 $('depart').hidden=!net.host||!net.on||net.n<2||coupure()||!!net.demandes.length||mode==='direct'
 $('etat').textContent=net.err||net.note||(net.host&&net.code?'Code de la table · '+net.code:net.on?'En attente du départ':actif?'Connexion…':'')
 $('places').textContent=[...net.places.values()].sort((a,b)=>a.s-b.s).map(p=>net.nomDe(p.s)+(p.la?'':' (…)')).join(' · ')
 $('demandes').replaceChildren()
 for(const demande of net.demandes){
  const ligne=document.createElement('div')
  ligne.textContent=demande.q.nom||'Un joueur'
  for(const [t,f] of [['Accepter','accepter'],['Refuser','refuser']]){
   const b=document.createElement('button');b.textContent=t;b.onclick=()=>net[f](demande);ligne.append(b)
  }
  $('demandes').append(ligne)
 }
 $('micro').hidden=mode!=='direct'||net.parRelais||!net.autres().some(p=>p.la&&!p.relais)
 $('micro').textContent=net.voix.err||(net.voix.mic?'Couper le micro':'Activer le micro')
 if(mode==='direct')dessiner()
}
function vuePrivee(g,j){return {...g,mains:g.mains.map((m,i)=>i===j?m:''),pioche:'?'.repeat(g.pioche.length)}}
function synchroniser(erreur='',dest=-1){
 if(!net.host)return
 for(const [j,s] of sieges.entries())if(s!==net.moi&&(dest===-1||dest===s))
  net.telA(s,{k:'plateau',partie:vuePrivee(g,j),sieges,erreur})
 net.garder()
}
function appliquer(c){
 if(c!==null&&c!=='echange'&&(!c||typeof c!=='object'||Array.isArray(c)))return 'Coup invalide'
 return jouer(g,c)
}
$('depart').onclick=()=>{
 if(!net.host||!net.on||net.n<2||net.n>4||coupure()||net.demandes.length||mode==='direct')return
 sieges=[0,...net.autres().map(p=>p.s)]
 abandon=false;commencer('direct',debut(sieges.length),0)
 net.verrouiller(true);synchroniser();net.change()
}
net.dit=m=>{
 if(mode==='direct'&&(m.k==='_sorti'||m.k==='_parti'||m.k==='fini'&&m.d===0)){
  if(!g.fin){abandon=true;attente=false;pose={};net.oublier();dessiner()}
  if(net.host)net.tell({k:'fini'})
  return
 }
 if(net.host&&m.k==='_retour'&&mode==='direct')synchroniser('',m.d)
 if(!net.host&&m.k==='plateau'&&m.d===0&&valide(m.partie,true)&&Array.isArray(m.sieges)&&m.sieges.length===m.partie.mains.length&&new Set(m.sieges).size===m.sieges.length&&m.sieges.every(s=>Number.isInteger(s)&&s>=0&&s<4)&&m.sieges.includes(net.moi)&&m.partie.mains.every((main,j)=>j===m.sieges.indexOf(net.moi)||main==='')){
  if(mode==='direct'&&m.partie.tour<g.tour)return
  sieges=m.sieges;abandon=false;commencer('direct',m.partie,sieges.indexOf(net.moi))
  note=typeof m.erreur==='string'?m.erreur.slice(0,100):'';net.change()
 }
 if(net.host&&mode==='direct'&&!abandon&&m.k==='coup'&&sieges[g.tour%g.mains.length]===m.d&&m.tour===g.tour){
  const erreur=coupure()?'Reconnexion des joueurs…':appliquer(m.c)
  if(erreur)synchroniser(erreur,m.d);else synchroniser()
  dessiner()
 }
}
function envoi(c){
 if(!actif())return
 if(mode==='direct'&&!net.host){
  const erreur=c==='echange'&&g.pioche.length<g.mains[moi].length?'Pioche insuffisante':c&&c!=='echange'?calcul(g,c):null
  if(typeof erreur==='string')note=erreur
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
  const lien=base+'#tour-'+btoa(encodeURIComponent(JSON.stringify(g))).replaceAll('/','_').replaceAll('+','-')
  $('envoyer').onclick=()=>partager(lien)
 }
 dessiner()
 if(mode==='solo'&&!g.fin)setTimeout(()=>{jouer(g,mado(g));clic();dessiner()},550)
}
function valide(s,direct=false){
 const chaine=(v,n)=>typeof v==='string'&&v.length<=n&&/^[A-Z]*$/.test(v)
 if(!s||!Array.isArray(s.grille)||s.grille.length!==121||!s.grille.every(l=>chaine(l,1))||
 !Array.isArray(s.mains)||(direct?![2,3,4].includes(s.mains.length):s.mains.length!==2)||!s.mains.every(l=>chaine(l,6))||
 !Array.isArray(s.points)||s.points.length!==s.mains.length||!s.points.every(Number.isSafeInteger)||
 !Number.isSafeInteger(s.tour)||s.tour<0||!Number.isInteger(s.passes)||typeof s.fin!=='boolean'||
 !Array.isArray(s.dernier)||typeof s.info!=='string'||s.info.length>80||typeof s.pioche!=='string')return false
 return direct?/^\?{0,110}$/.test(s.pioche):chaine(s.pioche,110)&&[...s.grille.join('')+s.mains.join('')+s.pioche].sort().join('')===[...sac].sort().join('')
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
 const retour=net.restore()
 if(retour){salon();if(retour.host&&retour.p&&retour.p.g&&Array.isArray(retour.p.sieges)){sieges=retour.p.sieges;commencer('direct',retour.p.g,0);net.change()}}
 else if(/^#table-\d{6}$/.test(location.hash)){salon();$('code').value=location.hash.slice(7);rejoindre()}
 if(location.hash.startsWith('#tour-')){
  try{
   if(location.hash.length>5000)throw Error()
   const s=JSON.parse(decodeURIComponent(atob(location.hash.slice(6).replaceAll('_','/').replaceAll('-','+'))))
   if(!valide(s))throw Error()
   commencer('loin',s,s.tour%2)
  }catch{$('etat').textContent='Lien incomplet. Redemande le dernier coup.'}
 }
}
ouvrir()
