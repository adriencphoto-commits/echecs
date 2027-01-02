async function preparerAR(){
 const ua=navigator.userAgent
 if(!navigator.xr||(/Android|iPhone/i.test(ua)&&/Mobile/i.test(ua)&&!/Quest|Oculus|Pico/i.test(ua)))return
 if(!await navigator.xr.isSessionSupported('immersive-ar'))return
 const script=document.createElement('script')
 script.src='https://cdn.jsdelivr.net/npm/babylonjs@9.38.1/babylon.js'
 script.integrity='sha384-XfXiVN6DZt3wb36Y5cmq7/BNklkkZPfLx6z/nsqk3MHwiB/bPdnEs6Yagwa9aaEq'
 script.crossOrigin='anonymous'
 await new Promise((ok,no)=>{script.onload=ok;script.onerror=no;document.head.append(script)})
 const B=BABYLON,engine=new B.Engine($('xr'),true,{alpha:true,xrCompatible:true,audioEngine:false})
 const scene=new B.Scene(engine);sceneAR=scene
 scene.clearColor=new B.Color4(0,0,0,0)
 new B.FreeCamera('repos',B.Vector3.Zero(),scene)
 const racine=new B.TransformNode('guéridon',scene)
 const support=B.MeshBuilder.CreateBox('noyer',{width:.56,height:.026,depth:.79},scene)
 support.parent=racine;support.position.y=-.014
 const plan=B.MeshBuilder.CreatePlane('plateau',{width:.55,height:.78},scene)
 plan.parent=racine;plan.rotation.x=Math.PI/2
 const texture=new B.DynamicTexture('lettres',{width:1100,height:1560},scene,true)
 const mat=plan.material=new B.StandardMaterial('jeu',scene)
 mat.disableLighting=true;mat.emissiveTexture=texture;mat.backFaceCulling=false
 const brun=support.material=new B.StandardMaterial('bois',scene)
 brun.disableLighting=true;brun.emissiveColor=B.Color3.FromHexString('#773e25')
 // Les lettres sont indépendantes du plan peint. Chaque face ne change
 // que si la lettre ou sa sélection change.
 const accessoires=new B.TransformNode('accessoires',scene)
 accessoires.parent=racine
 function couleur(nom,hex){
  const m=new B.StandardMaterial(nom,scene)
  m.disableLighting=true;m.emissiveColor=B.Color3.FromHexString(hex);return m
 }
 const miel=couleur('hêtre','#c58a51'),toile=couleur('lin','#b8844c')
 function latte(z,y,haut,prof,mat){
  const l=B.MeshBuilder.CreateBox('chevalet',{width:.49,height:haut,depth:prof},scene)
  l.parent=accessoires;l.material=mat;l.position.set(0,y,z)
 }
 latte(-.279,.006,.012,.069,brun);latte(-.312,.015,.022,.006,miel)
 const sacAR=B.MeshBuilder.CreateCylinder('sac',{height:.114,diameterTop:.107,diameterBottom:.148,tessellation:18},scene)
 sacAR.parent=accessoires;sacAR.position.set(.366,.032,-.18);sacAR.material=toile
 const bord=B.MeshBuilder.CreateTorus('cordon',{diameter:.115,thickness:.015},scene)
 bord.parent=sacAR;bord.position.y=.056;bord.material=miel
 const trou=B.MeshBuilder.CreateCylinder('ouverture',{height:.002,diameter:.102},scene)
 trou.parent=sacAR;trou.position.y=.058;trou.material=couleur('ombre','#291c14')
 const pieces=Array.from({length:7},(_,k)=>{
  const cube=B.MeshBuilder.CreateBox('lettre',{width:.059,height:.013,depth:.059},scene)
  cube.parent=accessoires;cube.material=miel;cube.metadata={k}
  const face=B.MeshBuilder.CreatePlane('face',{size:.059},scene)
  face.parent=cube;face.rotation.x=Math.PI/2;face.position.y=.0066
  const t=new B.DynamicTexture('glyphe',128,scene,false)
  face.material=couleur('ivoire','#000000');face.material.emissiveTexture=t
  return {cube,t}
 })
 let prise=null
 function ranger(){
  const main=mainVue()
  sacAR.setEnabled(!cache&&aTirer>0&&actif())
  pieces.forEach((p,k)=>{
   const {cube,t}=p
   if(prise?.k===k)return
   const vu=!cache&&k<main.length&&visible(k)
   cube.setEnabled(vu)
   if(!vu)return
   const actifK=choix===k||echange?.has(k)
   cube.position.set((xMain(ordre.indexOf(k))-550)/2000,actifK ? .041 : .022,-.279)
   cube.rotation.x=-.14
   const l=main[k],id=l+valeur(l,g)+!!actifK
   if(p.id===id)return
   p.id=id
   const c=t.getContext()
   c.fillStyle=actifK?'#f7bf52':'#f6dfac';c.fillRect(0,0,128,128)
   c.fillStyle='#422414';c.font='86px "Abril Fatface"';c.textAlign='center'
   c.fillText(l==='*'?'★':l,57,91);c.font='bold 30px Jost';c.fillText(valeur(l,g),108,114)
   t.update()
  })
 }
 function lacher(){prise=null;drag=null;ranger()}
 function manipuler(h){
  if(prise&&prise.h!==h)return
  const hit=scene.pickWithRay(h.ray,m=>m===plan||!prise&&(m===sacAR||m===trou||m===bord||m.metadata?.k!==undefined))
  if(hit.hit){h.point.position.copyFrom(hit.pickedPoint);h.point.setEnabled(true)}
  const uv=hit.pickedMesh===plan?hit.getTextureCoordinates():null
  const x=uv?uv.x*1100:-1,y=uv?(1-uv.y)*1560:-1
  if(prise){
   const {k,sac,depart}=prise,cube=pieces[k].cube
   const pos=hit.hit?hit.pickedPoint:h.ro.add(h.rd.scale(.36))
   const local=B.Vector3.TransformCoordinates(pos,racine.getWorldMatrix().clone().invert())
   cube.position.copyFrom(local);cube.position.y=Math.max(.045,local.y+.04)
   cube.rotation.x=0
   if(!h.tr){
    if(sac){
     if(!uv)aTirer=0
     else if(y>=1250&&y<1430)aTirer--
     clic();lacher();dessiner()
    }else{
     if(drag)drag.bouge=!!uv&&Math.hypot(x-depart[0],y-depart[1])>52
     prise=null;deposer(x,y)
    }
   }
   return
  }
  if(!h.trDown||!hit.hit)return
  const m=hit.pickedMesh
  if(m===sacAR||m===trou||m===bord){
   if(!aTirer||!actif()||panneau||joker)return
   const k=mainVue().length-aTirer
   aTirer--;ranger();aTirer++
   prise={h,k,sac:true};return
  }
  const k=m.metadata?.k
  const depart=k===undefined?[x,y]:[xMain(ordre.indexOf(k)),1340]
  appui(...depart)
  if(drag)prise={h,k:drag.k,depart}
 }
 const xr=await scene.createDefaultXRExperienceAsync({disableDefaultUI:true,disableTeleportation:true,disablePointerSelection:true,disableNearInteraction:true,disableHandTracking:true,inputOptions:{doNotLoadControllerMeshes:true}})
 const baseXR=xr.baseExperience,cam=baseXR.camera
 const mains=[0,1].map(()=>{
  const point=B.MeshBuilder.CreateSphere('viseur',{diameter:.012},scene)
  point.material=new B.StandardMaterial('or',scene);point.material.emissiveColor=new B.Color3(1,.7,.1)
  return {point,ok:false,ray:new B.Ray(B.Vector3.Zero(),B.Vector3.Forward())}
 })
 function centrer(){
  const f=cam.getForwardRay().direction
  racine.rotation.y=Math.atan2(f.x,f.z)
  racine.position.set(cam.position.x+.55*Math.sin(racine.rotation.y),.76,cam.position.z+.55*Math.cos(racine.rotation.y))
 }
 const menu=MenuCasque({scene,mains:()=>mains,tete:()=>cam,pulse:()=>{},tic:clic,quitter:()=>baseXR.exitXRAsync(),sortie:'Quitter l’AR',panneau:[plan,support,accessoires],
 theme:{fond:'#133a2b',fond2:'#245740',texte:'#f4ecd8',doux:'#b9c9ba',filet:'#967a49',fort:'#f2c75c',surFort:'#133a2b',police:'Jost',affiche:'"Abril Fatface",serif',rond:14},
 pret:()=>true,enJeu:()=>false,pause:()=>{},ou:p=>B.Vector3.TransformCoordinatesToRef(new B.Vector3(0,.085,.42),racine.getWorldMatrix(),p),
 perte:()=>g.fin?'':'Tu quitteras la partie.',
 menu:()=>({titre:'Le Mot juste',fort:{t:'Reprendre',f:()=>{}},infos:'Gâchette pour tirer du sac et déposer les lettres. Joystick vertical pour la hauteur.',
 liste:[{t:'Recentrer le plateau',f:centrer},['solo','local'].includes(mode)&&{t:'Recommencer',sur:{t:'Recommencer ?',x:'La partie en cours sera perdue.',oui:'Recommencer'},f:()=>commencer(mode)}]})})
 let debutAR=true
 function imageAR(){
  if(baseXR.state!==B.WebXRState.IN_XR)return
  if(debutAR){centrer();debutAR=false}
  menu.avant()
  for(const [i,h] of mains.entries()){
   h.point.setEnabled(false)
   const pad=xr.input.controllers[i],gp=pad?.inputSource.gamepad
   h.ok=!!gp
   if(!gp)continue
   pad.getWorldPointerRayToRef(h.ray)
   h.ro=h.ray.origin;h.rd=h.ray.direction
   const b=gp.buttons[5]?.pressed
   h.bDown=b&&!h.b;h.b=b
   h.tr=gp.buttons[0]?.pressed;h.trDown=h.tr&&!h.prev;h.prev=h.tr
   const y=gp.axes[3]||0
   if(!menu.ouvert&&Math.abs(y)>.2)racine.position.y=Math.max(.35,Math.min(1.45,racine.position.y-y*.0004*engine.getDeltaTime()))
  }
  menu.image()
  if(prise&&(menu.ouvert||!prise.h.ok||!actif()))lacher()
  if(!menu.ouvert)for(const h of mains)if(h.ok)manipuler(h)
 }
 scene.onBeforeRenderObservable.add(imageAR)
 baseXR.sessionManager.onXRSessionEnded.add(()=>{engine.stopRenderLoop();menu.ranger();rafraichir=()=>{};debutAR=true;immersif=false;aTirer=0;lacher();dessiner()})
 $('casque').hidden=false
 $('casque').onclick=async()=>{
  try{
   rafraichir=()=>{ranger();texture.getContext().drawImage(table,0,0);texture.update()}
   rafraichir()
   await baseXR.enterXRAsync('immersive-ar','local-floor')
   immersif=true;aTirer=actif()&&!Object.keys(pose).length&&!echange?mainVue().length:0;dessiner()
   engine.runRenderLoop(()=>scene.render())
  }catch{note='Entrée en AR impossible';dessiner()}
 }
}
preparerAR().catch(()=>{$('casque').hidden=false;$('casque').textContent='AR indisponible';$('casque').disabled=true})
