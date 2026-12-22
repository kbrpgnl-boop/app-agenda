"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm");
const http=require("node:http"), {once}=require("node:events");
const {render}=require("./build.cjs");
const file=(n)=>fs.readFileSync(require("node:path").join(__dirname,n));
function textBetween(s,a,b){const i=s.indexOf(a), j=s.indexOf(b,i+1);assert(i>=0&&j>i);return s.slice(i,j)}
async function main(){
  const files={"index.html":[file("index.html"),"text/html"],"version.json":[file("version.json"),"application/json"],"sw.js":[file("sw.js"),"text/javascript"]};
  const srv=http.createServer((req,res)=>{
    const pathname=new URL(req.url,"http://localhost").pathname;
    const k=pathname==="/app-agenda/"?"index.html":pathname.replace(/^\/app-agenda\//,"");
    const f=Object.hasOwn(files,k)&&files[k];
    if(!f){res.writeHead(404).end();return}
    res.writeHead(200,{"Content-Type":f[1]}).end(f[0]);
  });
  srv.listen(0,"127.0.0.1");await once(srv,"listening");
  let source;
  try{
    const url="http://127.0.0.1:"+srv.address().port+"/app-agenda/";
    const page=await fetch(url);assert.equal(page.status,200);assert.match(page.headers.get("content-type"),/text\/html/);
    const body=Buffer.from(await page.arrayBuffer());assert.deepEqual(body,render());
    source=body.toString("utf8");
    assert.equal(source.match(/APPV="([^"]+)"/)[1],(await (await fetch(new URL("version.json",url))).json()).version);
    assert.equal((await fetch(new URL("src/interface.html",url))).status,404);
    new vm.Script(await (await fetch(new URL("sw.js",url))).text());
    let n=0;
    for(const m of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/g)){
      if(/type="application\/json"/.test(m[1]))JSON.parse(m[2]);
      else if(!/\bsrc=/.test(m[1])){new vm.Script(m[2]);n++;}
    }
    assert.equal(n,3);
  }finally{srv.close();srv.closeAllConnections?.()}
  const store=new Map([["google-mode","direct"],["bk","fixture"],["bu","https://test-fixture.trycloudflare.com"]]);
  const ls={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
  let direct=0,remote=0;
  const context=vm.createContext({Date,localStorage:ls,navigator:{onLine:true},window:{},AbortController,setTimeout,clearTimeout,
    gfd:async()=>{direct++;return {source:"direct"}}, fetch:async()=>{remote++;throw Error("network disabled")},
    d:n=>String(n).padStart(2,"0"), GPE:[], GNorm:s=>s,
    Gf:(D,r,c)=>String(D.f[r]?.[c]??""), GS:{d:{}}});
  vm.runInContext(textBetween(source,"var pxMemo=","// O Google direto nunca usa o túnel"),context);
  assert.equal(await context.proxyReady(),null);
  assert.equal((await context.gf("https://www.googleapis.com/calendar/v3/calendars/primary/events")).source,"direct");
  assert.equal((await context.gf("https://sheets.googleapis.com/v4/spreadsheets/fixture")).source,"direct");
  assert.equal(direct,2);assert.equal(remote,0);
  vm.runInContext(textBetween(source,"var GANualNames=","function GVS("),context);
  vm.runInContext(textBetween(source,"function GRPeriodKey(","function GStripR("),context);
  vm.runInContext(textBetween(source,"function GKey2(","var GSQSeq="),context);
  const f=[]; f[318]=["","","","","","SALARIO_ANUAL_V1"];
  Array.from(context.GANualNames).concat(["Janeiro","Fevereiro"]).forEach((m,i)=>{
    f[319+i*21]=["Mês - "+m+" "+(i<12?"2026":"2027"),"","","","",i<12?"Projeção":"Prévia pela agenda"];
    f[320+i*21]=["Total"];
    f[323+i*21]=["Total Plantões"];
  });
  const annual=context.GAnnual({f});
  assert.equal(annual.length,14);
  assert.equal(annual[13].k,"2027-02");assert.equal(annual[13].preview,true);
  context.GS.d["Salário"]={f,r:f,sid:"planilha-A"};
  context.GCs("Salário");
  assert.equal(context.GCl("Salário","planilha-A",true).f[318][5],"SALARIO_ANUAL_V1");
  assert.equal(context.GCl("Salário","planilha-B",true),null);
  assert.equal(context.GCl("Resumo Gastos","planilha-A",true),null);
  delete f[319];assert.equal(context.GAnnual({f}).length,0);
  const p=context.GRPeriodKey("15/12 - 14/01",2027);
  assert.equal(p,"2026-12-15/2027-01-14");
  const sourceMeta={year:2027,present:new Set([p]),unrecognized:false};
  assert.equal(context.GRPeriodRow("15/12 - 14/01",0,sourceMeta).value,0);
  assert.equal(context.GRPeriodRow("15/01 - 14/02",0,sourceMeta).note,"Sem aba criada");
  assert.equal(context.GRPeriodRow("15/01 - 14/02",0,sourceMeta).value,null);
  console.log("OK: rota estática, sintaxe JS, Google direto sem túnel, salário 12+2 e cache/Resumo Gastos isolados.");
}
main().catch(e=>{console.error(e);process.exitCode=1});
