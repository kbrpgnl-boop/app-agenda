"use strict";
// Links de configuração: nenhum host, chave ou planilha é aceito sem confirmação.
// Hosts, chaves e planilhas são fictícios; toda rede externa é interceptada.
const assert=require("node:assert/strict"),fs=require("node:fs"),http=require("node:http"),path=require("node:path");
const {chromium}=require("playwright");
const BOT="bot-ficticio.trycloudflare.com",NOVO="tunel-novo-ficticio.trycloudflare.com",LOCAL="127.0.0.1:8765";
const K1="chave-ficticia-atual-000001",K2="chave-ficticia-nova-000002",DV="a".repeat(32),G1="planilha-ficticia-atual-0001",G2="planilha-ficticia-link-00002";
const CFG={bk:K1,bu:"https://"+BOT,dv:DV,dn:"Aparelho Teste",gid:G1};
const HOJE=new Date(Date.now()-3*36e5).toISOString().slice(0,10);   // dia em São Paulo
const EVENTOS=[{id:"e1",iCalUID:"e1@ficticio",status:"confirmed",updated:"2026-01-01T00:00:00Z",summary:"Evento Copia",start:{date:HOJE},end:{date:new Date(Date.parse(HOJE)+864e5).toISOString().slice(0,10)}}];
const casos=[],caso=(nome,fn)=>casos.push([nome,fn]);
let server,origin,browser;

async function abrir(hash="",ls=CFG,o={}){
 const ctx=await browser.newContext({viewport:{width:360,height:720},isMobile:true,hasTouch:true,timezoneId:"America/Sao_Paulo",locale:"pt-BR",serviceWorkers:"block"});
 const s={calls:[],erros:[],online:o.online!==false};
 await ctx.route("**/*",async route=>{
  const q=route.request(),u=new URL(q.url()),h={"access-control-allow-origin":"*","access-control-allow-methods":"*","access-control-allow-headers":"x-key, x-dev, x-nome, content-type, authorization"};
  if(u.origin===origin)return route.continue();
  if(q.method()==="OPTIONS")return s.online?route.fulfill({status:204,headers:h}):route.abort();
  const w=q.headers();s.calls.push({host:u.host,m:q.method(),path:decodeURIComponent(u.pathname),key:w["x-key"],dev:w["x-dev"],nome:w["x-nome"]});
  if(!s.online)return route.abort("internetdisconnected");
  if(u.host==="accounts.google.com")return route.fulfill({contentType:"text/javascript",body:o.enableDirectAuth?"window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>o.callback({access_token:'token-ficticio',scope:o.scope,expires_in:3600})})}}}":"window.google={accounts:{oauth2:{initTokenClient:()=>({requestAccessToken(){}})}}}"});
  if(s.hook){const x=await s.hook(u,q);if(x)return route.fulfill({status:x.status||200,contentType:"application/json",headers:{...h,...(x.headers||{})},body:JSON.stringify(x.body)}).catch(()=>{})}
  return route.fulfill({contentType:"application/json",headers:h,body:JSON.stringify(q.method()==="POST"&&u.pathname.includes("/calendar/")?{id:q.postDataJSON()?.id||"fixture"}:u.pathname==="/ping"?{ok:true}:{items:u.pathname.includes("/primary/")?EVENTOS:[]})});
 });
 await ctx.addInitScript(x=>{if(location.protocol==="http:"&&!localStorage.getItem("__ini")){localStorage.setItem("__ini","1");for(const k in x)localStorage.setItem(k,x[k])}},ls);
 if(o.init)await ctx.addInitScript(o.init);
 const page=await ctx.newPage();page.setDefaultTimeout(8000);page.on("pageerror",e=>s.erros.push(e.message));page.on("dialog",d=>d.accept());
 await page.goto(origin+"/app-agenda/"+hash);
 const t={ctx,page,s,dlg:page.locator("#link-config"),
  ls:()=>page.evaluate(()=>Object.fromEntries(["bk","bu","dv","dn","gid","sid"].map(k=>[k,localStorage.getItem(k)]).filter(x=>x[1]!==null))),
  para:h=>s.calls.filter(c=>c.host===h),
  botao:n=>page.locator("#link-config button",{hasText:n}),
  async confirmar(n=/^Confirmar/){await Promise.all([page.waitForNavigation(),this.botao(n).click()]);await page.waitForLoadState("load")},
  async usou(h,desde=0){for(let i=0;i<80;i++){if(s.calls.slice(desde).some(c=>c.host===h&&c.path.startsWith("/calendar/")))return;await page.waitForTimeout(100)}throw Error("sem sincronização por "+h)},
  async fim(){assert.deepEqual(s.erros,[]);assert.equal(new URL(page.url()).hash,"","o link ficou na barra de endereço");await ctx.close()}};
 return t}
const igual=async(t,x)=>assert.deepEqual(await t.ls(),x);
const link=(k,u)=>"#k:"+k+"&u:"+u;   // formato de tunel.py

caso("servidor sem chave é recusado e não recebe nada; o bot atual continua em uso",async()=>{
 const t=await abrir("#u:"+NOVO);await t.dlg.waitFor();
 assert.match(await t.dlg.innerText(),/recusado/i);assert.equal(await t.dlg.locator("button").count(),1);
 await t.usou(BOT);await t.botao("Entendi").click();await t.page.reload();await t.page.waitForTimeout(800);
 assert.equal(t.para(NOVO).length,0);await igual(t,CFG);await t.fim()});

for(const [como,sair] of [["Cancelar",t=>t.botao("Cancelar").click()],["Esc",t=>t.page.keyboard.press("Escape")],["Enter no foco inicial",t=>t.page.keyboard.press("Enter")],["recarregar",t=>t.page.reload()]])
 caso("troca de servidor cancelada por "+como+" não altera nem envia nada",async()=>{
  const t=await abrir(link(K2,NOVO));await t.dlg.waitFor();await t.usou(BOT);await igual(t,CFG);
  await sair(t);await t.dlg.waitFor({state:"detached"});await t.page.waitForTimeout(500);
  assert.equal(t.para(NOVO).length,0);assert(t.s.calls.every(c=>c.key!==K2));await igual(t,CFG);
  await t.page.reload();await t.page.waitForTimeout(500);assert.equal(await t.dlg.count(),0);assert.equal(t.para(NOVO).length,0);await t.fim()});

caso("troca legítima do túnel (mesma chave) só vale após confirmar e mantém o aparelho aprovado",async()=>{
 const t=await abrir(link(K1,NOVO));await t.dlg.waitFor();const x=await t.dlg.innerText();
 assert(x.includes(BOT)&&x.includes(NOVO));assert.match(x,/a mesma já salva/);assert(!x.includes(K1),"a chave não deve aparecer na tela");
 await t.usou(BOT);assert.equal(t.para(NOVO).length,0);
 const n=t.s.calls.length;await t.confirmar();await t.usou(NOVO,n);
 await igual(t,{...CFG,bu:"https://"+NOVO});
 assert(t.para(NOVO).every(c=>c.key===K1&&c.dev===DV));assert.equal(await t.dlg.count(),0);await t.fim()});

caso("outro servidor com outra chave não recebe a chave, a identificação nem as cópias anteriores",async()=>{
 const t=await abrir(link(K2,NOVO),{...CFG,"bc_/app/pendencias":'{"ts":1,"j":{"itens":[]}}',"bot-job-pendencias":"{}",bx_vagas:"{}"});
 await t.dlg.waitFor();assert.match(await t.dlg.innerText(),/DIFERENTE/);
 const n=t.s.calls.length;await t.confirmar();await t.usou(NOVO,n);const c=t.para(NOVO),d=await t.ls();
 assert(c.every(x=>x.key===K2&&x.dev!==DV&&x.nome!==encodeURIComponent(CFG.dn)));
 assert.equal(d.bk,K2);assert.equal(d.bu,"https://"+NOVO);assert.equal(d.gid,G1);assert(d.dv&&d.dv!==DV);
 assert(t.para(BOT).every(x=>x.key===K1),"a chave nova não pode ir ao servidor antigo");
 assert.deepEqual(await t.page.evaluate(()=>["bc_/app/pendencias","bot-job-pendencias"].map(k=>localStorage.getItem(k))),[null,null]);await t.fim()});

caso("primeira configuração pelo link do Escalacel funciona após confirmar",async()=>{
 const t=await abrir(link(K1,NOVO),{});await t.dlg.waitFor();assert.match(await t.dlg.innerText(),/primeira chave/);
 await t.page.waitForTimeout(400);assert.equal(t.para(NOVO).length,0);
 await t.confirmar();await t.usou(NOVO);const d=await t.ls();assert.equal(d.bk,K1);assert.equal(d.bu,"https://"+NOVO);await t.fim()});

caso("link só com chave: primeira vez usa este celular; chave trocada vale só no servidor atual",async()=>{
 let t=await abrir("#k:"+K1,{});await t.dlg.waitFor();assert.match(await t.dlg.innerText(),/este celular/);
 await t.confirmar();await t.usou(LOCAL);assert.equal((await t.ls()).bu,undefined);await t.fim();
 t=await abrir("#k:"+K2);await t.dlg.waitFor();await t.usou(BOT);assert(t.s.calls.every(c=>c.key!==K2));
 const n=t.s.calls.length;await t.confirmar();await t.usou(BOT,n);await igual(t,{...CFG,bk:K2});await t.fim()});

caso("depois de 'Trocar a chave', o link novo reconecta o mesmo servidor",async()=>{
 const {bk,...sem}=CFG,t=await abrir(link(K2,BOT),sem);await t.dlg.waitFor();await t.confirmar();await t.usou(BOT);
 await igual(t,{...CFG,bk:K2});await t.fim()});

caso("reabrir o link da configuração atual não pergunta nem muda nada",async()=>{
 const t=await abrir(link(K1,BOT));await t.usou(BOT);assert.equal(await t.dlg.count(),0);await igual(t,CFG);await t.fim()});

caso("links malformados, repetidos ou de outros domínios são recusados inteiros",async()=>{
 for(const h of [link(K1,NOVO+".invasor.example"),link(K1,"invasor.example"),link(K1,"x@"+NOVO),link(K1,NOVO)+"&u:"+BOT,"#k:"+K1+"&k:"+K2+"&u:"+NOVO,"#k:curta&u:"+NOVO,"#u:off&k:"+K2,"#u:off."+NOVO,"#g:curto"]){
  const t=await abrir(h);await t.dlg.waitFor();assert.match(await t.dlg.innerText(),/recusado/i,h);await t.usou(BOT);
  assert(t.s.calls.filter(c=>c.key||c.dev).every(c=>c.host===BOT&&c.key===K1),h);await igual(t,CFG);await t.fim()}});

caso("planilha por link: cancelar mantém a atual e não consulta a nova; confirmar troca",async()=>{
 for(const [c,campo] of [["g","gid"],["s","sid"]]){
  const t=await abrir("#"+c+":"+G2);await t.dlg.waitFor();assert((await t.dlg.innerText()).includes(G2));await t.usou(BOT);
  await t.botao("Cancelar").click();await t.page.waitForTimeout(400);await igual(t,CFG);assert(!t.s.calls.some(x=>x.path.includes(G2)));await t.fim();
  const v=await abrir("#"+c+":"+G2);await v.dlg.waitFor();await v.confirmar();await igual(v,{...CFG,[campo]:G2});await v.fim()}});

caso("planilha e servidor no mesmo link aparecem juntos e são cancelados juntos",async()=>{
 const t=await abrir(link(K1,NOVO)+"&g:"+G2);await t.dlg.waitFor();const x=await t.dlg.innerText();assert(x.includes(NOVO)&&x.includes(G2));
 await t.botao("Cancelar").click();await igual(t,CFG);assert.equal(t.para(NOVO).length,0);await t.fim()});

caso("em tela pequena o aviso abre mostrando o servidor, com o foco em Cancelar",async()=>{
 const t=await abrir("");await t.page.setViewportSize({width:320,height:480});await t.page.evaluate(h=>{location.hash=h},link(K2,NOVO)+"&g:"+G2);await t.dlg.waitFor();
 const v=await t.page.evaluate(n=>{const d=document.getElementById("link-config"),r=[...d.querySelectorAll("b")].find(x=>x.textContent===n).getBoundingClientRect(),c=d.getBoundingClientRect();return [d.scrollTop,r.top>=c.top&&r.bottom<=c.bottom,document.activeElement.textContent]},NOVO);
 assert.deepEqual(v,[0,true,"Cancelar"]);await t.botao("Cancelar").click();await igual(t,CFG);await t.fim()});

caso("#u:off só desconecta após confirmar",async()=>{
 const t=await abrir("#u:off");await t.dlg.waitFor();await t.botao("Cancelar").click();await igual(t,CFG);await t.fim();
 const v=await abrir("#u:off");await v.dlg.waitFor();await v.confirmar("Desconectar");const d=await v.ls();assert.equal(d.bk,undefined);assert.equal(d.bu,undefined);assert.equal(d.gid,G1);await v.fim()});

caso("sem conexão: a cópia da agenda e a fila de despesas sobrevivem a cancelar e a confirmar",async()=>{
 for(const aceitar of [false,true]){
  // 1) abre online com um evento, para o próprio app gravar a cópia local
  const t=await abrir("");await t.usou(BOT);await t.page.waitForFunction(()=>/Sincronizado/.test(document.getElementById("stat").textContent));
  const FILA="agenda-sheet-v2-"+G1+":q:00000000000001:000000000001:ficticia",item=JSON.stringify({sid:G1,cells:[{tab:"Gastos",r:1,c:1,val:"10",old:"5"}],attempted:false});
  await t.page.evaluate(([k,v])=>localStorage.setItem(k,v),[FILA,item]);
  const copia=()=>t.page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>!/^(bk|bu|dv|dn|__ini|agenda-nav)$/.test(k)).map(k=>[k,localStorage.getItem(k)])));
  t.s.online=false;const n=t.s.calls.length;await t.page.goto("about:blank");await t.page.goto(origin+"/app-agenda/"+link(K1,NOVO));await t.dlg.waitFor();
  const antes=await copia();assert.equal(antes[FILA],item);assert.equal(t.s.calls.slice(n).filter(c=>c.host===NOVO).length,0);
  if(aceitar)await t.confirmar();else await t.botao("Cancelar").click();
  await t.page.waitForTimeout(600);const depois=await copia();
  for(const k in antes)assert.equal(depois[k],antes[k],"mudou "+k);
  assert(await t.page.getByText("Evento Copia").count(),"a agenda abre pela cópia");
  const m=t.s.calls.length;t.s.online=true;await t.page.reload();await t.usou(aceitar?NOVO:BOT,m);
  assert.equal(t.s.calls.slice(m).filter(c=>c.host===(aceitar?BOT:NOVO)).length,0);await t.fim()}});

caso("link aberto com o app já em uso (hashchange) também exige confirmação",async()=>{
 const t=await abrir("");await t.usou(BOT);await t.page.evaluate(h=>{location.hash=h},link(K2,NOVO));await t.dlg.waitFor();
 await igual(t,CFG);await t.botao("Cancelar").click();await t.page.waitForTimeout(300);assert.equal(t.para(NOVO).length,0);await t.fim()});

caso("outra aba aberta não manda a chave nova ao servidor antigo",async()=>{
 const t=await abrir("");await t.usou(BOT);const p2=await t.ctx.newPage();await p2.goto(origin+"/app-agenda/"+link(K2,NOVO));
 await Promise.all([p2.waitForNavigation(),p2.locator("#link-config button",{hasText:"Confirmar"}).click()]);
 await t.page.locator('#nav [data-p="bot"]').click();await t.page.waitForTimeout(700);
 assert(t.para(BOT).every(c=>c.key===K1&&c.dev===DV));assert(t.para(NOVO).every(c=>c.key===K2&&c.dev!==DV));assert(t.para(NOVO).length);await t.fim()});

caso("duas confirmações simultâneas são serializadas e a segunda reconfirma",async()=>{
 const t=await abrir(link(K2,NOVO));await t.dlg.waitFor();
 const OUTRO="terceiro-bot-ficticio.trycloudflare.com",K3="chave-ficticia-outra-000003";
 const p2=await t.ctx.newPage();await p2.goto(origin+"/app-agenda/"+link(K3,OUTRO));
 await p2.locator("#link-config").waitFor();
 await t.page.evaluate(()=>{window.__lockReady=false;navigator.locks.request("agenda-config-bot",()=>new Promise(r=>{window.__unlock=r;window.__lockReady=true}))});
 await t.page.waitForFunction(()=>window.__lockReady);
 await t.botao(/^Confirmar/).click();await p2.locator("#link-config button",{hasText:"Confirmar"}).click();
 await igual(t,CFG);assert.equal(t.para(NOVO).length,0);assert.equal(t.para(OUTRO).length,0);
 await t.page.evaluate(()=>window.__unlock());
 await t.page.waitForFunction(()=>localStorage.getItem("bk")==="chave-ficticia-nova-000002");
 await p2.locator("#link-config",{hasText:NOVO}).waitFor();
 assert.equal(t.para(OUTRO).length,0);await p2.locator("#link-config button",{hasText:"Cancelar"}).click();
 await t.usou(NOVO);assert(t.para(BOT).every(c=>c.key===K1));assert(t.para(NOVO).every(c=>c.key===K2));assert.equal(t.para(OUTRO).length,0);await t.fim()
});

// ---------- Rollback ----------
const COPIAS={"bc_/app/pendencias":'{"ts":1,"j":{"itens":[]}}',"bc_/app/novidades":'{"ts":2,"j":{"itens":[]}}',"bot-job-pendencias":'{"id":"'+"b".repeat(32)+'","kind":"conferir","estado":"incerto"}',"bot-job-fixa":'{"id":"'+"c".repeat(32)+'","kind":"fixa","estado":"finalizado"}'};
const tudo=p=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k!=="agenda-nav").sort().map(k=>[k,localStorage.getItem(k)])));
for(const campo of ["dv","bu","gid","bk"])caso("falha ao gravar "+campo+" restaura configuração, cópias e tarefas do bot",async()=>{
 const t=await abrir(link(K2,NOVO)+"&g:"+G2,{...CFG,...COPIAS},{init:"window.__falhar="+JSON.stringify(campo)+";("+function(){const s=Storage.prototype.setItem,velho={};
  for(const k of ["dv","bu","gid","bk"])velho[k]=localStorage.getItem(k);
  Storage.prototype.setItem=function(k,v){if(k===window.__falhar&&v!==velho[k])throw new DOMException("cheio","QuotaExceededError");return s.call(this,k,v)}}+")()"});
 await t.dlg.waitFor();await t.usou(BOT);await t.page.waitForTimeout(500);const antes=await tudo(t.page);
 await t.botao(/^Confirmar/).click();await t.page.locator("#link-config",{hasText:"recusado"}).waitFor();
 assert.deepEqual(await tudo(t.page),antes);for(const k in COPIAS)assert.equal(antes[k],COPIAS[k]);
 assert.equal(t.para(NOVO).length,0);assert(t.s.calls.every(c=>c.key!==K2));await t.fim()});

// ---------- Duas abas ----------
const DV2="d".repeat(32),B2={bk:K2,bu:"https://"+NOVO,dv:DV2};
const trava=()=>{let soltar;const p=new Promise(r=>soltar=r);return {p,soltar}};
async function ate(f,m){for(let i=0;i<80;i++){if(await f())return;await new Promise(r=>setTimeout(r,50))}throw Error("não aconteceu: "+m)}
// Troca feita de verdade em outra aba, pelo link e pela confirmação.
async function trocarEmOutraAba(t,h=link(K2,NOVO)){const p=await t.ctx.newPage();await p.goto(origin+"/app-agenda/"+h);
 await Promise.all([p.waitForNavigation(),p.locator("#link-config button",{hasText:"Confirmar"}).click()]);return p}
async function coerente(t){const d=await t.ls(),ok=new Set([[BOT,K1,DV]+"",[NOVO,K2,d.dv]+""]);
 for(const c of t.s.calls)if(c.key||c.dev)assert(ok.has([c.host,c.key,c.dev]+""),"credenciais misturadas em "+c.host+c.path+": "+(c.key===K1?"chave antiga":"chave nova")+", "+(c.dev===DV?"identidade antiga":"identidade nova"))}
const chamar=(t,tool,a)=>t.page.evaluate(([tool,a])=>window.claude.use().then(m=>m.callTool("Google Agenda",tool,a)).then(r=>({ok:r.payload}),e=>({erro:e.message})),[tool,a]);
const FAIXA={startTime:HOJE+"T00:00:00",endTime:HOJE+"T23:00:00"};
const marca=(u,x)=>x+(u.host===BOT?"ANTIGO":"NOVO");
const abaBot=async(t,n)=>{await t.page.locator('#nav [data-p="bot"]').click();if(n)await t.page.locator('#botp .bt [data-t="'+n+'"]').click()};
const guardado=t=>t.page.evaluate(()=>Object.keys(localStorage).filter(k=>/^(bc_|bx_|bot-job-|agenda-vistos)/.test(k)&&/ANTIGO/.test(localStorage.getItem(k))));

// A troca acontece entre duas leituras do armazenamento, no pior ponto possível.
const ESPIAO="("+function(){const g=Storage.prototype.getItem;Storage.prototype.getItem=function(k){const v=g.call(this,k),a=window.__trocaApos;if(a&&a.campo===k){window.__trocaApos=null;for(const x in a.cfg)localStorage.setItem(x,a.cfg[x])}return v}}+")()";
for(const campo of ["bk","bu","dv"])for(const [onde,agir] of [
 ["proxy Google",async t=>{await chamar(t,"list_events",FAIXA)}],
 ["gravação pelo proxy",async t=>{await chamar(t,"create_event",{summary:"x",...FAIXA})}],
 ["painel do bot",async t=>{await t.page.locator("#botp .xr button").first().click()}],
 ["diagnóstico",async t=>{await t.page.locator("#botp .bx",{hasText:"Testar conexão"}).click();await t.page.getByText("fim do teste").waitFor()}]])
 caso("troca logo após ler "+campo+" não mistura credenciais: "+onde,async()=>{
  const t=await abrir("",CFG,{init:ESPIAO});await t.usou(BOT);
  if(onde==="painel do bot")await abaBot(t,"n");if(onde==="diagnóstico")await abaBot(t,"t");await t.page.waitForTimeout(400);
  await t.page.evaluate(([campo,cfg])=>{window.__trocaApos={campo,cfg}},[campo,B2]);
  await agir(t);await t.page.waitForTimeout(300);assert.equal((await t.ls()).bk,K2,"a troca simulada não ocorreu");await coerente(t);await t.fim()});

caso("troca durante o teste de conexão: não grava até nova operação explícita",async()=>{
 const t=await abrir("");await t.usou(BOT);const tr=trava();let preso=0;
 t.s.hook=async u=>{if(u.host===BOT&&u.pathname==="/ping"){preso++;await tr.p}};
 await t.page.evaluate(()=>window.__googleMode("auto"));const n=t.s.calls.length,r=chamar(t,"create_event",{summary:"x",...FAIXA});
 await ate(()=>preso,"ping");await trocarEmOutraAba(t);tr.soltar();assert((await r).erro);
 const g=t.s.calls.slice(n).filter(c=>c.m==="POST");assert.equal(g.length,0,"troca de rota impede envio");
 assert((await chamar(t,"create_event",{summary:"novo gesto",...FAIXA})).ok);
 assert.deepEqual(t.s.calls.slice(n).filter(c=>c.m==="POST").map(c=>[c.host,c.key]),[[NOVO,K2]]);await coerente(t);await t.fim()});

caso("leitura antiga do proxy é descartada; novo pedido lê servidor novo",async()=>{
 const t=await abrir("");await t.usou(BOT);const tr=trava();let preso=0;
 t.s.hook=async u=>{if(!u.pathname.includes("/primary/"))return;if(u.host===BOT){preso++;await tr.p}return {body:{items:[{...EVENTOS[0],summary:marca(u,"Evento ")}]}}};
 const r=chamar(t,"bulk",{startTime:HOJE+"T00:00:00",endTime:"2099-01-01T00:00:00"});await ate(()=>preso,"leitura");
 await trocarEmOutraAba(t);tr.soltar();assert((await r).erro,"leitura de escopo vencido não retorna dados");const nova=await chamar(t,"bulk",{startTime:HOJE+"T00:00:00",endTime:"2099-01-01T00:00:00"});assert.deepEqual(nova.ok.m.map(e=>e.summary),["Evento NOVO"]);await coerente(t);await t.fim()});

caso("gravação já enviada fica sem confirmação quando rota muda e nunca é repetida",async()=>{
 for(const cai of [false,true]){const t=await abrir("");await t.usou(BOT);const tr=trava();let preso=0;
  t.s.hook=async(u,q)=>{if(q.method()==="POST"&&u.pathname.includes("/calendar/")){preso++;await tr.p;return cai?{status:500,body:{error:{message:"falhou"}}}:{body:{id:"criado"}}}};
  const r=chamar(t,"create_event",{summary:"x",...FAIXA});await ate(()=>preso,"gravação");await trocarEmOutraAba(t);tr.soltar();
  assert((await r).erro,"rota alterada deve deixar resultado sem confirmação");assert.equal(t.s.calls.filter(c=>c.m==="POST").length,1);await coerente(t);await t.fim()}});

for(const [nome,rota,aba,corpo] of [
 ["avisos","/app/novidades","n",u=>({itens:[{t:1,x:marca(u,"Aviso ")}]})],
 ["pendências","/app/pendencias","c",u=>({itens:[{id:1,rot:"x",desc:marca(u,"Item ")}]})],
 ["textos compartilhados","/app/textos-cache","v",u=>({versao:1,itens:{vagas:{txt:marca(u,"Vagas "),ts:Math.floor(Date.now()/1000),origem:"bot"}}})]])
 caso("resposta antiga não repovoa a cópia de "+nome,async()=>{
  const t=await abrir("");await t.usou(BOT);const tr=trava();let preso=0;
  t.s.hook=async u=>{if(u.pathname!==rota)return;if(u.host===BOT){preso++;await tr.p}return {body:corpo(u)}};
  await abaBot(t,aba);await ate(()=>preso,rota);await trocarEmOutraAba(t);tr.soltar();await t.page.waitForTimeout(500);
  assert.deepEqual(await guardado(t),[]);await coerente(t);await t.fim()});

caso("chave trocada no mesmo servidor também descarta a resposta antiga",async()=>{
 const t=await abrir("");await t.usou(BOT);const tr=trava();let preso=0;
 t.s.hook=async(u,q)=>{if(u.pathname!=="/app/novidades")return;const velha=q.headers()["x-key"]===K1;if(velha){preso++;await tr.p}return {body:{itens:[{t:1,x:velha?"ANTIGO":"NOVO"}]}}};
 await abaBot(t,"n");await ate(()=>preso,"avisos");await trocarEmOutraAba(t,"#k:"+K2);tr.soltar();await t.page.waitForTimeout(500);
 assert.deepEqual(await guardado(t),[]);assert(t.s.calls.filter(c=>c.key).every(c=>c.host===BOT&&c.dev===DV));await t.fim()});

caso("conferência antiga não sobrescreve a cópia dos vistos do servidor novo",async()=>{
 const agora=()=>Math.floor(Date.now()/1000)-5,t=await abrir("",CFG,{init:"("+function(){const d=crypto.subtle.digest.bind(crypto.subtle);crypto.subtle.digest=async(...a)=>{const r=await d(...a);
  if(window.__trocaNoHash&&window.__vistosRecebidos){const c=window.__trocaNoHash;window.__trocaNoHash=null;for(const x in c)localStorage.setItem(x,c[x]);localStorage.setItem("agenda-vistos-v2","copia-do-novo")}return r};
  const j=Response.prototype.json;Response.prototype.json=async function(){const v=await j.call(this);if(v&&v.expira)window.__vistosRecebidos=true;return v}}+")();window.__trocaNoHash="+JSON.stringify(B2)});
 t.s.hook=async u=>u.pathname==="/app/vistos-escala"?{body:{quando:agora(),expira:agora()+100800,itens:{}}}:undefined;
 await ate(async()=>(await t.ls()).bk===K2,"vistos");await t.page.waitForTimeout(300);
 assert.equal(await t.page.evaluate(()=>localStorage.getItem("agenda-vistos-v2")),"copia-do-novo");await coerente(t);await t.fim()});

caso("tarefa do bot: troca antes do envio não cria nem envia; troca depois não recria o registro",async()=>{
 for(const [rota,envios] of [["/app/job",0],["/app/conferir",1]]){const t=await abrir("");await t.usou(BOT);const tr=trava();let preso=0;
  t.s.hook=async u=>{if(u.pathname===rota&&u.host===BOT){preso++;await tr.p}if(u.pathname==="/app/job")return {body:{job_protocol:1}};if(u.pathname==="/app/conferir")return {body:{ok:true,id:u.searchParams.get("id")}}};
  await abaBot(t,"c");await t.page.locator("#botp .bx",{hasText:"Conferir agora"}).click();await ate(()=>preso,rota);await trocarEmOutraAba(t);tr.soltar();await t.page.waitForTimeout(500);
  assert.equal(t.s.calls.filter(c=>c.path==="/app/conferir").length,envios);
  assert.deepEqual(await t.page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("bot-job-"))),[]);await coerente(t);await t.fim()}});

caso("tarefa recusada por troca logo antes do envio não deixa registro preso",async()=>{
 const t=await abrir("",CFG,{init:"("+function(){const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){s.call(this,k,v);const c=window.__trocaNaTarefa;if(c&&k.startsWith("bot-job-")){window.__trocaNaTarefa=null;for(const x in c)s.call(this,x,c[x])}}}+")();window.__trocaNaTarefa="+JSON.stringify(B2)});
 await t.usou(BOT);t.s.hook=async u=>u.pathname==="/app/job"?{body:{job_protocol:1}}:undefined;
 await abaBot(t,"c");await t.page.locator("#botp .bx",{hasText:"Conferir agora"}).click();await ate(async()=>(await t.ls()).bk===K2,"troca");await t.page.waitForTimeout(400);
 assert.equal(t.s.calls.filter(c=>c.path==="/app/conferir").length,0);assert.equal(await t.page.evaluate(()=>localStorage.getItem("bot-job-pendencias")),null);await coerente(t);await t.fim()});

caso("'Trocar a chave' concluída tarde não apaga a chave nova gravada por outra aba",async()=>{
 const t=await abrir("");await t.usou(BOT);const tr=trava();let preso=0;
 t.s.hook=async u=>{if(u.pathname==="/app/trocar-chave"){preso++;await tr.p;return {body:{ok:true}}}};
 await abaBot(t,"a");await t.page.locator("#botp .bx",{hasText:"Trocar a chave"}).click();await ate(()=>preso,"trocar-chave");
 await trocarEmOutraAba(t);tr.soltar();await t.page.waitForTimeout(500);const d=await t.ls();assert.equal(d.bk,K2);assert.equal(d.bu,"https://"+NOVO);await coerente(t);await t.fim()});

caso("HTTP 302/307/308: nenhum endpoint autenticado segue redirecionamento",async()=>{
 const destino="destino-redir-ficticio.trycloudflare.com";
 // Os hooks interceptam tudo; o ouvinte do Chromium também captura um eventual
 // segundo request de redirect, inclusive quando o handler de rota não é chamado.
 for(const status of [302,307,308]){
  const init="("+function(){const f=window.fetch;window.__authRedirects=[];window.fetch=function(a,o){const r=new Request(a,o);if(r.headers.has("X-Key")||r.headers.has("Authorization"))window.__authRedirects.push({url:r.url,method:r.method,redirect:r.redirect});return f.call(this,a,o)}}+")()";
  const t=await abrir("",CFG,{init,enableDirectAuth:true});
  try{
   await t.usou(BOT);await t.page.waitForFunction(()=>/Sincronizado/.test(document.getElementById("stat").textContent));
   const requests=[];t.ctx.on("request",q=>{if(new URL(q.url()).host===destino)requests.push(q.method())});
   const redir={status,headers:{location:"https://"+destino+"/nao-enviar"},body:{}};
   t.s.hook=async(u,q)=>u.host===BOT&&u.pathname!=="/ping"?redir:undefined;
   const result=await chamar(t,"create_event",{summary:"fixture",...FAIXA});
   assert(result.erro,"gravação redirecionada não foi confirmada");
   await chamar(t,"list_events",FAIXA);
   await abaBot(t,"c");await t.page.waitForTimeout(250);
   t.s.hook=async u=>u.host===BOT?redir:undefined;
   await abaBot(t,"t");await t.page.locator("#botp .bx",{hasText:"Testar conexão"}).click();
   await t.page.getByText("fim do teste",{exact:false}).waitFor();
   // Return from the Bot diagnostic to the normal Agenda settings.
   await t.page.locator('#botp .bh button[aria-label="Voltar"]').click();
   await t.page.locator('#nav [data-p="aj"]').click();
   await t.page.getByRole("button",{name:"Google direto",exact:true}).click();
   assert.equal(await t.page.evaluate(()=>window.__googleMode()),"direct");
   assert.equal(await t.page.evaluate(()=>window.__googleDirectReady()),false);
   t.s.hook=async u=>u.host==="www.googleapis.com"?redir:undefined;
   const prior=t.s.calls.filter(c=>c.host==="www.googleapis.com").length;
   await t.page.locator("#drawer").getByRole("button",{name:"Sincronizar agora",exact:true}).click();
   await t.page.locator("#google-auth").waitFor({state:"visible"});
   assert.equal(t.s.calls.filter(c=>c.host==="www.googleapis.com").length,prior,"sessão não autorizada não consulta Google");
   await t.page.locator("#google-auth button").click();
   await t.page.waitForFunction(()=>window.__googleDirectReady());
   assert((await chamar(t,"create_event",{summary:"fixture",...FAIXA})).erro);
   const auth=await t.page.evaluate(()=>window.__authRedirects);
   assert(auth.some(x=>x.method==="POST")&&auth.some(x=>x.url.includes("/app/")));
   assert(auth.some(x=>x.url.includes("www.googleapis.com")));
   assert(auth.every(x=>x.redirect==="error"),"autenticação sem redirect:error");
   assert.deepEqual(requests,[],"Chromium tentou solicitar destino do redirect");
  }finally{await t.fim()}
 }
});
caso("GIS é iniciada somente depois de remover o fragmento de configuração",async()=>{
 const init="("+function(){const a=HTMLHeadElement.prototype.appendChild;window.__gisHashes=[];HTMLHeadElement.prototype.appendChild=function(n){if(n.tagName==="SCRIPT"&&n.src.includes("accounts.google.com/gsi"))window.__gisHashes.push(location.hash);return a.call(this,n)}}+")()";
 const t=await abrir(link(K2,NOVO),CFG,{init});await t.dlg.waitFor();
 assert.deepEqual(await t.page.evaluate(()=>window.__gisHashes),[""]);
 assert.equal((await t.ls()).bk,K1);await t.botao("Cancelar").click();await t.fim()
});
caso("saída local pede confirmação, preserva fila pendente e remove só dados do app",async()=>{
 const t=await abrir("",CFG);await t.usou(BOT);
 await t.page.evaluate(()=>{localStorage.setItem("outro-app-fixture","preservar");localStorage.setItem("agenda-sheet-v2-planilha-fixture:q:1","{}")});
 await t.page.locator('#nav [data-p="aj"]').click();
 await t.page.getByRole("button",{name:"Sair e apagar dados deste aparelho"}).click();
 assert.equal((await t.ls()).bk,K1);
 assert.equal(await t.page.evaluate(()=>localStorage.getItem("agenda-sheet-v2-planilha-fixture:q:1")),"{}");
 await t.page.evaluate(()=>localStorage.removeItem("agenda-sheet-v2-planilha-fixture:q:1"));
 await t.page.getByRole("button",{name:"Sair e apagar dados deste aparelho"}).click();
 await t.page.waitForFunction(()=>!localStorage.getItem("bk")&&!localStorage.getItem("gid"));
 assert.equal(await t.page.evaluate(()=>localStorage.getItem("outro-app-fixture")),"preservar");await t.fim()
});
(async()=>{
 const html=fs.readFileSync(path.join(__dirname,"index.html"));
 server=http.createServer((q,r)=>{const p=new URL(q.url,"http://x").pathname;
  if(p==="/app-agenda/"){r.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});return r.end(html)}
  if(p==="/app-agenda/version.json"){r.writeHead(200,{"Content-Type":"application/json"});return r.end(fs.readFileSync(path.join(__dirname,"version.json")))}
  r.writeHead(404);r.end()});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));origin="http://127.0.0.1:"+server.address().port;
 browser=await chromium.launch({headless:true});let falhas=0;
 const fila=[...casos];
 await Promise.all(Array.from({length:6},async()=>{for(let c;c=fila.shift();){const [nome,fn]=c;try{await fn();console.log("OK links: "+nome)}catch(e){falhas++;console.error("FALHA links: "+nome+"\n  "+String(e.message).split("\n").slice(0,6).join("\n  "))}}}));
 await browser.close();server.close();console.log(casos.length-falhas+"/"+casos.length+" casos de links passaram.");process.exitCode=falhas?1:0;
})().catch(e=>{console.error(e);process.exit(1)});
