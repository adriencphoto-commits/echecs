// Fin de partie : les vraies lettres du plateau se lèvent et écrivent le dernier mot.
// Perdu, les lettres du chevalet glissent et la dernière du mot se décroche.
let fete=null
const calmeMot=matchMedia('(prefers-reduced-motion: reduce)').matches
const doux=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},cloche=k=>k>0&&k<1?4*k*(1-k):0
function lancerFete(){
 const ecart=g.points[0]-g.points[1]
 if(!ecart||calmeMot||mode==='loin'&&!g.tour)return null
 const gagne=mode==='local'||+(ecart<0)===moi
 const mot=gagne?'BRAVO':({en:'OOPS',es:'VAYA',eo:'HO VE'})[window.LANGUE]||'OUPS'
 const n=taille(g),pas=1012/n,pris=new Set(),w=Math.min(168,900/mot.length-10)
 const lieu=i=>[47+i%n*pas+(pas-6)/2,149+Math.floor(i/n)*pas+(pas-6)/2]
 const heros=Array.from(mot,(l,j)=>{
  if(l===' ')return null
  // la lettre vient du plateau si elle y est, du sac sinon
  const i=g.grille.findIndex((x,c)=>x===l&&!pris.has(c));if(i>=0)pris.add(i)
  const [x,y]=i>=0?lieu(i):[550,84]
  return {l,x0:x,y0:y,w0:i>=0?pas-6:60,sac:i<0,x1:550+(j-(mot.length-1)/2)*(w+10),y1:610,w,j,t0:1.0+j*.24,tour:j%2?1:-1}
 }).filter(Boolean)
 return {gagne,heros,pris,n,pas,lieu,t0:performance.now(),main:[...(mode==='local'?'':g.mains[moi]||'')],clics:0}
}
function suivreFete(){
 if(!g.fin){fete=null;return}
 if(fete||g.feteVue)return
 Object.defineProperty(g,'feteVue',{value:true,configurable:true})
 const f=fete=lancerFete()
 if(!f)return
 const pas=()=>{if(fete!==f)return;if(performance.now()-f.t0<12000)setTimeout(pas,document.hidden?250:16);dessiner()}
 setTimeout(pas,0)
}
function lettre(l,x,y,w,angle=0,haut=0,style=''){
 if(haut>0){ctx.globalAlpha=Math.max(.10,.34-haut*.0016);bloc(x-w/2+haut*.35,y-w/2+haut*.30+6,w,w,12,'#07140e');ctx.globalAlpha=1}
 ctx.save();ctx.translate(x,y-haut);ctx.rotate(angle);const k=1+haut*.0011;ctx.scale(k,k);tuile(l,-w/2,-w/2,w,style);ctx.restore()
}
function dessinerFete(){
 const f=fete,t=(performance.now()-f.t0)/1000,{n,pas,lieu}=f,calme=1-doux((t-9)/2)
 // une vague traverse la grille depuis le centre
 g.grille.forEach((l,i)=>{
  if(!l||f.pris.has(i)&&t>1.0+f.heros.findIndex(h=>!h.sac&&h.x0===lieu(i)[0]&&h.y0===lieu(i)[1])*.24)return
  const [x,y]=lieu(i),d=Math.hypot(x-550,y-654)/480,v=f.gagne?t<5.6?[0,2.9,4.6]:[0]:[0]
  let h=0;for(const a of v)h+=cloche((t-a-d*.55)/.42)
  lettre(l,x,y,pas-6,0,h*(f.gagne?34:12))
 })
 // le chevalet
 if(!immersif)f.main.forEach((l,j)=>{
  const x=70+(j+.5)*960/capacite(g),u=t-.5-j*.16
  if(f.gagne)return lettre(l,x,1339,118,0,30*cloche((t-.3-j*.07)/.4)+22*cloche((t-3-j*.07)/.4))
  if(u<=0)return lettre(l,x,1339,118,Math.sin(t*26+j)*.03*doux(t/.5))
  const k=Math.min(u/.55,1),r=Math.max(0,u-.55)
  lettre(l,x+(j%2?18:-14)*k,1339+54*k*k-10*cloche(r/.22),118,(j%2?.5:-.42)*k*k)
 })
 for(const h of f.heros){
  const k=(t-h.t0)/.62
  if(k<=0)continue
  const e=doux(k);let x=h.x0+(h.x1-h.x0)*e,y=h.y0+(h.y1-h.y0)*e,w=h.w0+(h.w-h.w0)*e,a=h.tour*6.2832*e,haut=170*cloche(k)
  const pose=t-h.t0-.62
  if(pose>0){
   if(!h.pose){h.pose=true;clic()}
   a=0;haut=0;w=h.w*(1+.10*Math.exp(-pose*9)*Math.cos(pose*26))
   if(f.gagne){const c=(t-3.1-h.j*.13)%1.5;if(t>3.1+h.j*.13){haut=74*cloche(c/.55)*calme;a=.10*h.tour*Math.sin(c/.55*3.14)*(c<.55?1:0)*calme}}
   else if(h===f.heros.at(-1)){
    // elle penche, se retient, puis tombe sur le chevalet
    const u=t-h.t0-1.5
    if(u>0){
     const p=Math.min(1,u/1.3),b=Math.max(0,u-1.3),c=h.w/2,ang=.42*p*p+.05*Math.sin(u*17)*p
     if(b<=0){x=h.x1+c-c*Math.cos(ang)+c*Math.sin(ang);y=h.y1+c-c*Math.cos(ang)-c*Math.sin(ang);a=ang}
     else{
      const T=.52,q=Math.min(b,T),y1=1339-h.y1;x=h.x1+26+70*b*(b<T+.3?1:0)+(b>=T+.3?70*(T+.3):0);y=h.y1-20+(y1+20)*(q/T)**2;a=.42+5.0*Math.min(1,b/(T+.3))
      if(b>T){y-=46*cloche((b-T)/.3);if(!h.bas){h.bas=true;clic()}}
      a=b>T+.3?6.283+.12:a+(.983*Math.min(1,b/(T+.3)));w=h.w+(118-h.w)*q/T
     }
    }
   }else if(t>f.heros.at(-1).t0+3.4){const u=t-f.heros.at(-1).t0-3.4-h.j*.12;a=.16*doux(u/.5)*calme+.02*calme;x+=10*doux(u/.5)*calme}
  }
  lettre(h.l,x,y,w,a,haut,f.gagne&&pose>0?'actif':'')
 }
}
