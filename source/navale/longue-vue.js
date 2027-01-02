// Optique indépendante de la caméra XR : aucune translation imposée au joueur.
function longueVue(B,scene,racine,bateaux,mains,cam){
 const tube=new B.TransformNode('Longue-vue',scene),laiton='#e0b766'
 function mat(c){
  const m=new B.StandardMaterial('émail',scene)
  m.disableLighting=true;m.emissiveColor=B.Color3.FromHexString(c)
  return m
 }
 const parties=[]
 function bague(z,d,h,c){
  const b=B.MeshBuilder.CreateCylinder('virole',{diameter:d,height:h,tessellation:32},scene)
  b.rotation.x=Math.PI/2;b.parent=tube;b.position.z=z;b.material=mat(c);parties.push(b)
 }
 bague(.046,.065,.09,'#84552f');bague(.123,.078,.09,'#573822')
 bague(.174,.089,.036,laiton);bague(.194,.093,.01,'#8e6533')
 bague(.083,.081,.013,laiton);bague(.012,.07,.009,laiton);bague(0,.088,.017,'#bb893d')
 const verre=B.MeshBuilder.CreateDisc('oculaire',{radius:.039,tessellation:48},scene)
 verre.parent=tube;verre.position.z=-.009;verre.material=mat('#184654');parties.push(verre)
 const cible=new B.RenderTargetTexture('horizon',512,scene,false)
 const camera=new B.FreeCamera('ligne de flottaison',new B.Vector3(0,.42,-9),scene)
 camera.minZ=.08;camera.maxZ=80;camera.fov=.77;camera.layerMask=0x10000000
 cible.activeCamera=camera;cible.clearColor=new B.Color4(.72,.84,.83,1)
 cible.renderList=[]
 function ajouter(b){
  b.layerMask=camera.layerMask;b.isPickable=false;cible.renderList.push(b)
 }
 const eau=B.MeshBuilder.CreateGround('rade',{width:90,height:95},scene)
 eau.material=mat('#216677');ajouter(eau)
 const reflets=Array.from({length:42},(_,j)=>{
  const b=B.MeshBuilder.CreateBox('écume',{width:.25+j%6*.2,height:.018,depth:.065},scene)
  b.material=mat(j%2?'#378a91':'#70afb3')
  b.position.set(j*7.19%18-9,.01,j*3.67%16-8);ajouter(b);return b
 })
 const modeles=bateaux.map(b=>{
  const copie=b.clone('maquette',null)
  copie.parent=null;copie.getChildMeshes().forEach(ajouter);return copie
 })
 const gerbe=Array.from({length:16},(_,i)=>{
  const b=B.MeshBuilder.CreateSphere('embruns',{diameter:.14,segments:5},scene)
  b.material=mat('#ffffff');ajouter(b);return b
 })
 let prise=null,visible=false
 function activer(on){
  if(on===visible)return
  visible=on
  if(on){
   scene.customRenderTargets.push(cible)
   verre.material.emissiveColor=B.Color3.White();verre.material.emissiveTexture=cible
  }else{
   const i=scene.customRenderTargets.indexOf(cible)
   if(i>=0)scene.customRenderTargets.splice(i,1)
   verre.material.emissiveTexture=null;verre.material.emissiveColor=B.Color3.FromHexString('#184654')
  }
 }
 function reposer(){
  prise=null;activer(false);tube.parent=racine;tube.rotationQuaternion=null
  tube.position.set(.335,.035,-.18);tube.rotation.set(0,0,0)
 }
 reposer()
 function horizon(h){
  const t=secondes(),d=g.dernier
  let cibleX=0
  if(d)cibleX=(d.i%10-4.5)*.62
  const direction=cam.getForwardRay().direction
  const angle=Math.atan2(h.rd.x,h.rd.z)-Math.atan2(direction.x,direction.z)
  camera.setTarget(new B.Vector3(cibleX+Math.sin(angle)*5,.35,0))
  reflets.forEach((b,j)=>b.position.x=(j*7.19+t*.44)%18-9)
  // Seul le dernier navire adverse effectivement coulé peut être observé.
  const ennemi=d&&d.a===moi&&d.r===3?g.epaves[1-moi].at(-1):null
  const temps=age()
  modeles.forEach((b,k)=>{
   const s=ennemi?(tailles.indexOf(ennemi.length)===k?ennemi:null):g.f[moi][k]
   if(!s){b.setEnabled(false);return}
   const perdu=!!ennemi||s.every(i=>g.tirs[moi][i])
   const naufrage=perdu&&effet&&effet.c=== (ennemi?1-moi:moi)&&effet.coups.some(v=>v.r===3&&s.includes(v.x))
   b.setEnabled(!perdu||!!naufrage)
   const p=naufrage?Math.max(0,(temps-430)/1500):0
   const vertical=s[1]-s[0]===10
   b.scaling.setAll(1)
   b.position.set(s[0]%10-4.5+(vertical?0:(s.length-1)/2),.02*Math.sin(t*2+k)-1.9*p,
     4.5-Math.floor(s[0]/10)-(vertical?(s.length-1)/2:0))
   b.rotation.set(.05*Math.cos(t+k)+p*.82,vertical?Math.PI/2:0,.04*Math.sin(t*2+k)+p*.46)
  })
  gerbe.forEach((b,j)=>{
   const p=(temps-430)/1080
   b.setEnabled(!!effet?.r&&p>0&&p<1)
   if(!b.isEnabled())return
   const i=effet.coups.find(h=>h.r===effet.r).x
   b.position.set(i%10-4.5+Math.cos(j*7)*p,4*p*(1-p)*(1+j%4*.37),4.5-Math.floor(i/10)+Math.sin(j*7)*p)
   b.material.emissiveColor=B.Color3.FromHexString(effet.r===1?'#eaffff':p>.5?'#5e5752':j%2?'#f54814':'#ffb826')
   b.scaling.setAll(effet.r===1?1:2+p)
  })
 }
 return function updateScope(stop){
  tube.setEnabled(!stop&&!cache)
  if(stop||cache||prise&&(!prise.ok||!prise.tr)){reposer();return}
  if(!prise){
   const h=mains.find(h=>h.ok&&h.trDown&&scene.pickWithRay(h.ray,m=>parties.includes(m)).hit)
   if(!h)return
   prise=h;tube.parent=null
  }
  const h=prise
  h.trDown=false
  tube.position.copyFrom(h.ro).addInPlace(h.rd.scale(.035))
  tube.setDirection(h.rd)
  activer(B.Vector3.Distance(tube.position,cam.position)<.49)
  if(visible)horizon(h)
 }
}
