const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const base='https://test.invalid/app-agenda/';
const unrelated='https://test.invalid/outro/index.html';
const sw=fs.readFileSync(path.join(__dirname,'sw.js'),'utf8');
const index=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const version=JSON.parse(fs.readFileSync(path.join(__dirname,'version.json'),'utf8'));
const page=(v)=>new Response('<!doctype html><script>var APPV="'+v+'";</script>',{headers:{'Content-Type':'text/html'}});
const asset=(type)=>new Response("conteúdo simulado",{headers:{'Content-Type':type}});
const key=(req)=>typeof req==='string'?req:req.url;
class MemoryCache extends Map {
  async match(req){return this.get(key(req))?.clone()}
  async put(req,res){this.set(key(req),res.clone())}
  async delete(req){return super.delete(key(req))}
  async keys(){return Promise.resolve([...super.keys()].map(url=>({url})))}
}
function worker(network){
  const stores=new Map(), events={}, fetches=[];
  const caches={
    open:async name=>{if(!stores.has(name))stores.set(name,new MemoryCache());return stores.get(name)},
    has:async name=>stores.has(name)
  };
  const self={
    registration:{scope:base},skipWaiting:async()=>{},clients:{claim:async()=>{}},
    addEventListener:(name,cb)=>events[name]=cb
  };
  vm.runInNewContext(sw,{
    URL,Response,caches,self,AbortController,setTimeout,clearTimeout,
    fetch:async (req,opts)=>{fetches.push([key(req),opts.cache]);return network(key(req))}
  });
  async function life(name){let wait;events[name]({waitUntil:p=>wait=p});await wait;}
  function request(url,mode='navigate',method='GET'){
    let response=null,wait=null;
    events.fetch({request:{url,mode,method},respondWith:p=>response=p,waitUntil:p=>wait=p});
    return {response,wait}
  }
  return {stores,caches,fetches,life,request}
}
async function runtime(){
  let offline=true,bad=false;
  const network=(url)=>{
    if(offline)throw new Error('offline');
    const u=new URL(url);
    if(u.pathname.endsWith('version.json'))return Response.json(version);
    if(u.pathname.endsWith('.png'))return asset('image/png');
    if(u.pathname.endsWith('.webmanifest'))return asset('application/manifest+json');
    if(bad)return new Response('página inesperada',{headers:{'Content-Type':'text/html'}});
    return new Response(index,{headers:{"Content-Type":"text/html"}});
  };
  const w=worker(network);
  const old=await w.caches.open('agenda-v2'), other=await w.caches.open('separado');
  await old.put(base+'?v=101',page('2026.12.21-04'));
  await old.put(base+'icon-192.png',asset('image/png'));
  await old.put(unrelated,page('2026.12.20-01'));
  await other.put(unrelated,asset('text/plain'));
  await w.life('install');
  await w.life('activate');
  assert(await old.match(unrelated));
  assert(await other.match(unrelated));
  assert.equal(await old.match(base+'?v=101'),undefined);
  assert.match(await (await w.request(base).response).text(),/APPV="2026.12.21-04"/);
  await assert.rejects(w.request(base+'version.json','cors').response,/offline/);
  assert.equal(w.request(unrelated).response,null);
  assert.equal(w.request('https://externo.invalid/agenda').response,null);
  assert.equal(w.request(base+'index.html','navigate','POST').response,null);
  assert.equal(w.request(base+'?v=201','cors').response,null);

  offline=false;
  for(let i=0;i<12;i++){
    let x=w.request(base+'?q='+i);
    assert.match(await (await x.response).text(),new RegExp('APPV="'+version.version+'"'));
    await x.wait;
  }
  for(const file of ['manifest.webmanifest','icon-192.png','icon-512.png']){
    let x=w.request(base+file+'?q=1','cors');
    assert((await x.response).ok);await x.wait;
  }
  const tracked=[...w.stores].find(([k])=>k.startsWith('agenda:shell:'))[1];
  assert.equal(tracked.size,4);
  assert((await tracked.keys()).every(({url})=>!url.includes('?')&&!url.endsWith('version.json')));
  assert.deepEqual(await (await w.request(base+'version.json','cors').response).json(),version);
  assert(w.fetches.every(([,setting])=>setting==='no-store'));

  bad=true;
  let malformed=w.request(base);
  await malformed.response;await malformed.wait;
  offline=true;
  assert.match(await (await w.request(base+'index.html?q=100').response).text(),new RegExp('APPV="'+version.version+'"'));
  assert((await w.request(base+'icon-512.png','cors').response).ok);
}
async function ui(){
  for(const script of [...index.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/ig)].filter(m=>!/src=/.test(m[1])))
    new vm.Script(script[2]);
  const marker=index.match(/APPV="(\d{4}\.\d{2}\.\d{2}-\d+)"/);
  assert.equal(marker[1],version.version);
  const i=index.indexOf('var APPV='),j=index.indexOf('window.addEventListener("online",CHKV);',i);
  const code=index.slice(i,j);
  let now=1000000,calls=[],shown=[],reloads=0,next='2026.12.21-04';
  const ctx=vm.createContext({
    URL,Date:{now:()=>now},location:{href:base+'index.html?utm=x#y',reload:()=>reloads++},
    setTimeout(){},navigator:{onLine:true},
    document:{hidden:false,getElementById:()=>shown.at(-1),addEventListener(){},createElement:()=>({style:{}}),body:{appendChild:x=>shown.push(x)}},
    fetch:async (url,opts)=>{calls.push([url.href,opts.cache]);return Response.json({version:next})}
  });
  vm.runInContext(code,ctx);
  await Promise.all([ctx.CHKV(),ctx.CHKV()]);
  await ctx.CHKV();
  assert.deepEqual(calls,[[base+'version.json','no-store']]);
  assert.equal(shown.length,0);
  next='inválida';now+=300001;await ctx.CHKV();assert.equal(shown.length,0);
  next='2099.01.01-01';now+=300001;await ctx.CHKV();assert.equal(shown.length,1);
  shown[0].onclick();assert.equal(reloads,1);
}
runtime().then(ui).then(()=>console.log('OK: cache offline validado, limite de 4, migração isolada, version.json só rede, verificação espaçada e versão maior.'))
.catch(e=>{console.error(e);process.exitCode=1});
