"use strict";
const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict"),http=require("node:http");
const bot=fs.readFileSync(__dirname+"/src/bot-interface.js","utf8");
const sync=fs.readFileSync(__dirname+"/src/sincronizacao-google.js","utf8");
const part=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j)};
const listen=s=>new Promise(r=>s.listen(0,"127.0.0.1",()=>r("http://127.0.0.1:"+s.address().port)));
const closed=s=>new Promise(r=>s.close(r));
const sent=[],received=[];let dest,mode=302,kind="redirect";
const target=http.createServer((q,r)=>{received.push({method:q.method,headers:q.headers});r.end("interceptado")});
const first=http.createServer((q,r)=>{sent.push({url:q.url,method:q.method,headers:q.headers});
 if(kind==="success"){r.writeHead(200,{"Content-Type":"application/json"});r.end(JSON.stringify({ok:true,items:[]}));return}
 r.writeHead(mode,{Location:dest+"/blocked"});r.end()
});
(async()=>{
 dest=await listen(target);const origin=await listen(first),scope={base:origin,key:"ficticio-key",dev:"ficticio-dev"};
 const headers=c=>({"X-Key":c.key,"X-Dev":c.dev});
 const ctx=vm.createContext({AbortController,setTimeout,clearTimeout,Date,fetch,
  API:origin,botCred:()=>scope,botVale:()=>true,CP:{},BI:{},bcg:()=>null,bcx(){},bst(){},window:{__bot_cred:{cabecalhos:headers}},
  proxyScope:()=>scope,googleMode:()=>"auto",navigator:{onLine:true},validProxy:()=>true,pxHeaders:headers,rememberProxy(){},pxMemo:null,pxFlight:null,
  sameProxy:(a,b)=>a===b,ov(){},need:async()=>{},tk:"token-ficticio"});
 vm.runInContext(part(bot,"async function api(p,o)","var JOB_ID="),ctx);
 vm.runInContext(part(sync,"async function proxyReady()","var CB="),ctx);
 for(const status of [302,307,308]){
  mode=status;kind="redirect";
  sent.length=0;
  await assert.rejects(ctx.api("/diagnostico",{method:"GET"}));
  await assert.rejects(ctx.api("/aplicar",{method:"POST",body:"{}"}));
  assert.equal(sent.length,2);
  assert(sent.every(x=>x.headers["x-key"]===scope.key&&x.headers["x-dev"]===scope.dev));
  assert.equal(received.length,0,"API bot seguiu redirect autenticado");
  sent.length=0;
  assert.equal(await ctx.proxyReady(),null);
  assert.equal(sent.length,1);assert.equal(sent[0].headers["x-key"],scope.key);
  assert.equal(received.length,0,"ping seguiu redirect autenticado");
  sent.length=0;
  const ready=ctx.proxyReady;ctx.proxyReady=async()=>scope;
  const direct=ctx.gfd;ctx.gfd=async()=>({fallback:true});
  const get=await ctx.gf("https://www.googleapis.com/calendar/events");
  assert.equal(get.fallback,true);
  await assert.rejects(ctx.gf("https://www.googleapis.com/calendar/events",{method:"POST",body:"{}"}),/confirmar/);
  assert.equal(sent.length,2);assert(sent.every(x=>x.headers["x-key"]===scope.key));
  assert.equal(received.length,0,"proxy calendário seguiu redirect autenticado");
  ctx.proxyReady=ready;ctx.gfd=direct;
  sent.length=0;await assert.rejects(ctx.gfd(origin+"/google",{method:"GET"}));
  assert.equal(sent[0].headers.authorization,"Bearer token-ficticio");
  assert.equal(received.length,0,"Google direto seguiu redirect");
  sent.length=0;
  const diag=part(bot,' try{var c=botCred(),r=await fetch(API+"/ping"','\n try{await fetch(API+"/ping",{mode:"no-cors"');
  ctx.add=()=>{};
  await vm.runInContext("(async()=>{"+diag+"})()",ctx);
  assert.equal(sent.length,1);assert.equal(sent[0].headers["x-key"],scope.key);
  assert.equal(received.length,0,"diagnóstico seguiu redirect autenticado");
 }
 kind="success";assert.equal((await ctx.api("/diagnostico")).ok,true);assert.equal(received.length,0);
 console.log("OK: 302, 307 e 308 em API, ping, proxy GET/POST, Google direto e diagnóstico bloqueados; destino recebeu zero solicitações/credenciais; acesso normal passa.");
})().finally(()=>Promise.all([closed(first),closed(target)])).catch(err=>{console.error(err);process.exitCode=1});
