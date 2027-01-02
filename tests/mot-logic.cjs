const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const files=['regles','partie'].map(f=>fs.readFileSync(__dirname+'/../source/mot/'+f+'.js','utf8'))
// Minimal environment for executing the actual game rules and message handlers.
// The host and guests are isolated VM contexts. No WebRTC or rendering is emulated.
const peers=[]
function setup(seat,n){
 const elems=new Map(),dom=id=>{if(!elems.has(id))elems.set(id,{hidden:false,textContent:'',value:'',replaceChildren(){},append(){},after(){},select(){}});return elems.get(id)}
 class Net{
  constructor(){this.host=seat===0;this.on=true;this.moi=seat;this.code='123456';this.n=n;this.places=new Map(Array.from({length:n},(_,i)=>[i,{s:i,la:true,q:{nom:'J'+i}}]));this.demandes=[];this.voix={};this.status='connecte'}
  autres(){return [...this.places.values()].filter(p=>p.s!==seat)}
  nomDe(s){return s===seat?'Toi':'J'+s}
  tell(m){peers[0].run('net.dit('+JSON.stringify({...m,d:seat})+')')}
  telA(s,m){peers[s].run('net.dit('+JSON.stringify({...m,d:0})+')')}
  garder(){} verrouiller(){} oublier(){} restore(){} presenter(){}
 }
 const cx=vm.createContext({console,Net,structuredClone,Id:{champs(){}},location:{href:'https://test/mot/',hash:'',search:''},document:{body:{},createElement:()=>({append(){}}),fonts:{load:()=>new Promise(()=>{})}},$:dom,dessiner(){},clic(){},setTimeout(){},navigator:{},Math})
 const run=c=>vm.runInContext(c,cx)
 run(files[0])
 run("let g=debut(), mode='', moi=0, cache=false, attente=false, note='', pose={}, choix=-1, confirme=-1, drag=null; function actif(){return !g.fin&&!attente&&!abandon&&g.tour%g.mains.length===moi&&!coupure()}")
 run(files[1])
 run("charger(['MAISON','CAFE','FLEUR','AIDE','AMI','MOT','RUE','CHAT','CHIEN','JEU','AA'])")
 return {run,dom}
}
for(const n of [2,3,4]){
 peers.length=0
 for(let seat=0;seat<n;seat++)peers.push(setup(seat,n))
 const host=peers[0];host.dom('depart').onclick()
 for(let i=1;i<n;i++){
  assert.equal(peers[i].run('moi'),i)
  assert.equal(peers[i].run('g.mains.filter(Boolean).length'),1)
  assert.equal(peers[i].run('g.mains[moi].length'),6)
  assert.equal(peers[i].run('/^\\?+$/.test(g.pioche)'),true)
 }
 // Reject an out of turn move and an invalid move.
 peers[1].run("net.tell({k:'coup',c:null,tour:0})")
 assert.equal(host.run('g.tour'),0)
 host.run("envoi({0:1})")
 assert.equal(host.run('g.tour'),0)
 // Host-authoritative exchange; nobody sees the replacement letters except owner.
 host.run("envoi('echange')")
 assert.equal(host.run('g.tour'),1)
 for(let t=1;t<2*n;t++){
  peers[t%n].run("envoi(null)")
  for(const p of peers)assert.equal(p.run('g.tour'),t+1)
 }
 for(const p of peers)assert.equal(p.run('g.fin'),true)
 const score=host.run('JSON.stringify(g.points)')
 for(const p of peers)assert.equal(p.run('JSON.stringify(g.points)'),score)
 console.log('PASS',n,'joueurs : arbitrage, mains privées, échange, tours, fin, scores')
}
