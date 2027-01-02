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
 const scene=new B.Scene(engine)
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
 const bateaux=tailles.map((n,k)=>{
  const bateau=new B.TransformNode('navire',scene)
  bateau.parent=racine
  function bloc(x,y,w,h,d,c){
   const b=B.MeshBuilder.CreateBox('pont',{width:w,height:h,depth:d},scene)
   b.parent=bateau;b.position.set(x,y,0)
   b.material=new B.StandardMaterial('acier',scene)
   b.material.disableLighting=true;b.material.emissiveColor=B.Color3.FromHexString(c)
  }
  bloc(0,.1,n-.44,.18,.49,'#556876')
  bloc(0,.04,n-.38,.05,.51,'#9b4931')
  bloc(n*.18,.68,.027,.33,.027,'#b68f51')
  bloc(n*.18+.07,.79,.14,.08,.019,'#cd5346')
  bloc(n*.18,.335,.51,.07,.36,'#22424c')
  for(let i=0;i<n;i++)bloc(i-n/2+.5,.145,.09,.052,.503,'#eac576')
  bloc(0,.21,n-.48,.06,.47,'#becac0')
  bloc(n*.18,.32,.49,.2,.34,'#f9e4ba')
  bloc(n*.18,.49,.14,.18,.19,'#9b4432')
  for(let i=0;i<n-1;i++)if(i<n*.54)bloc(-n/2+.63+i,.3,.22,.11,.26,'#344654')
  return bateau
 })
 const updateScope=longueVue(B,scene,racine,bateaux,mains,cam)
 const projectiles=Array.from({length:5},()=>{
  const boule=B.MeshBuilder.CreateSphere('obus',{diameter:.012,segments:6},scene)
  boule.parent=racine;boule.material=new B.StandardMaterial('cuivre',scene)
  boule.material.disableLighting=true;boule.material.emissiveColor=new B.Color3(1,.66,.23)
  return boule
 })
 function relief(){
  const trajet=trajectoires()
  projectiles.forEach((b,j)=>{
   const a=trajet[j];b.setEnabled(!!a&&!menu.ouvert&&!cache)
   if(a)b.position.set((a.x-550)*.0005,.008+a.h*.0008,(780-a.y)*.0005)
  })
  const u=pose()?90:34,x=pose()?100:66,y=pose()?212:1176
  bateaux.forEach((b,k)=>{
   const s=g.f[moi][k],v=s[1]-s[0]===10
   const r=defile?.rangs.find(r=>r.k===k)
   if(r){
    const t=(performance.now()-defile.t0)/1000,p=placeDefile(r,t)
    b.setEnabled(!menu.ouvert&&p.on&&p.x>-.3&&p.x<10.3&&p.y<10.4);b.scaling.setAll(.045)
    b.position.set((100+90*p.x-550)*.0005,-.026*p.pique-.012*p.pique,(780-212-90*p.y)*.0005)
    b.rotation.set(p.gite,p.cap+Math.PI,.42*p.pique)
    return
   }
   b.setEnabled(!cache&&!menu.ouvert&&!s.every(i=>g.tirs[moi][i]))
   b.scaling.setAll(u*.0005)
   b.rotation.x=reduit?0:.044*Math.sin(secondes()*1.7+k)
   b.rotation.y=v?Math.PI/2:0
   b.position.set((x+u*(s[0]%10+(v?1:s.length)/2)-550)*.0005,drag&&choix===k?.027:0,(780-y-u*(Math.floor(s[0]/10)+(v?s.length:1)/2))*.0005)
  })
 }
 const menu=MenuCasque({scene,mains:()=>mains,tete:()=>cam,pulse:()=>{},tic:clic,quitter:()=>baseXR.exitXRAsync(),sortie:'Quitter l’AR',panneau:[plan,support],
 theme:{fond:'#133a2b',fond2:'#245740',texte:'#f4ecd8',doux:'#b9c9ba',filet:'#967a49',fort:'#f2c75c',surFort:'#133a2b',police:'Jost',affiche:'"Abril Fatface",serif',rond:14},
 pret:()=>true,enJeu:()=>false,pause:()=>{},ou:p=>B.Vector3.TransformCoordinatesToRef(new B.Vector3(0,.085,.42),racine.getWorldMatrix(),p),
 perte:()=>g.fin?'':'Tu quitteras la partie.',
 menu:()=>({titre:'Bataille navale',fort:{t:'Reprendre',f:()=>{}},infos:'Gâchette pour déplacer ou tirer. Joystick vertical pour la hauteur.',
 liste:[{t:sonore?'Couper le son':'Activer le son',f:()=>$('son').click()},{t:'Recentrer le plateau',f:centrer},['solo','local'].includes(mode)&&{t:'Recommencer',sur:{t:'Recommencer ?',x:'La partie en cours sera perdue.',oui:'Recommencer'},f:()=>commencer(mode)}]})})
 let debutAR=true
 function imageAR(){
  if(baseXR.state!==B.WebXRState.IN_XR)return
  if(debutAR){centrer();debutAR=false}
  menu.avant()
  for(const [i,h] of mains.entries()){
   h.point.setEnabled(false)
   const pad=xr.input.controllers[i],gp=pad?.inputSource.gamepad
   h.pad=gp;h.ok=!!gp
   if(!gp)continue
   pad.getWorldPointerRayToRef(h.ray)
   h.ro=h.ray.origin;h.rd=h.ray.direction
   const b=gp.buttons[5]?.pressed
   h.bDown=b&&!h.b;h.b=b
   h.tr=gp.buttons[0]?.pressed;h.trDown=h.tr&&!h.prev;h.prev=h.tr
   const y=gp.axes[3]||0
   if(!menu.ouvert&&Math.abs(y)>.2)racine.position.y=Math.max(.35,Math.min(1.45,racine.position.y-y*.0004*engine.getDeltaTime()))
  }
  menu.image();relief();updateScope(menu.ouvert)
  vibrer=r=>{
   for(const h of mains)if(h.ok)h.pad?.hapticActuators?.[0]?.pulse(r===3?.85:r===2?.52:.16,r===3?185:88)?.catch?.(()=>{})
  }
  for(const h of mains)if(h.ok&&!menu.ouvert){
   const hit=scene.pickWithRay(h.ray,m=>m===plan)
   if(!hit.hit){if(h.saisie&&!h.tr){drag=null;h.saisie=false}continue}
   h.point.position.copyFrom(hit.pickedPoint);h.point.setEnabled(true)
   if(h.trDown||h.saisie){
    const uv=hit.getTextureCoordinates()
    const x=uv.x*1100,y=(1-uv.y)*1560
    if(h.trDown&&!drag){appui(x,y);h.saisie=!!drag}
    if(h.saisie&&drag&&h.tr){
     const b=bateaux[choix]
     b.position.x=(x-550)*.0005;b.position.z=(780-y)*.0005
    }
    if(h.saisie&&!h.tr){h.saisie=false;lacher(x,y)}
   }
  }
 }
 scene.onBeforeRenderObservable.add(imageAR)
 baseXR.sessionManager.onXRSessionEnded.add(()=>{engine.stopRenderLoop();updateScope(true);vibrer=()=>{};drag=null;menu.ranger();enRelief=false;rafraichir=()=>{};debutAR=true})
 $('casque').hidden=false
 $('casque').onclick=async()=>{
  try{
   rafraichir=()=>{texture.getContext().drawImage(table,0,0);texture.update()}
   rafraichir()
   await baseXR.enterXRAsync('immersive-ar','local-floor');enRelief=true
   engine.runRenderLoop(()=>scene.render())
  }catch{note='Entrée en AR impossible';dessiner()}
 }
}
preparerAR().catch(()=>{$('casque').hidden=false;$('casque').textContent='AR indisponible';$('casque').disabled=true})
