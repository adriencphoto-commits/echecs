let sonore=true,legende='',expiration=0,prochainFond=0
const secondes=()=>performance.now()/1000
const age=()=>effet?performance.now()-effet.t:Infinity
const enVol=(c,i)=>effet?.c===c&&age()<430&&effet.coups.some(h=>h.x===i)
const reduit=matchMedia('(prefers-reduced-motion: reduce)').matches
function ambiance(){
 $('son').onclick=()=>{
  sonore=!sonore
  $('son').textContent=sonore?'Son activé':'Son coupé'
  if(!sonore)window.speechSynthesis?.cancel()
  else clic()
 }
 // Les vagues ne nécessitent pas la cadence du suivi de tête.
 setInterval(()=>{
  if(!mode||cache||document.hidden)return
  if(!effet&&(!reduit||legende))dessiner()
  if(secondes()>=expiration)legende=''
  if(!g.fin&&secondes()>prochainFond&&audio){
   prochainFond=secondes()+4+Math.random()*5
   bruit(Math.random()<.14?'cloche':'vagues')
  }
 },125)
}
function bruit(nom){
 if(!sonore||!audio||cache)return
 const t=audio.currentTime
 function ton(a,b,d,v,retard=0,type='sine'){
  const o=audio.createOscillator(),gain=audio.createGain(),debut=t+retard
  o.type=type;o.frequency.setValueAtTime(a,debut);o.frequency.exponentialRampToValueAtTime(b,debut+d)
  gain.gain.setValueAtTime(0,debut);gain.gain.linearRampToValueAtTime(v,debut+.018)
  gain.gain.exponentialRampToValueAtTime(.0001,debut+d)
  o.connect(gain);gain.connect(audio.destination);o.start(debut);o.stop(debut+d)
 }
 if(nom==='cloche'){ton(740,738,1.7,.032);ton(1512,1508,1,.014);return}
 if(nom==='sonar'){ton(1100,880,.7,.08);ton(1070,890,.6,.03,.35);return}
 if(nom==='canon'){ton(210,35,.44,.28);ton(1100,315,.4,.023,.04);return}
 if(nom==='impact'){ton(134,26,1.1,.3);ton(80,41,.75,.11,.08,'triangle');return}
 if(nom==='moteur'){ton(70,49,2.1,.08,0,'triangle');ton(72,52,2,.07,0,'triangle');return}
 const d=nom==='vagues'?3.4:.8
 const b=audio.createBuffer(1,Math.floor(d*audio.sampleRate),audio.sampleRate),data=b.getChannelData(0)
 let v=0
 for(let j=0;j<data.length;j++){
  const p=j/data.length
  v=v*.937+(Math.random()-.5)*.045
  data[j]=v*(d>1?.23*Math.sin(p*Math.PI)**2:1.6*(1-p)**2)
 }
 const s=audio.createBufferSource();s.buffer=b;s.connect(audio.destination);s.start()
}
function capitaine(r,a){
 if(secondes()<prochaineVoix||r!==3&&g.n%5!==1)return
 const moiTire=moi===a
 const phrases=moiTire?['','Vous essayez de tuer les poissons ?','Touché ! Rechargez les canons !','Un de moins, moussaillon !']:
 ['','Même pas mouillés !','On prend l’eau, capitaine !','Mon café ! Vous avez coulé mon navire !']
 legende=phrases[r];expiration=secondes()+2.8;prochaineVoix=secondes()+17
 if(sonore&&window.speechSynthesis){
  const langue=window.LANGUE||'fr',voixFR=speechSynthesis.getVoices().filter(v=>v.lang.startsWith(langue))
  if(!voixFR.length)return
  const u=new SpeechSynthesisUtterance(legende)
  u.lang={fr:'fr-FR',en:'en-GB',es:'es-ES',eo:'eo'}[langue]||langue;u.voice=voixFR.find(v=>/Thomas|Henri|Paul|Daniel|Jacques/i.test(v.name))||voixFR[0]
  u.pitch=.78;u.rate=1.03;u.volume=.85;speechSynthesis.speak(u)
 }
}
function decorMarin(){
 const t=reduit?0:secondes()
 // Îlot et fanal sur le cadre, hors de la zone tactile.
 ctx.save();ctx.translate(98,92)
 ctx.fillStyle='#82ad90';ctx.beginPath();ctx.ellipse(0,7,48,13,0,0,7);ctx.fill()
 for(let j=-1;j<2;j++)rond(24*j,3,14-j*3,'#596a58')
 rect(-10,-47,20,48,creme,3);rect(-10,-31,20,13,'#b54828',0)
 rect(-14,-54,28,8,'#182c31');rond(0,-59,8,or)
 ctx.globalAlpha=.12+.08*Math.sin(t*2);rond(0,-59,26,or);ctx.restore()
 ctx.strokeStyle='#fff5dd';ctx.lineWidth=4
 for(let j=0;j<3;j++){
  const x=910+47*j+Math.sin(t*.58)*18,y=70+j%2*22+Math.sin(t+j)*8
  const h=7+6*Math.cos(t*3+j)
  ctx.beginPath();ctx.moveTo(x-17,y-h);ctx.quadraticCurveTo(x-6,y-h,x,y);ctx.quadraticCurveTo(x+7,y-h,x+17,y-h);ctx.stroke()
 }
 if(!pose()&&secondes()<expiration&&!g.fin&&(!effet||age()>=430)){
  rect(160,20,725,104,'#10382d')
  ctx.font='italic 500 41px Jost';ctx.fillStyle=creme;ctx.fillText('« '+legende+' »',525,75,704)
 }
}
function naufrages(c){
 const t=reduit?0:secondes()
 for(const s of g.epaves[c]){
  const frais=effet?.c===c&&effet.coups.some(h=>h.r===3&&h.epave[0]===s[0])
  if(frais&&age()<430&&c!==moi)continue
  const p=frais?Math.min(1,Math.max(0,(age()-430)/1460)):1
  ctx.save()

  ctx.translate(s[0]%10+.5+(s[1]-s[0]===1?(s.length-1)/2:0),Math.floor(s[0]/10)+.5+(s[1]-s[0]===10?(s.length-1)/2:0))
  if(s[1]-s[0]===10)ctx.rotate(Math.PI/2)
  ctx.scale(1-p*.09,1-p*.31)
  ctx.globalAlpha=1-p*.55
  for(const cote of [-1,1]){
   ctx.save();ctx.scale(cote,1);ctx.translate(.11*p,.12*p);ctx.rotate(cote*p*.17)
   const l=s.length/2-.07
   ctx.beginPath();ctx.moveTo(0,-.31);ctx.lineTo(l-.37,-.31);ctx.lineTo(l,0);ctx.lineTo(l-.37,.31);ctx.lineTo(0,.31);ctx.lineTo(.11,0);ctx.closePath()
   ctx.fillStyle=p>.7?'#041e2a':'#879b97';ctx.fill()
   rect(.16,-.16,l-.5,.32,p>.7?'#173844':'#354c50',.04)
   ctx.restore()
  }
  ctx.restore()
 }
 for(let j=0;j<14;j++){
  const x=(j*3.71+t*.19)%9.45,y=(j*7.31+.3)%9.8+.1
  ctx.strokeStyle='#cdfaf338';ctx.lineWidth=.024
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+.22,y+.07*Math.sin(t*2+j),x+.48,y);ctx.stroke()
 }
}
function spectacle(c){
 const t=reduit?0:secondes()
 for(const [i,r] of Object.entries(g.tirs[c])){
  if(r!==2||enVol(c,+i)||g.epaves[c].some(s=>s.includes(+i)))continue
  const x=i%10+.5,y=Math.floor(i/10)+.5
  for(let j=0;j<4;j++){
   const p=(j*.25+t*.73)%1
   rond(x+.16+p*.19,y-.14-p*.6,.08+p*.11,'rgba(49,39,34,'+(.65*(1-p))+')')
  }
  rond(x+.15,y-.19,.124+.024*Math.sin(t*9),'#ff7329');rond(x+.15,y-.17,.07,or)
 }
 if(effet?.c!==c)return
 const p=Math.min(1,Math.max(0,(age()-430)/990))
 if(!effet.r){
  ctx.save();ctx.globalAlpha=.24*(1-p)
  for(const i of zone(effet.i,effet.w))rect(i%10,Math.floor(i/10),1,1,'#72ffbf',0)
  ctx.restore();return
 }
 if(!p||p===1)return
 for(const {x:i,r} of effet.coups){
  if(effet.w===4&&r===1&&i!==effet.coups.at(-1).x)continue
  ctx.save();ctx.translate(i%10+.5,Math.floor(i/10)+.5)
  ctx.globalAlpha=1-p;ctx.lineWidth=.045;ctx.strokeStyle='#c2fbff'
  ctx.beginPath();ctx.ellipse(0,0,p*1.35,p*.68,0,0,7);ctx.stroke()
  for(let j=0;j<29;j++){
   const h=p*(1+j%4)*.37
   rond(Math.cos(j*7)*h,Math.sin(j*7)*h*.64-(r===1?6:3)*p*(1-p),.05+(r>1?.31:.09)*p,r===1?'#d2fbff':p>.51?'#3c3a36':j%2?or:'#ff5421')
  }
  ctx.restore()
 }
}
function trajectoires(retard=0){
 if(!effet||!effet.r||age()>=430)return []
 const p=Math.max(0,age()/430-retard),arcs=[],entrant=effet.c===moi
 const depart=g.f[moi].find(s=>s.some(i=>!g.tirs[moi][i]))?.[0]??44
 const u=entrant?34:90
 for(const {x:i} of effet.coups){
  if(effet.w===4&&i!==effet.coups.at(-1).x)continue
  const x=(entrant?66:100)+u*(i%10+.5),y=(entrant?1176:212)+u*(Math.floor(i/10)+.5)
  const dx=effet.w===4?x-u*(i%10+.5):entrant?550:66+34*(depart%10+.5)
  const dy=effet.w===4?y:entrant?205:1176+34*(Math.floor(depart/10)+.5)
  arcs.push({x:dx+(x-dx)*p,y:dy+(y-dy)*p,h:effet.w===4?0:445*p*(1-p)})
 }
 return arcs
}
function obus(){
 if(!effet||age()>=430)return
 for(let j=10;j>=0;j--){
  for(const a of trajectoires(j*.009))rond(a.x,a.y-a.h,11-j*.88,j?'#f0ab54aa':'#fff8bf')
 }
}
