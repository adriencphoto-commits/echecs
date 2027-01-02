const { chromium, devices } = require('playwright')
const assert = require('node:assert/strict')
const http=require('node:http'), fs=require('node:fs'), path=require('node:path')
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/mot/')){res.setHeader('content-type','text/html');res.end(fs.readFileSync(path.join(__dirname,'../mot/index.html')))}
 else{res.statusCode=404;res.end()}
})
async function run(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']})
 try{
 const context=await browser.newContext({...devices['Pixel 7']})
 await context.route('https://cdn.jsdelivr.net/npm/an-array-of-french-words@2.0.0/index.json',r=>r.fulfill({json:['MAISON','CAFE','FLEUR','AIDE','AMI','MOT','RUE','CHAT','CHIEN','JEU']}))
 await context.route('**/count.js',r=>r.fulfill({body:''}))
 await context.addInitScript(()=>{
  const bus=new BroadcastChannel('test-mot'), handlers={}
  class E { constructor(){this.h={}} on(k,f){(this.h[k]??=[]).push(f)} emit(k,v){for(const f of this.h[k]||[])f(v)} }
  let peer;
  class C extends E {constructor(id,to,metadata){super();Object.assign(this,{id,to,metadata,open:false});handlers[id]=this;this.peerConnection={createDataChannel:()=>({readyState:'open',bufferedAmount:0,send(){}})}}
  send(data){bus.postMessage({type:'data',id:this.id,to:this.to,data})}
  close(){if(!this.open)return;this.open=false;bus.postMessage({type:'close',id:this.id,to:this.to});this.emit('close')}}
  window.Peer=class extends E{constructor(id){super();this.id=id||crypto.randomUUID();this.options={};peer=this;setTimeout(()=>this.emit('open'),1)}
  connect(to,{metadata}){const id=crypto.randomUUID(),c=new C(id,to,metadata);bus.postMessage({type:'connect',id,to,from:this.id,metadata});return c}
  destroy(){this.destroyed=true}}
  bus.onmessage=({data:m})=>{
   if(!peer||m.to!==peer.id)return;
   if(m.type==='connect'){const c=new C(m.id,m.from,m.metadata);peer.emit('connection',c);c.open=true;c.emit('open');bus.postMessage({type:'open',id:m.id,to:m.from})}
   else{const c=handlers[m.id];if(!c)return;if(m.type==='open'){c.open=true;c.emit('open')}else if(m.type==='data')c.emit('data',m.data);else if(m.type==='close'){c.open=false;c.emit('close')}}
  }
 })
 const pages=[];const errors=[]
 for(let i=0;i<4;i++){const p=await context.newPage();pages.push(p);p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+'/mot/');await p.locator('#modes').waitFor();await p.getByRole('button',{name:'En direct'}).click()}
 const host=pages[0];await host.getByRole('button',{name:'Créer une table'}).click();await host.locator('#invite').waitFor();const code=await host.evaluate(()=>net.code)
 for(const p of pages.slice(1)){await p.locator('#code').fill(code);await p.getByRole('button',{name:'Rejoindre'}).click();await host.getByRole('button',{name:'Accepter'}).click();await p.waitForFunction(()=>net.on)}
 await host.locator('#depart').click();await Promise.all(pages.map(p=>p.waitForFunction(()=>mode==='direct'&&g.mains.length===4)))
 for(let i=1;i<4;i++){const state=await pages[i].evaluate(()=>({moi,g}));assert.equal(state.g.mains.filter(Boolean).length,1);assert.equal(state.g.mains[state.moi].length,6);assert.match(state.g.pioche,/^\?+$/)}
 // A forged action from wrong seat must not advance.
 await pages[2].evaluate(()=>net.tell({k:'coup',c:null,tour:g.tour}));await host.waitForTimeout(100);assert.equal(await host.evaluate(()=>g.tour),0)
 for(let i=0;i<8;i++){await pages[i%4].evaluate(()=>envoi(null));await Promise.all(pages.map(p=>p.waitForFunction(t=>g.tour===t,i+1)))}
 assert.equal(await host.evaluate(()=>g.fin),true);assert.deepEqual(errors,[]);console.log('PASS 4 joueurs mobiles : salon, confidentialité des chevalets, rejet hors tour, 8 tours et fin')
 // preserve 2 and 3 player rules; standalone existing modes
 const results=await host.evaluate(()=>[2,3,4].map(n=>{const s=debut(n);for(let i=0;i<2*n;i++)jouer(s,null);return [n,s.mains.length,s.fin,s.tour]}))
 assert.deepEqual(results,[[2,2,true,4],[3,3,true,6],[4,4,true,8]])
 console.log('PASS moteur 2/3/4')
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
