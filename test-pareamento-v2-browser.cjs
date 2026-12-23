"use strict";
// Chromium mobile UI, fictitious HTTPS pages, all network intercepted. No API real.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
const site="https://app-ficticio.example",base="https://novo-ficticio.trycloudflare.com",renew="https://renovado-ficticio.trycloudflare.com";
const {publicKey,privateKey}=crypto.generateKeyPairSync("ec",{namedCurve:"prime256v1"});
const der=publicKey.export({format:"der",type:"spki"}),spki=der.toString("base64url"),pin=crypto.createHash("sha256").update(der).digest("base64url");
const now=()=>Math.floor(Date.now()/1000),sign=a=>crypto.sign("sha256",Buffer.from(JSON.stringify(a)),{key:privateKey,dsaEncoding:"ieee-p1363"}).toString("base64url");
function anuncio(base,seq){const issued=now(),expires=issued+1200;return {site,base,seq,issued,expires,pin,sig:sign(["escalacel-tunel-v2",site,base,seq,issued,expires,pin])}}
const link=a=>"#v:2&u:"+new URL(a.base).host+"&a:"+Buffer.from(JSON.stringify(a)).toString("base64url");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8"),version=fs.readFileSync(path.join(__dirname,"version.json"),"utf8");
const sha=x=>crypto.createHash("sha256").update(x).digest("hex");
let browser;
async function abrir(a,init={}){
 const c=await browser.newContext({viewport:{width:360,height:720},isMobile:true,hasTouch:true,serviceWorkers:"block",locale:"pt-BR"});
 const s={calls:[],pedido:null,approved:false,revoked:false,errors:[]};
 await c.addInitScript(x=>{if(!localStorage.getItem("__test_seed")){localStorage.setItem("__test_seed","1");for(const k in x)localStorage.setItem(k,x[k])}},init);
 await c.route("**/*",async route=>{
  const q=route.request(),u=new URL(q.url());
  if(u.origin===site)return route.fulfill(u.pathname.endsWith("version.json")?{contentType:"application/json",body:version}:u.pathname==="/app-agenda/"?{contentType:"text/html",body:html}:{status:404,body:""});
  if(u.origin==="https://accounts.google.com")return route.fulfill({contentType:"text/javascript",body:"window.google={accounts:{oauth2:{initTokenClient:()=>({requestAccessToken(){}})}}}"});
  const h={"access-control-allow-origin":site,"access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"content-type,x-dev,x-key,x-nome,authorization"};
  if(q.method()==="OPTIONS")return route.fulfill({status:204,headers:h});
  const cabe=q.headers(),p=u.pathname,k=cabe["x-key"],dev=cabe["x-dev"],body=q.method()==="POST"?q.postDataJSON():null;
  s.calls.push({base:u.origin,p,k,dev,body});
  let obj={},status=200;
  if([base,renew].includes(u.origin)){
   if(p==="/app/chave-publica-v2")obj={v:2,capability:"pareamento-v2",spki,pin};
   else if(p==="/app/parear-v2"){s.pedido={...body,nonce:"ab".repeat(16),expiry:now()+300};obj={nonce:s.pedido.nonce,expiry:s.pedido.expiry}}
   else if(p==="/app/pareamento-v2"){const a=s.pedido,t=s.approved?"aprovado":"pendente";obj={nonce:a.nonce,expiry:a.expiry,status:t,sig:sign(["esc-pair-v2",site,u.origin,a.dev,a.h,a.nonce,a.expiry,t])}}
   else if(p==="/app/recuperar-v2"){const a=s.pedido,expiry=now()+300;if(s.approved&&a&&body.dev===a.dev&&body.h===a.h&&!s.revoked)obj={nonce:body.nonce,expiry,status:"aprovado",sig:sign(["esc-pair-v2",site,u.origin,a.dev,a.h,body.nonce,expiry,"aprovado"])};else status=403}
   else if(p==="/app/revogacao-v2"){const dev=u.searchParams.get("dev"),nonce=u.searchParams.get("nonce"),expiry=now()+300;if(s.revoked&&s.pedido&&dev===s.pedido.dev)obj={dev,nonce,expiry,status:"revogado",sig:sign(["esc-revoke-v2",site,u.origin,dev,nonce,expiry,"revogado"])};else status=403}
   else if(p==="/app/aparelhos"){if(s.approved&&s.pedido&&dev===s.pedido.dev&&sha(k||"")===s.pedido.h)obj={itens:[{id:dev,eu:true,bloqueado:false,nome:"Aparelho fictício",tipo:"Android",via:"internet",visto:now()},{id:"d".repeat(32),eu:false,bloqueado:true,nome:"Removido fictício",tipo:"Android",via:"internet",visto:now()}]};else if(init["agenda-bot-v2"]){const old=JSON.parse(init["agenda-bot-v2"]);if(dev===old.dev&&k===old.key)obj={itens:[{id:dev,eu:true,bloqueado:false,nome:"Aparelho fictício",tipo:"Android",via:"internet",visto:now()},{id:"d".repeat(32),eu:false,bloqueado:true,nome:"Removido fictício",tipo:"Android",via:"internet",visto:now()}]};else status=403}else status=403}
   else if(p==="/ping")obj={ok:true};
   else obj={items:[]}
  }else{obj={items:[]}}
  return route.fulfill({status,headers:h,contentType:"application/json",body:JSON.stringify(obj)})
 });
 const page=await c.newPage();page.setDefaultTimeout(10000);page.on("pageerror",e=>s.errors.push(e.message));
 await page.goto(site+"/app-agenda/"+(a?link(a):""));
 const dialog=page.locator("#link-config"),btn=name=>dialog.getByRole("button",{name,exact:true});
 return {c,page,s,dialog,btn,async stored(){return page.evaluate(()=>JSON.parse(localStorage.getItem("agenda-bot-v2")||"null"))},async fim(){assert.deepEqual(s.errors,[]);assert.equal(new URL(page.url()).hash,"");await c.close()}};
}
async function pinFisico(t,value=pin){await t.btn("Conferir identidade").click();await t.dialog.locator("#pin-fisico-v2").fill(value);await t.btn("Verificar identidade").click()}
(async()=>{
 browser=await chromium.launch({headless:true});
 try{
 let t=await abrir(anuncio(base,1));await t.dialog.waitFor();
 assert.equal(t.s.calls.filter(x=>x.base===base).length,0);
 await pinFisico(t,"A".repeat(43));await t.dialog.getByText(/não corresponde/).waitFor();assert.equal(await t.stored(),null);assert.equal(t.s.calls.filter(x=>x.base===base).length,1);await t.fim();
 t=await abrir(anuncio(base,1));await pinFisico(t);await t.btn("Continuar").click();await t.dialog.getByText("Código do aparelho",{exact:true}).waitFor();
 assert(!t.s.calls.some(x=>x.base===base&&x.k));assert.deepEqual(Object.keys(t.s.pedido).sort(),["dev","expiry","h","nome","nonce"]);const novoJournal=await t.stored();assert(novoJournal.pendingNew&&novoJournal.key===""&&novoJournal.pendente.key.length===64);
 await t.btn("Conferir aprovação").click();await t.dialog.getByText(/ainda não foi confirmada/).waitFor();assert.equal((await t.stored()).key,"");assert.equal((await t.stored()).pendente.key,novoJournal.pendente.key);assert(!t.s.calls.some(x=>x.base===base&&x.k));
 t.s.approved=true;
 await t.page.evaluate(()=>{const old=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="agenda-bot-v2"&&JSON.parse(v).modo==="paired"&&!JSON.parse(v).pendente)throw Error("quota fictícia");return old.call(this,k,v)}});
 await t.btn("Conferir aprovação").click();await t.dialog.getByText(/não consegui concluir a gravação/i).waitFor();assert.equal((await t.stored()).key,"");assert.equal((await t.stored()).pendente.key,novoJournal.pendente.key);
 await t.page.reload();await t.page.locator('#nav [data-p="bot"]').click();await t.page.locator('#botp .bt [data-t="a"]').click();await t.page.getByRole("button",{name:"Retomar pareamento deste aparelho"}).click();await t.dialog.getByText("Código do aparelho",{exact:true}).waitFor();
 await Promise.all([t.page.waitForNavigation(),t.btn("Conferir aprovação").click()]);const state=await t.stored();assert(state&&state.key.length===64&&state.pin===pin&&state.seq===1);assert(t.s.calls.some(x=>x.p==="/app/aparelhos"&&x.k===state.key));await t.fim();
 t=await abrir(anuncio(renew,2),{"agenda-bot-v2":JSON.stringify(state)});await t.dialog.getByText("Novo endereço assinado",{exact:true}).waitFor();assert.equal(t.s.calls.filter(x=>x.base===renew).length,0);
 await Promise.all([t.page.waitForNavigation(),t.btn("Confirmar mudança").click()]);const next=await t.stored();assert.equal(next.base,renew);assert.equal(next.key,state.key);assert.equal(next.seq,2);await t.fim();
 t=await abrir(anuncio(base,1),{"agenda-bot-v2":JSON.stringify(next)});await t.dialog.getByText(/repetido/).waitFor();assert.equal(t.s.calls.filter(x=>x.base===base).length,0);await t.fim();
 // Actual Bot > Aparelhos entry; journal survives local quota failure after grant.
 const legacy={v:2,key:"chave-legada-ficticia-00000001",base,dev:"aparelho-antigo_5",pin,spki,seq:1,nome:"Legado fictício",modo:"legacy",pendente:null};
 t=await abrir(null,{"agenda-bot-v2":JSON.stringify(legacy)});
 async function aparelhos(){await t.page.locator('#nav [data-p="bot"]').click();await t.page.locator('#botp .bt [data-t="a"]').click()}
 await aparelhos();await t.page.getByRole("button",{name:"Reativar presencialmente"}).waitFor();assert.equal(await t.page.getByRole("button",{name:"Liberar",exact:true}).count(),0);const antesReativar=t.s.calls.length;await t.page.getByRole("button",{name:"Reativar presencialmente"}).click();assert(t.s.calls.slice(antesReativar).every(x=>x.p!=="/app/aparelhos"||!x.body));await t.page.getByRole("button",{name:"Trocar para chave individual"}).click();await t.btn("Iniciar").click();
 await t.dialog.getByText("Código do aparelho",{exact:true}).waitFor();const journal=(await t.stored()).pendente;assert(journal&&journal.key.length===64);assert.equal((await t.stored()).key,legacy.key);assert.equal(t.s.pedido.dev,legacy.dev);
 t.s.approved=true;
 await t.page.evaluate(()=>{const old=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="agenda-bot-v2"&&JSON.parse(v).modo==="paired"&&!JSON.parse(v).pendente)throw Error("quota fictícia");return old.call(this,k,v)}});
 await t.btn("Conferir aprovação").click();await t.dialog.getByText(/não consegui concluir a gravação/i).waitFor();assert.equal((await t.stored()).pendente.key,journal.key);
 await t.page.reload();await aparelhos();await t.page.getByRole("button",{name:"Retomar troca de chave individual"}).click();await t.dialog.getByText("Código do aparelho",{exact:true}).waitFor();
 await Promise.all([t.page.waitForNavigation(),t.btn("Conferir aprovação").click()]);assert.equal((await t.stored()).key,journal.key);assert.equal((await t.stored()).modo,"paired");assert.equal((await t.stored()).pendente,null);await t.fim();
 console.log("OK: Chromium mobile pareamento v2, pin físico, grant, novo servidor, replay, troca individual via Aparelhos e recuperação de falha local.");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
