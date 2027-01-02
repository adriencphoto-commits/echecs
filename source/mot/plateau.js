const $=id=>document.getElementById(id),table=$('table'),ctx=table.getContext('2d')
let g=debut(),mode='',moi=0,pose={},choix=-1,cache=false,note='',attente=false,drag=null,rafraichir=()=>{},feteFaite=false,sceneAR=null
function actif(){
 return !cache&&!g.fin&&!attente&&(mode==='local'||g.tour%2===moi)&&
 (mode!=='direct'||net.on&&!net.cut)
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
let fondN,ancienFond
function fond(){
 fondN=taille(g);ancienFond=!g.n
 bloc(0,0,1100,1560,30,degrade(0,1560,'#a25c32','#5b2917','#894727','#522519'))
 for(let i=0;i<3300;i++){
  const y=Math.random()*1560
  ctx.strokeStyle=i%2?'#ffcd870f':'#16090419';ctx.lineWidth=Math.random()*3
  ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(320,y+Math.random()*26,600,y-24,1100,y+3);ctx.stroke()
 }
 bloc(14,14,1072,1532,20,'#d7a860');bloc(18,18,1064,1524,18,'#411f12')
 bloc(24,24,1052,1512,15,'#103a2d')
 bloc(38,142,1024,1024,9,'#b98b51');bloc(42,146,1016,1016,6,'#382318')
 const n=taille(g),pas=1012/n
 for(let i=0;i<n*n;i++){
  const x=44+i%n*pas,y=148+Math.floor(i/n)*pas,[l,m]=bonus(i,g)
  bloc(x+1,y+1,pas-2,pas-2,5,m===3?'#963955':m===2?'#a45636':l===3?'#245686':l===2?'#347577':(i+Math.floor(i/n))%2?'#326049':'#29543f')
  if(l*m>1||i===(n*n>>1))texte(i===(n*n>>1)?'★':(m>1?'M':'L')+'×'+l*m,x+pas/2,y+pas/2,pas*.38,'#ffdea2')
 }
 bloc(70,1280,960,126,12,degrade(1280,126,'#bc7a42','#60341c','#30180e'))
 bloc(58,1398,984,18,8,'#c38b4c')
 bois.getContext('2d').drawImage(table,0,0)
}
function tuile(l,x,y,w,style=''){
 bloc(x,y+5,w,w,9,'#392313')
 bloc(x,y,w,w,9,degrade(y,w,...(style==='refus'?['#ffb6a2','#f46759']:style==='actif'?['#ffec92','#eda93f']:style==='dernier'?['#d7f0cc','#99c5a5']:['#fff2ca','#dbaf75'])))
 texte(l==="*"?"★":l.toUpperCase(),x+w*.44,y+w*.51,w*.68,'#382318','Abril Fatface')
 texte(valeur(l,g),x+w*.82,y+w*.78,w*.235,'#6c371d')
}
let ordre=[],echange=null,joker=null,panneau='',page=0,immersif=false,aTirer=0,conservees=[0,0]
const mainVue=()=>g.mains[mode==='local'?g.tour%2:moi]
const pasMain=()=>960/capacite(g)
const xMain=j=>70+(j+.5)*pasMain()
const indiceCase=v=>Array.isArray(v)?v[0]:v
const visible=k=>k<mainVue().length-aTirer&&!(k in pose)
function initialiserTour(){
 ordre=Array.from(mainVue(),(_,i)=>i)
 pose={};choix=confirme=-1;drag=echange=joker=null;panneau='';page=0
 aTirer=immersif&&!g.fin?Math.max(0,mainVue().length-conservees[mode==="local"?g.tour%2:moi]):0
}
function bouton(t,x,y,w,h,or=false){
 bloc(x,y,w,h,12,or?'#eec469':'#275843')
 texte(t,x+w/2,y+h/2,Math.min(40,w*1.65/t.length),or?'#291b10':'#fff1cc')
}
function details(){
 const r=calcul(g,pose)
 if(panneau==='points')return r.liste?[...r.liste.map(m=>m.mot+'   '+m.score+' pts'),...(r.prime?['Prime   +'+r.prime]:[]),'Total   '+r.score+' pts']:[r.erreur]
 return journal(g).reverse()
}
function afficherPanneau(){
 bloc(35,148,1030,1012,18,'#0c2e27')
 if(joker){
  texte('Quelle lettre pour le joker ?',550,255,56,'#ffda80')
  Array.from(alphabet).forEach((l,i)=>bouton(l,60+i%6*164,360+Math.floor(i/6)*126,150,112))
 }else{
  const lignes=details()
  texte(panneau==='points'?'Détail du coup':'Historique · '+(page+1)+' / '+Math.max(1,Math.ceil(lignes.length/9)),550,225,52,'#ffda80')
  if(!lignes.length)texte('Aucun coup joué',550,600,48)
  lignes.slice(page*9,page*9+9).forEach((s,i)=>texte(s,550,320+i*78,41))
  if(page)bouton('←',70,1025,225,100)
  if((page+1)*9<lignes.length)bouton('→',805,1025,225,100)
 }
 bouton(joker?'Annuler':'Fermer',350,1025,400,100,true)
}
function dessiner(){
 ctx.drawImage(bois,0,0)
 const p=g.tour%2,main=mainVue(),n=taille(g),pas=1012/n
 const noms=mode==='local'?['Joueur 1','Joueur 2']:moi?['Ami','Toi']:['Toi',mode==='solo'?'Mado':'Ami']
 for(let i=0;i<2;i++){
  const x=i?757:330,c=p===i?'#ffda80':'#dfdac4'
  texte(noms[i],x,58,33,c);texte(g.points[i],x,104,48,c)
 }
 bouton('Mélanger',38,42,170,82);bouton('Historique',875,42,188,82)
 texte('Sac · '+g.pioche.length,550,84,37,'#b9c9ba')
 const r=calcul(g,pose)
 function caseTuile(i,l,s){tuile(l,47+i%n*pas,149+Math.floor(i/n)*pas,pas-6,r.refus?.has(i)?'refus':s)}
 g.grille.forEach((l,i)=>{if(l)caseTuile(i,l,g.dernier.includes(i)?'dernier':'')})
 for(const [k,v] of Object.entries(pose))caseTuile(indiceCase(v),Array.isArray(v)?v[1].toLowerCase():main[k],'actif')
 if(!cache&&!immersif)ordre.forEach((k,j)=>{if(visible(k)&&!(drag?.bouge&&drag.k===k))tuile(main[k],xMain(j)-59,1280-(choix===k||echange?.has(k)?18:0),118,choix===k||echange?.has(k)?'actif':'')})
 let msg=note||(Object.keys(pose).length?r.erreur||r.nom+' · '+r.score+' pts   › Détail':g.info+'  ·  '+(actif()?'À toi de jouer':noms[p]+' joue…'))
 if(echange)msg=note||'Sélectionne les lettres à échanger · '+echange.size
 if(aTirer&&!cache&&actif())msg='Pioche dans le sac · '+aTirer+' à tirer'
 if(g.fin)msg=g.points[0]===g.points[1]?'Égalité !':(noms[+(g.points[1]>g.points[0])]==='Toi'?'Tu gagnes !':noms[+(g.points[1]>g.points[0])]+' gagne !')
 texte(msg,550,1218,44,'#ffdf95')
 const boutons=echange?['Annuler','Tout','','Échanger']:['Rappeler','Échanger','Passer','Valider']
 boutons.forEach((s,i)=>{if(s)bouton(s,40+257*i,1430,248,94,i===3)})
 if(panneau||joker)afficherPanneau()
 if(cache){
  bloc(24,24,1052,1512,15,'#0e382b')
  texte('Au joueur '+(p+1),550,690,90,'#ffd582','Abril Fatface')
  texte('Touche pour voir tes lettres',550,840,56)
 }
 if(drag?.bouge&&!immersif)tuile(main[drag.k],drag.x-65,drag.y-130,130,'actif')
 $('rejouer').hidden=!g.fin||!['solo','local'].includes(mode)
 if(!!g.fin!==feteFaite){feteFaite=!!g.fin;if(!g.fin)Fete.stop();else if(g.points[0]!==g.points[1])Fete.lancer({jeu:'mot',gagne:mode==='local'||+(g.points[1]>g.points[0])===moi,xr:immersif,scene:sceneAR,devant:.8,taille:.3,dossier:'../sons/'})}
 rafraichir()
}
function position(x,y){
 const n=taille(g)
 if(x>=44&&x<1056&&y>=148&&y<1160)return Math.floor((x-44)*n/1012)+n*Math.floor((y-148)*n/1012)
 return -1
}
function poser(k,i){
 if(i<0||g.grille[i]||Object.values(pose).some(v=>indiceCase(v)===i))return
 if(mainVue()[k]==='*')joker={k,i}
 else pose[k]=i
 choix=-1;clic()
}
function appui(x,y){
 drag=null
 if(cache){cache=false;dessiner();return}
 if(panneau||joker){
  if(y>=1025&&y<=1125){
   if(x>=350&&x<=750){panneau='';joker=null}
   else if(!joker)page=Math.max(0,Math.min(Math.ceil(details().length/9)-1,page+(x<350?-1:1)))
  }else if(joker&&y>=360&&y<990&&x>=60&&x<1044){
   const l=alphabet[Math.floor((x-60)/164)+6*Math.floor((y-360)/126)]
   if(l){pose[joker.k]=[joker.i,l];joker=null}
  }
  dessiner();return
 }
 if(y<140&&x>=875){page=0;panneau='journal';dessiner();return}
 if(!actif()||aTirer)return
 note=''
 const i=position(x,y),k=ordre[Math.floor((x-70)/pasMain())]
 if(y>=1420&&y<1535){
  const n=Math.floor((x-40)/257)
  if(echange){
   if(n===0)echange=null
   if(n===1)echange=new Set(ordre)
   if(n===3){envoi([...echange]);return}
  }else if(n===2){
   if(confirme===2){confirme=-1;envoi(null);return}
   confirme=2;note='Encore une fois pour passer'
  }else{
   confirme=-1
   if(n===0||n===1){pose={};choix=-1;if(n===1)echange=new Set()}
   if(n===3){envoi(pose);return}
  }
 }else{
  confirme=-1
  const ancien=Object.keys(pose).find(j=>indiceCase(pose[j])===i)
  if(y<140&&x<210)ordre=[...melange(ordre.join(''))].map(Number)
  else if(y>=1260&&y<1420&&k!==undefined&&visible(k)){
   if(echange){if(echange.has(k))echange.delete(k);else echange.add(k)}
   else{choix=k;drag={k,x,y}}
  }else if(!echange){
   if(ancien!==undefined){delete pose[ancien];choix=+ancien;drag={k:choix,x,y}}
   else if(i>=0&&choix>=0)poser(choix,i)
   else if(y>=1160&&y<1260&&Object.keys(pose).length){page=0;panneau='points'}
  }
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
function deposer(x,y){
 if(drag?.bouge){
  const j=Math.floor((x-70)/pasMain()),a=ordre.indexOf(drag.k)
  if(y>=1260&&y<1420&&j>=0&&j<ordre.length&&a>=0){
   ;[ordre[a],ordre[j]]=[ordre[j],ordre[a]];choix=-1
  }else poser(drag.k,position(x,y))
 }
 drag=null;dessiner()
}
table.onpointerup=e=>{if(e.isPrimary)deposer(...coords(e))}
table.onpointercancel=()=>{drag=null;dessiner()}
