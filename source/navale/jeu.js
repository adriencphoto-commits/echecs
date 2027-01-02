const $=id=>document.getElementById(id),table=$('table'),ctx=table.getContext('2d')
const tailles=[5,4,3,3,2], noms=['Porte-avions','Cuirassé','Croiseur','Sous-marin','Patrouilleur']
const valide=i=>Number.isInteger(i)&&i>=0&&i<100
const coord=i=>'ABCDEFGHIJ'[i%10]+(1+Math.floor(i/10))
const voisin=(a,b)=>valide(b)&&(Math.abs(a-b)===10||Math.abs(a-b)===1&&Math.floor(a/10)===Math.floor(b/10))
function placer(f,k,p,d){
 const cases=Array.from({length:tailles[k]},(_,i)=>p+i*d)
 if(cases.some((x,i)=>!valide(x)||i&&!voisin(cases[i-1],x)||f.some((s,j)=>j!==k&&s.includes(x))))return false
 f[k]=cases
 return true
}
function flotte(){
 const f=[]
 for(let k=0;k<5;k++)while(!placer(f,k,Math.floor(Math.random()*100),Math.random()<.5?1:10)){}
 return f
}
function debut(){
 return {f:[flotte(),flotte()],tirs:[{},{}],prets:[false,false],tour:0,fin:false,bonus:$('bonus').checked,n:0}
}
let mode='',g=debut(),moi=0,choix=0,cache=false,note='',drag=null,effet=null,rafraichir=()=>{},audio
const net=new Net(()=>({g,moi})),voix=new Voice(net),base=location.href.split('#')[0]
const pose=()=>!g.prets[moi],pret=()=>g.prets.every(Boolean)
function clic(type=0){
 try{
 audio??=new AudioContext()
 audio.resume()
 const n=audio.sampleRate*(type?0.65:.07)|0,b=audio.createBuffer(1,n,audio.sampleRate),a=b.getChannelData(0)
 let v=0
 for(let i=0;i<n;i++){
  v=v*(type>1?.97:.72)+(Math.random()-.5)*.24
  a[i]=(type?v:Math.sin(i*.14)*.09)*Math.exp(-5*i/n)
 }
 const s=audio.createBufferSource();s.buffer=b;s.connect(audio.destination);s.start()
 }catch{}
}
function commencer(m){
 mode=m;g=debut();moi=m==='direct'&&!net.host?1:0
 if(m==='direct')g.f[1-moi]=[]
 if(m==='solo')g.prets[1]=true
 choix=0;cache=false;effet=drag=null;note=''
 $('menu').hidden=true;$('actions').hidden=false;$('micro').hidden=m!=='direct'
 document.body.className='';dessiner()
}
function resultat(c,i){
 const s=g.f[c].find(s=>s.includes(i))
 return !s?1:s.every(x=>x===i||g.tirs[c][x])?3:2
}
function appliquer(i,r){
 const a=g.tour,c=1-a
 g.tirs[c][i]=r;g.n++
 g.fin=Object.values(g.tirs[c]).filter(v=>v>1).length===17
 if(!g.fin&&(!g.bonus||r===1))g.tour=c
 g.dernier={i,r,a}
 effet={i,r,c,t:performance.now()}
 clic(r);animer(effet)
 const partie=g,tourAnimation=g.n
 setTimeout(()=>{
  if(partie!==g||g.fin||g.n!==tourAnimation)return
  effet=null
  if(mode==='local'&&moi!==g.tour){cache=true;moi=g.tour;dessiner()}
  if(mode==='solo'&&g.tour===1)tirIA()
 },1050)
}
function tirIA(){
 const t=g.tirs[0],libres=Array.from({length:100},(_,i)=>i).filter(i=>!t[i])
 const proches=libres.filter(i=>[i-10,i+10,i-1,i+1].some(j=>voisin(i,j)&&t[j]===2))
 const choix=proches.length?proches:libres
 const i=choix[Math.floor(Math.random()*choix.length)]
 appliquer(i,resultat(0,i))
}
function tirer(i){
 if(!pret()||g.fin||g.tour!==moi||!valide(i)||g.tirs[1-moi][i]||g.demande||effet)return
 if(mode==='direct'){
  if(!net.on||net.cut)return
  g.demande={k:'tir',n:g.n,i};net.tell(g.demande);dessiner()
 }else appliquer(i,resultat(1-moi,i))
}
function confirmer(){
 g.prets[moi]=true
 if(mode==='local'){moi=1-moi;cache=true;choix=0}
 if(mode==='direct')net.setReady(true)
 note='';dessiner()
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
  if(navigator.share)return await navigator.share({title:'Bataille navale',url})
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
$('micro').onclick=()=>voix.toggle()
voix.onChange=()=>{$('micro').textContent=voix.mic?'Couper le micro':'Activer le micro';note=voix.err||'';dessiner()}
function synchroniser(){
 if(net.host)net.tell({k:'regle',bonus:g.bonus})
 net.setReady(g.prets[moi])
 if(g.demande)net.tell(g.demande)
}
net.onEvent=(e,v)=>{
 if(e==='connecte'){commencer('direct');synchroniser()}
 if(e==='pret')g.prets[1-moi]=!!v
 if(e==='retour'){voix.back();note='';synchroniser()}
 if(e==='coupe'){voix.cut();note='Reconnexion…'}
 if(e==='parti'){voix.quit();note='Ton ami est parti'}
 dessiner()
}
net.onMessage=m=>{
 if(m.k==='mic'||m.k==='rtc')return voix.signal(m)
 if(m.k==='regle'&&!net.host&&!g.n){g.bonus=!!m.bonus;dessiner()}
 if(!pret()||!valide(m.i))return
 // Un tir répété après une coupure reçoit exactement la même réponse.
 if(m.k==='tir'){
  if(g.reponse&&g.reponse.n===m.n&&g.reponse.i===m.i)return net.tell(g.reponse)
  if(g.fin||g.tour===moi||g.n!==m.n||g.tirs[moi][m.i])return
  const r=resultat(moi,m.i)
  g.reponse={k:'impact',n:g.n,i:m.i,r}
  appliquer(m.i,r);net.tell(g.reponse)
 }
 if(m.k==='impact'&&g.demande&&m.i===g.demande.i&&m.n===g.n&&[1,2,3].includes(m.r)){
  g.demande=null;appliquer(m.i,m.r)
 }
}
const or='#f6d184',creme='#ffefd5'
function texte(s,x,y,t,c=creme,titre=false){
 ctx.fillStyle=c;ctx.font=titre?t+'px "Abril Fatface"':'600 '+t+'px Jost'
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,x,y,1020)
}
function rect(x,y,w,h,c,r=12){
 ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
}
function rond(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
function bouton(x,y,w,s,fort=false){
 rect(x,y,w,124,fort?or:'#b6925e')
 if(!fort)rect(x+3,y+3,w-6,118,'#184737')
 texte(s,x+w/2,y+63,48,fort?'#103827':creme)
}
function navire(s,k){
 ctx.save();ctx.translate(s[0]%10+.5,Math.floor(s[0]/10)+.5)
 if(s[1]-s[0]===10)ctx.rotate(Math.PI/2)
 const l=s.length-1,actif=pose()&&k===choix
 ctx.shadowColor='#002536';ctx.shadowBlur=10;ctx.shadowOffsetY=6
 ctx.beginPath();ctx.moveTo(-.47,0);ctx.lineTo(-.02,-.31);ctx.lineTo(l+.31,-.31);ctx.lineTo(l+.31,.31);ctx.lineTo(-.02,.31);ctx.closePath()
 ctx.fillStyle=actif?'#ffcd68':'#d3e2d9';ctx.fill();ctx.shadowBlur=ctx.shadowOffsetY=0
 ctx.strokeStyle=actif?'#fff5b4':'#56798a';ctx.lineWidth=.045;ctx.stroke()
 rect(.1,-.22,l+.1,.44,'#4b6269',.09)
 if(!k){
  rect(.2,-.04,l-.1,.06,creme,0)
  for(let i=0;i<5;i++)rect(.25+i*.55,-.17,.07,.09,or,0)
 }else for(let i=0;i<l;i++){rond(i+.4,0,.15,'#96aead');rect(i+.16,-.03,.22,.06,creme,0)}
 rect(l-.36,-.19,.42,.38,actif?'#fff1c4':'#dce4da',.06)
 rect(l-.29,-.15,.12,.3,'#9b4635',.02)
 ctx.restore()
}
function bassin(c,x,y,u,visible){
 ctx.save();ctx.translate(x,y);ctx.scale(u,u)
 rect(-.16,-.16,10.32,10.32,'#381e16',.12);rect(-.12,-.12,10.24,10.24,or,.07)
 const mer=ctx.createLinearGradient(0,0,7,10)
 mer.addColorStop(0,'#20787b');mer.addColorStop(1,'#0a384b')
 rect(0,0,10,10,mer,0)
 for(let i=0;i<100;i++){
  const a=i%10,b=Math.floor(i/10)
  ctx.strokeStyle='#b9e8d855';ctx.lineWidth=.014;ctx.strokeRect(a,b,1,1)
  ctx.strokeStyle='#a1ead52b'
  const h=b+.2+.5*Math.sin(i*18)**2
  ctx.beginPath();ctx.moveTo(a+.23,h);ctx.bezierCurveTo(a+.4,h-.15,a+.55,h+.14,a+.74,h);ctx.stroke()
 }
 if(visible)g.f[c].forEach((s,k)=>{
  if(s.every(i=>g.tirs[c][i]))return
  navire(s,k)
 })
 if(pose()&&drag?.cible>=0){
  const p=drag.cible-drag.offset*drag.d
  const ok=(drag.d!==1||drag.cible%10>=drag.offset)&&placer(g.f[moi].slice(),choix,p,drag.d)
  for(let n=0;n<tailles[choix];n++){
   const i=p+n*drag.d
   if(valide(i))rect(i%10+.03,Math.floor(i/10)+.03,.94,.94,ok?'#9dfed999':'#fe725988',.06)
  }
 }
 for(const [i,r] of Object.entries(g.tirs[c])){
  const a=i%10+.5,b=Math.floor(i/10)+.5
  rond(a,b,.24,r===1?'#e4f7ed':'#be3d25')
  if(r===1)rond(a,b,.17,'#296476')
  else {ctx.save();ctx.translate(a,b);ctx.rotate(.785);rect(-.18,-.035,.36,.07,creme,0);rect(-.035,-.18,.07,.36,creme,0);ctx.restore()}
 }
 if(effet?.c===c){
  const {i,r,t}=effet,p=Math.min(1,(performance.now()-t)/900)
  ctx.translate(i%10+.5,Math.floor(i/10)+.5)
  ctx.globalAlpha=1-p
  for(let j=0;j<20;j++){
   const h=p*(1+j%4)*.43
   rond(Math.cos(j*7)*h,Math.sin(j*7)*h-2*p*(1-p),.04+(r>1?.26:.1)*p,r===1?'#d2fbff':p>.48?'#3c3a36':j%2?or:'#ff5421')
  }
  if(r===3){ctx.rotate(.45+p);rect(-.85*(1-p),-.2,1.7*(1-p),.4,'#393c3e',.12)}
 }
 ctx.restore()
}
function dessiner(){
 rect(0,0,1100,1560,'#10382d',0)
 rect(10,10,1080,1540,'#bd9656',26);rect(14,14,1072,1532,'#113829',24)
 const joueur=mode==='local'?'Joueur '+(moi+1):'Bataille navale'
 $('rejouer').hidden=!g.fin||mode==='direct'
 if(cache){
  texte('À toi, '+joueur.toLowerCase(),550,610,78,or,true)
  texte('Garde ta flotte à l’abri des regards.',550,730,46)
  bouton(230,832,640,'Je suis prêt',true);rafraichir();return
 }
 const titre=g.fin?(moi===g.tour?'Victoire !':'Défaite…'):pose()?joueur:!pret()?'En attente…':g.tour===moi?'À toi de tirer':'Tir adverse'
 texte(titre,550,74,72,or,true)
 const bois=ctx.createLinearGradient(0,130,0,1130)
 ;['#a86239','#643520','#814424','#512c1c'].forEach((v,i)=>bois.addColorStop(i/3,v))
 rect(35,136,1030,1008,bois,28)
 for(let i=0;i<78;i++)rect(47,150+i*12.7,1006,2,'#ffc47118',1)
 for(const x of [68,1032])for(const y of [170,1110]){rond(x,y,15,or);rect(x-9,y-2,18,4,'#724223')}
 for(let j=0;j<10;j++){texte('ABCDEFGHIJ'[j],145+j*90,174,38);texte(j+1,65,257+j*90,34)}
 bassin(pose()?moi:1-moi,100,212,90,pose())
 if(pose()){
  texte(note||noms[choix]+' · '+tailles[choix]+' cases',550,1201,48,or)
  texte('Glisse un navire ou touche sa nouvelle proue.',550,1265,41)
  bouton(48,1320,310,'Tourner');bouton(380,1320,310,'Mélanger');bouton(712,1320,340,'Prêt',true)
 }else{
  bassin(moi,66,1176,34,true)
  const d=g.dernier
  texte(mode==='local'?joueur+' · ma flotte':'Ma flotte',736,1210,46,or,true)
  texte(note||(g.demande?'Tir en cours…':d?(d.a===moi?'Toi':'Adversaire')+' · '+coord(d.i)+' · '+['','À l’eau','Touché','Coulé'][d.r]:'En attente du premier tir'),736,1300,41)
  texte('Navires coulés   '+Object.values(g.tirs[1-moi]).filter(r=>r===3).length+' / 5',736,1390,42,or)
 }
 texte(g.bonus?'Touché ? On rejoue !':'Un tir par tour',pose()?550:736,1491,37,'#bdd3bd')
 rafraichir()
}
function caseXY(x,y){
 return x>=100&&x<1000&&y>=212&&y<1112?Math.floor((x-100)/90)+10*Math.floor((y-212)/90):-1
}
function deplacer(p,d){
 note=placer(g.f[moi],choix,p,d)?'':'Place le navire sur des cases libres'
}
function appui(x,y){
 if(!mode||g.fin)return
 clic()
 if(cache){if(x>=230&&x<=870&&y>=832&&y<=956){cache=false;dessiner()}return}
 const i=caseXY(x,y)
 if(!pose())return tirer(i)
 const f=g.f[moi],s=f[choix],d=s[1]-s[0]
 note=''
 if(i>=0){
  const k=f.findIndex(b=>b.includes(i))
  if(k<0)deplacer(i,d)
  else {choix=k;drag={i,offset:f[k].indexOf(i),d:f[k][1]-f[k][0]}}
 }else if(y>=1320&&y<=1444){
  if(x>=48&&x<=358)deplacer(s[0],11-d)
  if(x>=380&&x<=690)g.f[moi]=flotte()
  if(x>=712&&x<=1052)return confirmer()
 }
 dessiner()
}
function lacher(x,y){
 if(!drag)return
 const i=caseXY(x,y),{offset,d}=drag
 if(i>=0&&i!==drag.i){
  if(d===1&&i%10<offset)note='Hors du bassin'
  else deplacer(i-offset*d,d)
 }
 drag=null;dessiner()
}
function xy(e){
 const r=table.getBoundingClientRect()
 return [(e.clientX-r.left)*1100/r.width,(e.clientY-r.top)*1560/r.height]
}
table.onpointerdown=e=>{if(e.isPrimary){table.setPointerCapture(e.pointerId);appui(...xy(e))}}
table.onpointermove=e=>{
 if(drag&&e.isPrimary){drag.cible=caseXY(...xy(e));dessiner()}
}
table.onpointerup=e=>{if(e.isPrimary)lacher(...xy(e))}
table.onpointercancel=()=>{drag=null;dessiner()}
document.fonts.ready.then(dessiner)
dessiner()
if(/^#table-\d{6}$/.test(location.hash)){salon();$('code').value=location.hash.slice(7);rejoindre()}
function animer(e){
 if(e!==effet)return
 if(performance.now()-e.t>900)effet=null
 else requestAnimationFrame(()=>animer(e))
 dessiner()
}
