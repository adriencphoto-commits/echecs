const $=id=>document.getElementById(id),table=$('table'),ctx=table.getContext('2d')
let g=debut(),mode='',moi=0,pose={},choix=-1,cache=false,note='',attente=false,drag=null,rafraichir=()=>{}
function actif(){
 return !cache&&!g.fin&&!attente&&(mode==='local'||g.tour%g.mains.length===moi)&&
 (mode!=='direct'||net.on&&!coupure()&&!abandon)
}
function texte(s,x,y,t,c='#fff1cc',face='Jost'){
 ctx.fillStyle=c;ctx.font='600 '+t+'px "'+face+'",serif';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText(s,x,y,1040)
}
function bloc(x,y,w,h,r,c){
 ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
}
function degrade(y,h,...couleurs){
 const f=ctx.createLinearGradient(0,y,0,y+h)
 couleurs.forEach((c,i)=>f.addColorStop(i/(couleurs.length-1),c))
 return f
}
const bois=document.createElement('canvas')
bois.width=1100;bois.height=1560
function fond(){
 bloc(0,0,1100,1560,30,degrade(0,1560,'#a25c32','#5b2917','#894727','#522519'))
 for(let i=0;i<3300;i++){
  const y=Math.random()*1560
  ctx.strokeStyle=i%2?'#ffcd870f':'#16090419';ctx.lineWidth=Math.random()*3
  ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(320,y+Math.random()*26,600,y-24,1100,y+3);ctx.stroke()
 }
 bloc(14,14,1072,1532,20,'#d7a860');bloc(18,18,1064,1524,18,'#411f12')
 bloc(24,24,1052,1512,15,'#103a2d')
 bloc(38,142,1024,1024,9,'#b98b51');bloc(42,146,1016,1016,6,'#382318')
 for(let i=0;i<121;i++){
  const x=44+i%11*92,y=148+Math.floor(i/11)*92,v=bonus(i)
  bloc(x+1,y+1,90,90,5,v===3?'#a34632':v===2?'#347577':(i+Math.floor(i/11))%2?'#326049':'#29543f')
  if(v>1||i===60)texte(i===60?'★':'×'+v,x+46,y+48,40,'#ffdea2')
 }
 bloc(70,1280,960,126,12,degrade(1280,126,'#bc7a42','#60341c','#30180e'))
 bloc(58,1398,984,18,8,'#c38b4c')
 bois.getContext('2d').drawImage(table,0,0)
}
function tuile(l,x,y,w,style=''){
 bloc(x,y+5,w,w,9,'#392313')
 bloc(x,y,w,w,9,degrade(y,w,...(style==='actif'?['#ffec92','#eda93f']:style==='dernier'?['#d7f0cc','#99c5a5']:['#fff2ca','#dbaf75'])))
 texte(l,x+w*.44,y+w*.51,w*.68,'#382318','Abril Fatface')
 texte(valeur(l),x+w*.82,y+w*.78,w*.235,'#6c371d')
}
const boutons=['Rappeler','Échanger','Passer','Valider']
function dessiner(){
 ctx.drawImage(bois,0,0)
 const p=g.tour%g.mains.length,main=g.mains[mode==='local'?p:moi]
 const noms=mode==='direct'?sieges.map(s=>net.nomDe(s).slice(0,12)):mode==='local'?['Joueur 1','Joueur 2']:moi?['Ami','Toi']:['Toi',mode==='solo'?'Mado':'Ami']
 if(noms.length>2){
  noms.forEach((nom,i)=>texte(nom+'  '+g.points[i],210+400*(i%2),48+48*Math.floor(i/2),37,p===i?'#ffda80':'#dfdac4'))
  texte('Pioche · '+g.pioche.length,925,84,34,'#b9c9ba')
 }else{
  for(let i=0;i<2;i++)texte(noms[i]+'   '+g.points[i],i?879:221,83,56,p===i?'#ffda80':'#dfdac4')
  texte('Pioche · '+g.pioche.length,550,84,38,'#b9c9ba')
 }
 function caseTuile(i,l,s){tuile(l,47+i%11*92,149+Math.floor(i/11)*92,86,s)}
 g.grille.forEach((l,i)=>{if(l)caseTuile(i,l,g.dernier.includes(i)?'dernier':'')})
 for(const [k,i] of Object.entries(pose))caseTuile(i,main[k],'actif')
 if(!cache)Array.from(main).forEach((l,k)=>{if(!(k in pose))tuile(l,119+k*148,1290-(choix===k?20:0),120,choix===k?'actif':'')})
 const r=actif()?calcul(g,pose):{}
 let msg=note||(r.score?r.nom+' · '+r.score+' pts':g.info+'  ·  '+(actif()?'À toi de jouer':noms[p]+' joue…'))
 if(g.fin){
  const max=Math.max(...g.points), gagnants=noms.filter((_,i)=>g.points[i]===max)
  msg=gagnants.length>1?'Égalité !':gagnants[0]==='Toi'?'Tu gagnes !':gagnants[0]+' gagne !'
 }
 if(mode==='direct'&&abandon)msg='Partie interrompue · un joueur est parti'
 else if(mode==='direct'&&coupure()&&!g.fin)msg='Reconnexion des joueurs…'
 texte(msg,550,1218,46,'#ffdf95')
 boutons.forEach((s,i)=>{
  bloc(40+257*i,1430,248,94,14,i===3?'#eec469':'#275843')
  texte(s,164+257*i,1478,43,i===3?'#291b10':'#fff1cc')
 })
 if(cache){
  bloc(24,24,1052,1512,15,'#0e382bfd')
  texte('Au joueur '+(p+1),550,690,90,'#ffd582','Abril Fatface')
  texte('Touche pour voir tes lettres',550,840,56)
 }
 if(drag?.bouge)tuile(main[drag.k],drag.x-65,drag.y-130,130,'actif')
 $('rejouer').hidden=!g.fin||!['solo','local'].includes(mode)
 rafraichir()
}
function position(x,y){
 if(x>=44&&x<1056&&y>=148&&y<1160)return Math.floor((x-44)/92)+11*Math.floor((y-148)/92)
 return -1
}
function appui(x,y){
 drag=null
 if(cache){cache=false;dessiner();return}
 if(!actif())return
 note=''
 const i=position(x,y),k=Math.floor((x-105)/148)
 if(y>=1420&&y<1535){
  const n=Math.floor((x-40)/257)
  if(n===0){pose={};choix=-1}
  if(n===1||n===2){
   if(confirme===n){confirme=-1;envoi(n===1?'echange':null);return}
   confirme=n;note=n===1?'Encore une fois pour tout échanger':'Encore une fois pour passer'
  }else if(n===3){envoi(pose);return}
 }else{
  confirme=-1
  const ancien=Object.keys(pose).find(j=>pose[j]===i)
  if(ancien!==undefined){delete pose[ancien];choix=+ancien;drag={k:choix,x,y}}
  else if(y>=1260&&y<1420&&g.mains[g.tour%g.mains.length][k]&&!(k in pose)){
   choix=k;drag={k,x,y}
  }else if(i>=0&&choix>=0&&!g.grille[i]){pose[choix]=i;choix=-1;clic()}
 }
 dessiner()
}
let confirme=-1,audio
function clic(){
 try{
  audio??=new AudioContext()
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime
  o.frequency.value=780;o.frequency.exponentialRampToValueAtTime(190,t+.06)
  v.gain.value=.14;v.gain.exponentialRampToValueAtTime(.001,t+.09)
  o.connect(v).connect(audio.destination);o.start();o.stop(t+.1)
 }catch{}
}
function coords(e){
 const b=table.getBoundingClientRect()
 return [(e.clientX-b.left)*1100/b.width,(e.clientY-b.top)*1560/b.height]
}
table.onpointerdown=e=>{if(e.isPrimary){table.setPointerCapture(e.pointerId);appui(...coords(e))}}
table.onpointermove=e=>{
 if(!drag||!e.isPrimary)return
 const [x,y]=coords(e)
 if(drag.bouge||Math.hypot(x-drag.x,y-drag.y)>18){drag={k:choix,x,y,bouge:true};dessiner()}
}
table.onpointerup=e=>{
 if(!e.isPrimary)return
 const i=position(...coords(e))
 if(drag?.bouge&&i>=0&&!g.grille[i]&&!Object.values(pose).includes(i)){pose[drag.k]=i;choix=-1;clic()}
 drag=null;dessiner()
}
table.onpointercancel=()=>{drag=null;dessiner()}
