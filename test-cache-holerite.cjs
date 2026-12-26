"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),http=require("node:http"),path=require("node:path");
const {chromium}=require("playwright");
const fixture=require("./test-holerite-fixture.cjs"),files={"index.html":"text/html; charset=utf-8","version.json":"application/json","sw.js":"text/javascript","manifest.webmanifest":"application/manifest+json","icon-192.png":"image/png","icon-512.png":"image/png"};
const tunnel="https://fixture-holerite-cache.trycloudflare.com",key="fake-key-only-for-test-0123456789",dev="a".repeat(32);
async function run(){
 let mode="modern",auth=true,requests=0,offline=false;
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,"http://localhost").pathname,name=pathname==="/app-agenda/"?"index.html":pathname.split("/").pop();
  if(pathname==="/blank"){res.writeHead(200,{"Content-Type":"text/html"});return res.end("<!doctype html><title>fixture</title>")}
  if(!Object.hasOwn(files,name)){res.writeHead(404);return res.end()}
  res.writeHead(200,{"Content-Type":files[name],"Cache-Control":"no-store"});res.end(fs.readFileSync(path.join(__dirname,name)))
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const origin="http://127.0.0.1:"+server.address().port,url=origin+"/app-agenda/";
 const browser=await chromium.launch({headless:true});
 try{
  const ctx=await browser.newContext({viewport:{width:393,height:852},isMobile:true,locale:"pt-BR",timezoneId:"America/Sao_Paulo"});
  const cors={"access-control-allow-origin":"*","access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"*"};
  function reply(r,obj,status=200){return r.fulfill({status,headers:cors,contentType:"application/json",body:JSON.stringify(obj)})}
  await ctx.route("**/*",async r=>{
   const req=r.request(),u=new URL(req.url());
   if(u.origin===origin)return r.continue();
   if(req.method()==="OPTIONS")return r.fulfill({status:204,headers:cors});
   if(u.hostname==="accounts.google.com")return r.fulfill({contentType:"text/javascript",body:"window.google={accounts:{oauth2:{initTokenClient:()=>({requestAccessToken(){}})}}}"});
   if(u.hostname==="www.googleapis.com")return reply(r,{items:[]});
   if(u.origin===tunnel){
    // Intercepted responses can otherwise bypass Chromium network emulation.
    if(offline)return r.abort("internetdisconnected");
    if(u.pathname==="/app/holerite-comparacao"){
     requests++;
     if(mode==="fail")return r.abort("failed");
     return reply(r,fixture(mode,u.searchParams.get("competencia")));
    }
    if(u.pathname==="/app/aparelhos")return auth?reply(r,{itens:[{id:dev,eu:true,bloqueado:false}]}):reply(r,{error:{code:"aparelho_nao_autorizado",message:"Não autorizado"}},403);
    if(u.pathname==="/app/saude")return reply(r,{processos:{bot:true,servidor:true,tunel:true}});
    if(u.pathname==="/app/textos-cache")return reply(r,{versao:1,itens:{}});
    if(u.pathname==="/app/hoje")return reply(r,{mostrar:false});
    if(u.pathname==="/ping")return reply(r,{ok:true});
    return reply(r,{itens:[]});
   }
   return r.abort();
  });
  await ctx.addInitScript(({key,tunnel,dev})=>{
   if(location.pathname!=="/app-agenda/"||localStorage.getItem("cache-fixture-init"))return;
   localStorage.setItem("cache-fixture-init","1");localStorage.setItem("bk",key);localStorage.setItem("bu",tunnel);localStorage.setItem("dv",dev);
   localStorage.setItem("agenda-google-sessao-v1",JSON.stringify({token:"fake-token",until:Date.now()+3480000,scope:"https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/spreadsheets",logout:""}));localStorage.setItem("google-mode","direct");
  },{key,tunnel,dev});
  const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date("2026-12-22T12:00:00Z"));await page.goto(url);
  async function open(){
   if(!await page.locator("#botp.on").count())await page.locator("#nav").getByRole("button",{name:"Bot do celular",exact:true}).click();
   if(!await page.locator("#botp .bt button.on").filter({hasText:"Holerites"}).count())await page.locator("#botp .bt").getByRole("button",{name:"Holerites",exact:true}).click();
   await page.getByRole("button",{name:"Consultar",exact:true}).waitFor();
  }
  const input=page.getByLabel("Competência do holerite");
  const out=page.locator(".hol-output");
  const status=page.locator("#botp [aria-live='polite']").filter({hasText:/Conferência|Histórico|Nenhuma|Sem conexão|Cópia|consulta|autoriz/});
  const save=async k=>{await input.fill(k);await page.getByText("Nenhuma conferência salva para esta competência.").waitFor();await page.getByRole("button",{name:"Consultar",exact:true}).click();await page.getByText("Conferência salva neste aparelho.",{exact:true}).waitFor()};
  await open();
  await save("2026-09");
  assert.match(await out.innerText(),/22\/12\/2026.*09:00/);
  assert.match(await out.innerText(),/Data\/hora da fonte não informada; não é a data do pagamento/);
  assert.match(await out.innerText(),/21.000,00/);
  const snap=await page.evaluate(()=>localStorage.getItem("agenda-holerite-v1:2026-09"));
  assert(snap&&!snap.includes("21.000")&&!snap.includes("Holerite")&&!snap.includes("4140000"));
  const envelope=JSON.parse(snap);assert(envelope.iv&&envelope.ct&&envelope.owner);
  mode="full";await page.clock.setFixedTime(new Date("2026-12-22T13:00:00Z"));await save("2026-10");
  assert.match(await out.innerText(),/4.000,00/);
  assert.match(await out.innerText(),/10:00/);
  await input.fill("2026-09");await page.getByText("Conferência anterior salva. Consulte novamente para atualizar.").waitFor();
  assert.match(await out.innerText(),/09:00/);assert.match(await out.innerText(),/21.000,00/);
  const before=requests;await page.reload();await open();
  await page.getByText("Conferência anterior salva. Consulte novamente para atualizar.").waitFor();
  assert.equal(await input.inputValue(),"2026-09");assert.equal(requests,before);assert.match(await out.innerText(),/09:00/);
  // Reabertura offline não consulta o holerite nem finge autorização atual.
  await page.waitForFunction(async()=>Boolean(navigator.serviceWorker.controller&&await caches.match(new URL("index.html",location.href).href)));
  offline=true;await ctx.setOffline(true);await page.reload();await open();
  await page.getByText(/Cópia anteriormente autorizada/).waitFor();
  assert.match(await out.innerText(),/09:00/);assert.equal(requests,before);
  await ctx.setOffline(false);offline=false;
  // Sem WebCrypto a cópia não é aberta, embora tenha sido guardada antes.
  await page.locator("#botp .bt").getByRole("button",{name:"Status",exact:true}).click();
  await page.evaluate(()=>Object.defineProperty(window.crypto,"subtle",{value:undefined,configurable:true}));
  await page.locator("#botp .bt").getByRole("button",{name:"Holerites",exact:true}).click();
  await page.getByText("Histórico local indisponível neste aparelho.",{exact:true}).waitFor();
  assert.equal(await out.locator(".hol-box").count(),0);
  await page.evaluate(()=>delete window.crypto.subtle);
  await page.locator("#botp .bt").getByRole("button",{name:"Status",exact:true}).click();
  await page.locator("#botp .bt").getByRole("button",{name:"Holerites",exact:true}).click();
  await page.getByText("Conferência anterior salva. Consulte novamente para atualizar.").waitFor();
  mode="fail";await page.clock.setFixedTime(new Date("2026-12-22T14:00:00Z"));
  await page.getByRole("button",{name:"Consultar",exact:true}).click();
  await page.getByText(/Sem conexão com o bot.*anterior permanece salva/).waitFor();
  assert.match(await out.innerText(),/09:00/);assert.equal(await page.evaluate(()=>localStorage.getItem("agenda-holerite-v1:2026-09")),snap);
  // Uma nova consulta parcial não apaga a comparação anteriormente salva.
  mode="absent";await page.getByRole("button",{name:"Consultar",exact:true}).click();
  await page.getByText(/Mantida a versão anterior salva/).waitFor();assert.match(await out.innerText(),/21.000,00/);
  // Revogação quando o bot responde: histórico não aparece e é apagado.
  auth=false;await input.fill("2026-10");await page.getByText(/autorização do aparelho não confirmada/).waitFor();
  assert.equal(await out.locator(".hol-box").count(),0);assert.equal(await page.evaluate(()=>localStorage.getItem("agenda-holerite-v1:2026-09")),null);
  auth=true;mode="modern";await save("2026-11");
  const other=await ctx.newPage();await other.goto(origin+"/blank");
  await other.evaluate(()=>localStorage.setItem("bk","fake-new-key-with-different-identity"));
  await page.getByText("A conexão mudou. Abra o painel novamente.",{exact:true}).waitFor();
  assert.equal(await out.locator(".hol-box").count(),0);
  // Volta à identidade de teste para verificar limpeza de logout no fluxo da UI.
  await other.evaluate(k=>localStorage.setItem("bk",k),key);await other.close();
  await page.reload();await open();await input.fill("2026-12");
  await page.getByText("Nenhuma conferência salva para esta competência.").waitFor();
  mode="modern";await page.getByRole("button",{name:"Consultar",exact:true}).click();await page.getByText("Conferência salva neste aparelho.",{exact:true}).waitFor();
  page.on("dialog",d=>d.accept());await page.locator("#botp .bh").getByRole("button",{name:"Voltar",exact:true}).click();
  await page.locator("#nav").getByRole("button",{name:"Ajustes",exact:true}).click();await page.getByRole("button",{name:"Sair e apagar dados deste aparelho"}).click();
  await page.waitForFunction(()=>!Object.keys(localStorage).some(k=>k.startsWith("agenda-holerite-v1:")));
  assert.deepEqual(errors,[]);
  console.log("OK cache holerite: competências isoladas, data original mantida, recarga sem nova fonte, falha/consulta incompleta preservam, ciphertext, revogação, mudança de identidade e logout.");
 }finally{await browser.close();await new Promise(r=>server.close(r))}
}
run().catch(e=>{console.error(e);process.exitCode=1});
