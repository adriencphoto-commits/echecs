// Fin de partie dans la mer du grand bassin, avec les vrais navires.
// Gagné : ce qui reste de la flotte défile en cercle et tire des salves.
// Perdu : le dernier navire pique du nez, et le canot s'en va à la rame.
let defile=null,enRelief=false
const pente=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
function suivreDefile(){
 if(!g.fin){defile=null;return}
 if(defile||g.defileVu||age()<1440||reduit)return
 Object.defineProperty(g,'defileVu',{value:true,configurable:true})
 const gagne=mode==='local'||moi===g.tour,c=mode==='local'?g.tour:moi
 const reste=[0,1,2,3,4].filter(k=>g.f[c][k]&&!g.f[c][k].every(i=>g.tirs[c][i]))
 const L=gagne?reste:[effet?.coups?.at(-1)?.epave?.length?tailles.indexOf(effet.coups.at(-1).epave.length):0]
 if(!L.length)return
 // les navires se suivent sur un cercle, chacun à sa longueur
 let s=0;const rangs=L.map(k=>{const a=s+tailles[k]/2;s+=tailles[k]+.75;return {k,s:a}})
 const d=defile={gagne,rangs,t0:performance.now(),salve:-1,R:Math.max(2.9,Math.min(3.7,s/6.2832)),tours:0}
 bruit('moteur')
 const pas=()=>{if(defile!==d)return;if(performance.now()-d.t0<14000)setTimeout(pas,document.hidden?250:25);dessiner()}
 setTimeout(pas,0)
}
// place d'un navire, en cases : centre, cap (proue), gîte et enfoncement
function placeDefile(r,t){
 if(!defile.gagne){
  const e=pente(0,1.5,t),c=pente(1.7,5.2,t)
  return {x:5.2+.25*Math.sin(t*.9),y:11.8-7*e,cap:Math.PI-.18+.06*Math.sin(t*1.7),pique:c,gite:.05*Math.sin(t*2.2),on:t<5.6}
 }
 const fin=11.5,u=2.5*(t<fin?t:fin+1-Math.exp(fin-t))+2.5
 const s=u-r.s,R=defile.R
 // entrée tout droit par le bas, puis le cercle
 if(s<7)return {x:5+R,y:12-s,cap:-Math.PI/2,pique:0,gite:.04*Math.sin(t*2+r.k),on:s>-4}
 const a=-(s-7)/R
 return {x:5+R*Math.cos(a),y:5+R*Math.sin(a),cap:a-Math.PI/2,pique:0,gite:.04*Math.sin(t*2+r.k),on:true}
}
function sillage(p,l,t){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.cap)
 for(const c of [-1,1]){
  ctx.strokeStyle='#d9fbf566';ctx.lineWidth=.06;ctx.beginPath();ctx.moveTo(l/2-.1,c*.12)
  ctx.quadraticCurveTo(0,c*.48,-l/2-.5,c*(.62+.05*Math.sin(t*5)));ctx.stroke()
 }
 for(let j=0;j<5;j++){const q=(j*.2+t*.8)%1;rond(-l/2-q*1.1,(j%2-.5)*.3*q,.06+.10*q,'rgba(217,251,245,'+(.5*(1-q))+')')}
 ctx.restore()
}
function dessinerDefile(relief){
 const d=defile,t=(performance.now()-d.t0)/1000
 ctx.save();ctx.translate(100,212);ctx.scale(90,90);ctx.beginPath();ctx.rect(0,0,10,10);ctx.clip()
 for(const r of d.rangs){
  const p=placeDefile(r,t),l=tailles[r.k];if(!p.on)continue
  if(!p.pique)sillage(p,l,t)
  if(relief)continue
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.cap+Math.PI)
  if(p.pique){ // l'avant s'enfonce le premier, l'eau monte le long de la coque
   const bord=-l/2-.3+p.pique*(l+.8)
   ctx.rotate(.10*p.pique);ctx.save();ctx.globalAlpha=.30*(1-p.pique);ctx.translate(-l/2,-.5);navire(Array.from({length:l},(_,i)=>i),r.k);ctx.restore()
   ctx.beginPath();ctx.rect(bord,-1,l+2,2);ctx.clip()
  }
  ctx.scale(1-.12*p.pique,1);ctx.translate(-l/2,-.5);navire(Array.from({length:l},(_,i)=>i),r.k);ctx.restore()
 }
 if(d.gagne){ // salves : une lueur à la tourelle, une gerbe au centre
  const n=Math.floor((t-4.2)/.85),f=(t-4.2)/.85-n
  if(n>=0&&n<8){
   const r=d.rangs[n%d.rangs.length],p=placeDefile(r,t)
   if(n!==d.salve){d.salve=n;bruit('canon');clic(1);vibrer(2)}
   const bx=p.x+Math.cos(p.cap)*(tailles[r.k]*.25),by=p.y+Math.sin(p.cap)*(tailles[r.k]*.25),cx=5+1.1*Math.cos(n*2.4),cy=5+1.1*Math.sin(n*2.4)
   if(f<.28){const q=f/.28,a=Math.atan2(cy-by,cx-bx);for(let j=0;j<6;j++)rond(bx+Math.cos(a)*(.3+q*.5*j/3),by+Math.sin(a)*(.3+q*.5*j/3),.16*(1-j*.1)*(1-q*.5),j<3?'#ffdf8a':'rgba(200,196,184,.7)');rond(bx+(cx-bx)*q,by+(cy-by)*q-1.6*q*(1-q),.10,'#fff8bf')}
   else{const q=(f-.28)/.72;ctx.globalAlpha=1-q;ctx.strokeStyle='#c2fbff';ctx.lineWidth=.05;ctx.beginPath();ctx.ellipse(cx,cy,q*1.3,q*.7,0,0,7);ctx.stroke();for(let j=0;j<24;j++){const h=q*(1+j%4)*.32;rond(cx+Math.cos(j*7)*h,cy+Math.sin(j*7)*h*.6-5*q*(1-q)*(.5+j%3*.3),.05+.08*q,'#d2fbff')}ctx.globalAlpha=1}
  }
 }else{
  const p=placeDefile(d.rangs[0],t),l=tailles[d.rangs[0].k],c=pente(1.7,5.2,t)
  if(t>1.7&&!d.choc){d.choc=true;bruit('impact');vibrer(3)}
  if(c>0&&t<7.5)for(let j=0;j<16;j++){const q=(j*.0625+t*.9)%1,x=p.x-l/2+c*l*(.2+.8*(j*.37%1));ctx.strokeStyle='rgba(205,250,243,'+(.8*(1-q)*(1-pente(6,7.5,t)))+')';ctx.lineWidth=.03;ctx.beginPath();ctx.arc(x+Math.sin(j*5+t*3)*.12,p.y+.2-q*.9+(j%3)*.15,.05+.09*q,0,7);ctx.stroke()}
  canot(d,t,p)
 }
 ctx.restore()
}
// le canot : quatre coups de rame, un arrêt, et il repart
function canot(d,t,p){
 const u=t-3.2;if(u<0)return
 const coup=.9,n=Math.floor(u/coup),f=u/coup-n,s=(n+pente(.15,.8,f))*.46,x=5.3+Math.min(s,6.5)*Math.cos(.5)*.55+.3*Math.sin(s),y=5.6+Math.min(s,6.5)*.42,cap=.62+.28*Math.cos(s)
 if(n!==d.rame&&t<12){d.rame=n;if(n%2===0)bruit('eau')}
 ctx.save();ctx.translate(x,y);ctx.rotate(cap+.05*Math.sin(t*3));const e=pente(0,.5,u);ctx.scale(e,e)
 for(const c of [-1,1]){ctx.save();ctx.translate(-.05,c*.17);ctx.rotate(c*(1.5+.55*Math.cos(f*6.28)));rect(0,-.022,.62,.044,'#d9ab6c',.02);rect(.5,-.06,.2,.12,'#f0cf92',.05);ctx.restore();if(f>.1&&f<.5){ctx.strokeStyle='#d9fbf588';ctx.lineWidth=.03;ctx.beginPath();ctx.arc(-.2,c*.66,.12+.3*f,0,7);ctx.stroke()}}
 ctx.beginPath();ctx.moveTo(.56,0);ctx.quadraticCurveTo(.25,-.27,-.42,-.2);ctx.lineTo(-.42,.2);ctx.quadraticCurveTo(.25,.27,.56,0);ctx.closePath();ctx.fillStyle='#a8622f';ctx.fill();ctx.strokeStyle='#f0cf92';ctx.lineWidth=.045;ctx.stroke()
 rect(-.25,-.14,.09,.28,'#6e3d1c',.02);rect(.1,-.14,.09,.28,'#6e3d1c',.02)
 rond(-.2,0,.13,'#1f3c55');rond(-.2,0,.095,'#f4f1e4');rond(-.17,0,.045,'#e0b766')
 rect(.3,-.012,.03,.024,'#6e3d1c',0);ctx.save();ctx.translate(.31,0);ctx.rotate(-cap-.3+.15*Math.sin(t*5));rect(0,-.3,.34,.22,'#fbf7ea',.02);rect(-.012,-.3,.025,.32,'#6e3d1c',0);ctx.restore()
 ctx.restore()
}
