"use strict";
// Auditoria independente da v39 reaplicada à v42; fixtures adaptadas à interface e confirmação segura. Cada caso descreve o comportamento CORRETO esperado:
// "FALHA" = defeito reproduzido. Só usa dados fictícios; toda rede externa é interceptada.
// Uso: node test-auditoria-v39.cjs [filtro]   (CHROMIUM_EXECUTABLE opcional)
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),vm=require("node:vm");
const {chromium}=require("playwright");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const NOW="2026-12-22T15:00:00Z",KEY="chave-ficticia-0123456789abcdef",BOT="https://bot-ficticio.trycloudflare.com";
const FIN="planilha-ficticia-financas-000001",FIX="planilha-ficticia-fixa-0000000001";
const types={"index.html":"text/html; charset=utf-8","version.json":"application/json","sw.js":"text/javascript","manifest.webmanifest":"application/manifest+json","icon-192.png":"image/png","icon-512.png":"image/png"};
const cases=[];const caso=(id,nome,fn)=>cases.push({id,nome,fn});
const awaitableAbort=r=>{void r.abort("connectionreset").catch(()=>{})};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=(id,title,desc,start,end,extra={})=>({id,iCalUID:id+"@ficticio",updated:"2026-12-20T12:00:00Z",status:"confirmed",summary:title,description:desc,
 start:start.length>10?{dateTime:start+":00-03:00"}:{date:start},end:end.length>10?{dateTime:end+":00-03:00"}:{date:end},...extra});
function gradeFixa(){const r=Array.from({length:80},()=>[]);
 for(const [s,t,h] of [[0,"ESCALA FIXA","HC"],[12,"SINAPSE","BP"]]){r[s]=[t];for(let i=0;i<4;i++){r[s+2+2*i]=["Sem "+(i+1),"MT",h];r[s+3+2*i]=["","N","","SC"]}}
 r[79]=Array(10).fill("").concat("ESCALA_FIXA_PESSOAL_V1");return r}
let server,origin,browser;
async function abrir(o={}){
 const ctx=await browser.newContext({viewport:o.viewport||{width:393,height:852},colorScheme:o.tema||"light",isMobile:true,hasTouch:true,timezoneId:"America/Sao_Paulo",locale:"pt-BR"});
 const s={events:o.events||[],calls:[],errors:[],online:true,writes:[],sheets:o.sheets||{},listDelay:0,...o.state};
 const cors={"access-control-allow-origin":"*","access-control-allow-methods":"*","access-control-allow-headers":"*, authorization, x-key, x-dev, x-nome, content-type"};
 const rep=(r,v,st=200)=>r.fulfill({status:st,contentType:"application/json",headers:cors,body:JSON.stringify(v)});
 await ctx.route("**/*",async route=>{try{
  const q=route.request(),u=new URL(q.url()),m=q.method();
  if(u.origin===origin)return route.continue();
  if(m==="OPTIONS")return route.fulfill({status:204,headers:cors});
  s.calls.push({host:u.hostname,path:decodeURIComponent(u.pathname),m,key:q.headers()["x-key"],body:q.postData()});
  if(!s.online)return route.abort("internetdisconnected");
  if(u.hostname==="accounts.google.com")return route.fulfill({contentType:"text/javascript",body:`window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>{window.__gis=(window.__gis||0)+1;setTimeout(()=>o.callback({access_token:"token-ficticio",scope:o.scope,expires_in:3600}),5)}})}}};`});
  if(s.hook){const h=await s.hook(route,q,u,m,rep);if(h)return}
  if(u.hostname==="www.googleapis.com"){
   if(m==="GET"){const list=u.pathname.includes("/primary/")?structuredClone(s.events):[];if(s.listDelay)await sleep(s.listDelay);return rep(route,{items:list})}
   const body=q.postData()?JSON.parse(q.postData()):null;s.writes.push({m,path:u.pathname,body});
   return rep(route,{id:m==="PATCH"?decodeURIComponent(u.pathname.split("/").at(-1)):body&&body.id||"novo"});
  }
  if(u.hostname==="sheets.googleapis.com"){
   const p=decodeURIComponent(u.pathname),id=p.split("/")[3].split(":")[0],sh=s.sheets[id];if(!sh)return rep(route,{error:{message:"not found"}},404);
   if(m==="POST"){const b=JSON.parse(q.postData());s.writes.push({m,id,body:b});return rep(route,{spreadsheetId:id,responses:b.data.map(()=>({}))})}
   if(!p.includes("/values/"))return rep(route,{properties:{title:sh.title},sheets:Object.keys(sh.tabs).map(title=>({properties:{title}}))});
   const [,tab,cell]=/\/values\/'([^']+)'!(.*)$/.exec(p),g=sh.tabs[tab];
   if(!g)return rep(route,{error:{message:"Unable to parse range"}},400);
   const one=/^([A-Z]+)(\d+)$/.exec(cell);
   if(one){const v=(g[+one[2]-1]||[])[one[1].charCodeAt(0)-65];return rep(route,{values:v==null||v===""?[]:[[v]]})}
   return rep(route,{values:u.searchParams.get("valueRenderOption")==="FORMATTED_VALUE"?g.map(l=>l.map(x=>x==="=C3"?"100,00":x)):g});
  }
  return route.abort("blockedbyclient");
 }catch(e){s.errors.push("rota: "+e.message)}});
 const ls={"google-mode":"direct",gt:"token-ficticio",gx:String(Date.parse(o.now||NOW)+36e5),"agenda-nav":JSON.stringify({p:"ag",v:"m"}),dv:"a".repeat(32),...o.ls};
 await ctx.addInitScript(({x,seed})=>{if(!localStorage.getItem("__ini")){localStorage.setItem("__ini","1");for(const k in x)if(x[k]!==null&&k!=="gt"&&k!=="gx")localStorage.setItem(k,x[k]);if(seed&&x.gt&&Number(x.gx)>1&&x["google-mode"]==="direct")sessionStorage.setItem("agenda-google-tab-v2",JSON.stringify({token:x.gt,until:Date.now()+3470000,scope:"https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/spreadsheets",logout:x["agenda-logout-epoch"]||""}))}},{x:ls,seed:o.semSync===true});
 const page=await ctx.newPage();page.setDefaultTimeout(6000);if(o.clock!==false)await page.clock.install({time:new Date(o.now||NOW)});
 page.on("pageerror",e=>s.errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.goto(origin+"/app-agenda/"+(o.hash||""));
 if(!o.semSync){
   const ready=await page.evaluate(()=>({mode:window.__googleMode(),ready:window.__googleDirectReady(),status:document.getElementById("stat").textContent}));
   assert.equal(ready.mode,ls["google-mode"],"fixture deve manter o modo escolhido");
   if(ready.mode==="direct"){
    // addInitScript + relógio virtual não garante ordem do relógio na inicialização.
    // Use o mesmo fluxo GIS fictício do AUT-2; não contorne o gate da sessão.
    assert.equal(ready.ready,false,"nenhuma sessão autorizada sem gesto");
    await page.locator("#google-auth").waitFor({state:"visible"});
    assert.equal(s.calls.filter(c=>c.host==="www.googleapis.com"||c.host==="sheets.googleapis.com").length,0,"sem consulta direta antes de login");
    await page.locator("#google-auth button").click();if(o.clock!==false)await page.clock.runFor(100);
    await page.waitForFunction(()=>window.__googleDirectReady());
    assert.equal(await page.evaluate(()=>localStorage.getItem("gt")),null);
    await page.locator("#sync").click();
   }else if(!/Sincronizado/.test(ready.status))await page.locator("#sync").click();
   await page.waitForFunction(()=>/Sincronizado/.test(document.getElementById("stat").textContent),null,{timeout:8000});
 }
 return {ctx,page,s,fechar:()=>ctx.close()};
}
const abrirDia=(page,d)=>page.locator('#grid .dc[data-d="'+d+'"]').click({position:{x:15,y:8}});
async function editar(page,d,i=0){await abrirDia(page,d);await page.locator("#sheet .eb").nth(i).click()}
const salvar=page=>page.locator("#form .pri").filter({hasText:/^Salvar/}).click();
const fnSrc=(a,b)=>{const i=html.indexOf(a);assert(i>=0,a);return html.slice(i,html.indexOf(b,i))};

// ---------- Autenticação ----------
caso("AUT-1","link com #u: não troca o servidor do bot nem envia a chave guardada a ele",async()=>{
 const evil="servidor-invasor.trycloudflare.com";
 const t=await abrir({semSync:true,hash:"#u:"+evil,ls:{"google-mode":"auto",bk:KEY,bu:BOT},events:[],
  state:{hook:(r,q,u,m,rep)=>u.hostname.endsWith("trycloudflare.com")?(rep(r,u.pathname==="/ping"?{ok:true}:{items:[]}),true):false}});
 await sleep(1500);const vaz=t.s.calls.filter(c=>c.host===evil);await t.fechar();
 assert.equal(vaz.filter(c=>c.key===KEY).length,0,"o host do link recebeu X-Key em "+vaz.filter(c=>c.key===KEY).length+" chamadas: "+[...new Set(vaz.map(c=>c.path))].join(", "))});
caso("AUT-2","login após espera permite sincronização explícita, sem consulta automática",async()=>{
 const t=await abrir({semSync:true,ls:{gt:null,gx:null},events:[ev("a","HC Campus","P1","2026-12-22T07:00","2026-12-22T19:00")]});
 await t.page.locator("#google-auth").waitFor();await t.page.clock.runFor(36000);await sleep(200);
 await t.page.locator("#google-auth button").click();await t.page.clock.runFor(100);await t.page.waitForFunction(()=>window.__googleDirectReady());
 assert.equal(t.s.calls.filter(c=>c.host==="www.googleapis.com").length,0,"login não deve consultar sozinho");
 assert.equal(await t.page.evaluate(()=>localStorage.getItem("gt")),null);
 await t.page.locator("#sync").click();await t.page.waitForFunction(()=>/Sincronizado/.test(document.getElementById("stat").textContent));
 const n=t.s.calls.filter(c=>c.host==="www.googleapis.com").length;assert(n>0,"gesto explícito precisa consultar");
 // Mesmo navegador/aba: grant válido precisa sobreviver a reload, sem novo gesto de login.
 assert(await t.page.evaluate(()=>!!sessionStorage.getItem("agenda-google-tab-v2")));
 await t.page.reload();assert(await t.page.evaluate(()=>window.__googleDirectReady()),"sessão válida da mesma aba se perdeu na recarga");
 assert.equal(await t.page.locator("#google-auth").isVisible(),false,"não pedir novo login enquanto sessão válida");
 await t.page.locator("#sync").click();await t.page.waitForFunction(()=>/Sincronizado/.test(document.getElementById("stat").textContent));
 assert.equal(await t.page.evaluate(()=>localStorage.getItem("gt")),null);await t.fechar()});
caso("AUT-3","existe uma forma de sair e apagar os dados deste aparelho",async()=>{
 const t=await abrir();await t.page.locator('#nav [data-p="aj"]').click();const x=await t.page.locator("#drawer").textContent();await t.fechar();
 assert(/sair|desconectar|apagar dados/i.test(x),"Ajustes não oferece saída")});
// ---------- Sincronização ----------
caso("SIN-1","leitura iniciada antes de uma gravação não desfaz a edição na tela",async()=>{
 const old=ev("a","HC Campus","P1","2026-12-22T07:00","2026-12-22T19:00");
 const t=await abrir({events:[old]});
 t.s.hook=(r,q,u,m,rep)=>{if(m==="PATCH"){const b=JSON.parse(q.postData());t.s.events=[{...old,description:b.description,updated:"2026-12-22T15:01:00Z"}]}return false};
 await editar(t.page,"2026-12-22");t.s.listDelay=2500;
 await t.page.evaluate(()=>document.getElementById("sync").onclick());await sleep(300);
 await t.page.locator('#form textarea[placeholder^="Ex.: P5"]').fill("P9");await salvar(t.page);
 await sleep(1200);t.s.listDelay=0;await sleep(3000);
 const antes=await t.page.locator('.dc[data-d="2026-12-22"] .month-shift-text').first().textContent();await t.fechar();
 assert.match(antes,/P9/,"servidor tem P9, a tela mostra: "+antes)});
caso("SIN-2","gravação sem confirmação não orienta a tentar de novo",async()=>{
 const t=await abrir();let gravou=0;
 t.s.hook=(r,q,u,m)=>{if(u.hostname==="www.googleapis.com"&&m==="POST"){gravou++;awaitableAbort(r);return true}return false};
 await abrirDia(t.page,"2026-12-23");await t.page.locator("#sheet .btn2").click();await t.page.locator('#form input[placeholder="Título"]').fill("HC Campus");
 await salvar(t.page);await sleep(600);const msg=await t.page.locator("#form .fmsg").textContent();await t.fechar();
 assert.equal(gravou,1);assert(!/tente de novo/i.test(msg),"mensagem: "+msg)});
// ---------- Calendário / observações ----------
caso("OBS-1","editar um plantão preserva as linhas da observação",async()=>{
 const t=await abrir({events:[ev("a","HC Campus","P5\nLevar documento\nTrocar com colega","2026-12-22T07:00","2026-12-22T19:00")]});
 await editar(t.page,"2026-12-22");await t.page.locator('#form input[placeholder="Título"]').fill("HC Campus atualizado");await salvar(t.page);await sleep(500);
 const b=t.s.writes[0].body;await t.fechar();assert(!("description" in b)||b.description==="P5\nLevar documento\nTrocar com colega","descrição não pode ser alterada")});
caso("OBS-2","editar só o título não encurta evento que termina em outro dia",async()=>{
 const t=await abrir({events:[ev("a","Congresso","","2026-12-22T08:00","2026-12-24T18:00")]});
 await editar(t.page,"2026-12-22");await t.page.locator('#form input[placeholder="Título"]').fill("Congresso anual");await salvar(t.page);await sleep(500);
 const b=t.s.writes[0]?.body;await t.fechar();assert(b,"não salvou");assert(!b.end||b.end.dateTime.startsWith("2026-12-24"),"fim enviado: "+JSON.stringify(b.end))});
caso("OBS-3","plantão com horário 19:00–07:00 pode ser editado",async()=>{
 const t=await abrir({events:[ev("a","HC Campus noturno","P1","2026-12-22T19:00","2026-12-23T07:00")]});
 await editar(t.page,"2026-12-22");await t.page.locator('#form textarea[placeholder^="Ex.: P5"]').fill("P2");await salvar(t.page);await sleep(500);
 const n=t.s.writes.length,msg=await t.page.locator("#form .fmsg").textContent();await t.fechar();assert.equal(n,1,"bloqueado: "+msg)});
caso("OBS-4","voltar a cor para Padrão é enviado ao Google",async()=>{
 const t=await abrir({events:[ev("a","Consulta","","2026-12-22T08:00","2026-12-22T09:00",{colorId:"11"})]});
 await editar(t.page,"2026-12-22");await t.page.locator('#form .cdot[aria-label="Padrão"]').click();await salvar(t.page);await sleep(500);
 const b=t.s.writes[0].body;await t.fechar();assert("colorId" in b,"PATCH sem colorId")});
caso("CAL-1","o dia de hoje avança quando o app fica aberto após a meia-noite",async()=>{
 const t=await abrir({now:"2026-12-23T02:50:00Z"});const a=await t.page.locator(".dc.now").getAttribute("data-d");
 await t.page.clock.runFor(20*60000);await t.page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));await sleep(500);
 const b=await t.page.locator(".dc.now").getAttribute("data-d");await t.fechar();assert.equal(a,"2026-12-22");assert.equal(b,"2026-12-23")});
// ---------- Conferência ----------
const vis=()=>fnSrc("var vistosDados=","function MChip(");
function visCtx(dia){const c=vm.createContext({window:{crypto:globalThis.crypto,__vistosScope:()=>["k","b","d"],__googleMode:()=>"direct"},Date,TextEncoder,AbortController,setTimeout,clearTimeout,navigator:{onLine:true},
 localStorage:{getItem:()=>null,setItem(){},removeItem(){}},E:()=>dia,O:e=>({loc:e.loc,night:!!e.night}),P(){},requestAnimationFrame(){},C:()=>null,b:{page:"ag"}});vm.runInContext(vis(),c);return c}
caso("CON-1","plantões dia e noite no mesmo hospital mostram a conferência de cada um",async()=>{
 const d="2026-12-22",A={k:"m",d,loc:"HC",vi:["a"]},B={k:"m",d,loc:"HC",night:true,vi:["b"]},c=visCtx([A,B]);
 const n=Math.floor(Date.now()/1000),h=await c.vistosHash(A.vi);c.vistosScope=JSON.stringify(["k","b","d"]);c.vistosDados={quando:n,expira:n+100800,itens:{[h]:"ambos"}};
 c.vistoStatus(A,d,{loc:"HC"});await sleep(30);assert.equal(c.vistoStatus(A,d,{loc:"HC"}),"ambos")});
caso("CON-2","relógio do celular 5 s atrasado não descarta a conferência",async()=>{
 const c=visCtx([]),n=Math.floor(Date.now()/1000)+5;assert(c.vistosValido({quando:n,expira:n+100800,itens:{}}))});
caso("CON-3","sinal da conferência continua visível se a sincronização termina com o dia aberto",async()=>{
 const e=ev("a","HC Campus","P1","2026-12-22T07:00","2026-12-22T19:00");
 const id=[e.iCalUID,Math.floor(Date.parse(e.updated)/1000),new Date(e.start.dateTime).toISOString(),new Date(e.end.dateTime).toISOString(),e.summary,e.description];
 const H=v=>require("node:crypto").createHash("sha256").update(JSON.stringify(v)).digest("hex"),q=Date.parse(NOW)/1000-60;
 const dados={quando:q,expira:q+100800,itens:{[H(id)]:"ambos"}};
 const t=await abrir({events:[e],ls:{"google-mode":"auto",bk:KEY,bu:BOT},state:{hook:(r,rq,u,m,rep)=>{
  if(!u.hostname.endsWith("trycloudflare.com"))return false;
  if(u.pathname==="/ping")rep(r,{ok:true});else if(u.pathname==="/app/vistos-escala")rep(r,dados);
  else if(u.pathname.startsWith("/calendar/"))rep(r,{items:u.pathname.includes("primary")?[structuredClone(e)]:[]});else rep(r,{itens:[]});return true}}});
 await sleep(500);await abrirDia(t.page,"2026-12-22");await sleep(400);
 const a=await t.page.locator("#sheet .obs-visto").textContent();
 await t.page.evaluate(()=>document.getElementById("sync").onclick());await sleep(800);
 await t.page.clock.runFor(301000);await sleep(800);await t.page.evaluate(()=>document.querySelector("#cal-filter").onchange());await sleep(500);
 const b=await t.page.locator("#sheet .obs-visto").textContent();await t.fechar();
 assert.match(a,/conferidos/,"controle: sinal inicial ausente");assert.match(b,/conferidos/,"o sinal sumiu com o painel aberto")});
// ---------- Offline ----------
caso("OFF-1","falha de sincronização informa a data real da cópia salva",async()=>{
 const t=await abrir({semSync:true,ls:{"agenda-copia-v1":JSON.stringify({at:Date.parse("2026-12-22T14:00:00Z"),cov:[["2026-12-01","2027-01-10"]],ev:[{k:"m",d:"2026-12-22",e:null,h:"07:00",he:"19:00",t:"HC Campus",c:"11",x:"P1",l:"",rid:"a",u:"",vi:null}]})},
  state:{hook:(r,q,u,m,rep)=>u.hostname==="www.googleapis.com"?(rep(r,{error:{message:"x"}},500),true):false}});
 await sleep(1200);const st=await t.page.locator("#stat").textContent();await t.fechar();assert(!/13\/12\/2026/.test(st),"status: "+st)});
caso("OFF-2","rede travada: o app abre pela cópia em até 10 s",async()=>{
 const base="https://t.invalid/app-agenda/",evs={},m=new Map([[base+"index.html",new Response("ok",{headers:{"Content-Type":"text/html"}})]]);
 const cache={match:async k=>m.get(k)?.clone(),put:async()=>{},keys:async()=>[]};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,"sw.js"),"utf8"),{URL,Response,AbortController,setTimeout,clearTimeout,caches:{open:async()=>cache,has:async()=>false},fetch:()=>new Promise(()=>{}),
  self:{registration:{scope:base},skipWaiting(){},clients:{},addEventListener:(n,f)=>evs[n]=f}});
 let r;evs.fetch({request:{url:base,mode:"navigate",method:"GET"},respondWith:p=>r=p,waitUntil(){}});
 assert.notEqual(await Promise.race([r.then(()=>"ok"),sleep(10000).then(()=>"preso")]),"preso","sem resposta após 10 s com cópia válida em cache")});
const fixaLs={"fx-workbook-v2":FIX,["agenda-fx-src-v1:"+FIX]:JSON.stringify({id:FIX,title:"Escala",grid:{f:gradeFixa(),r:gradeFixa()}})};
const fixaSh={[FIX]:{title:"Escala",tabs:{"Escala Fixa":gradeFixa()}}};
caso("OFF-3","Escala Fixa salva continua acessível com o token vencido",async()=>{
 const t=await abrir({semSync:true,ls:{...fixaLs,gx:"1"}});await sleep(500);const v=await t.page.locator('#nav [data-p="fx"]').isVisible();await t.fechar();assert(v,"botão Escala fixa oculto")});
caso("OFF-4","edição da Escala Fixa fica na fila após reconectar e exige aceite no modo direto",async()=>{
 const t=await abrir({ls:fixaLs,sheets:fixaSh});await t.page.locator('#nav [data-p="fx"]').click();
 await t.page.getByText(/Destino das edições:/).waitFor({state:"visible"});
 const cell=t.page.locator("#fx .fxc").nth(1),before=await cell.innerText();await cell.click();
 assert.notEqual(await cell.innerText(),before,"a célula precisa mudar antes de simular rede offline");
 await t.ctx.setOffline(true);await t.page.clock.runFor(1500);await sleep(300);
 assert(await t.page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith("agenda-sheet-v2-planilha-ficticia-fixa-0000000001:q:"))),"edição precisa estar na fila antes de reconectar");
 const retry=t.page.getByRole("button",{name:"Sincronizar alterações",exact:true});await retry.waitFor({state:"visible"});assert(await retry.isDisabled(),"offline deve mostrar botão desativado");
 await t.ctx.setOffline(false);await sleep(500);await t.page.clock.runFor(10000);await sleep(700);
 assert.equal(t.s.writes.length,0,"não gravar automaticamente em modo direto");
 await t.page.waitForFunction(()=>Array.from(document.querySelectorAll("#fx button")).some(e=>e.textContent==="Sincronizar alterações"&&!e.disabled));
 await retry.click();
 await t.page.waitForFunction(()=>!Object.keys(localStorage).some(k=>k.startsWith("agenda-sheet-v2-planilha-ficticia-fixa-0000000001:q:")));
 const n=t.s.writes.length;await t.fechar();assert.equal(n,1,"aceite explícito envia exatamente uma gravação")});
// ---------- Despesas ----------
const gastos=()=>{const g=Array.from({length:42},()=>[]);g[0]=["Categoria","Total","Cartão","","","","Restante"];g[1]=["","","100","","","","900,00"];g[2]=["Alimentação","=C3","100"];return g};
const finLs={gid:FIN,gl:JSON.stringify([{id:FIN,n:"Gastos 2026"}]),"agenda-nav":JSON.stringify({p:"sal",v:"m",fm:"gas",t:Date.parse(NOW)})};
caso("DES-1","texto digitado no valor de uma despesa é recusado",async()=>{
 const t=await abrir({ls:finLs,sheets:{[FIN]:{title:"Gastos 2026",tabs:{"Gastos 01/12 - 31/12":gastos()}}}});
 await t.page.locator("#sal button.gcat").first().click();await t.page.locator(".gmod input").first().fill("12a,50");
 await t.page.locator(".gmod .pri").click();await sleep(900);const w=t.s.writes.map(x=>x.body.data[0].values[0][0]);await t.fechar();
 assert.deepEqual(w,[],"gravado na planilha: "+JSON.stringify(w))});
caso("DES-2","1,234.56 não vira 1,23",async()=>{const c=vm.createContext({});vm.runInContext(fnSrc("function Gnum(","function Gsum("),c);
 const x=c.Gnum("1,234.56");assert(x===""||x==="1234,56","resultado: "+x)});
// ---------- Salário ----------
caso("SAL-1","valor formatado sem centavos (R$ 2.000) é lido como dois mil",async()=>{const c=vm.createContext({});vm.runInContext(fnSrc("function Ue(e)","function He("),c);
 assert.equal(c.Ue("R$ 2.000,00"),2000,"controle");assert.equal(c.Ue("R$ 2.000"),2000)});
const legado=mes=>{const g=Array.from({length:84},()=>[]);g[20]=["Mês - "+mes];g[21]=["Total","4000,00","","3000,00","2900,00"];g[22]=["Instituição","Qtd","Valor","","2800,00"];g[23]=["HC Campus","2","4000,00"];g[24]=["Total Plantões","2"];return g};
const plant=["2026-10-05","2026-10-12","2026-10-25","2026-12-22"].map((d,i)=>ev("p"+i,"HC Campus","",d+"T07:00",d+"T19:00"));
const intervalo=(r,q,u,m,rep)=>{if(u.hostname!=="www.googleapis.com"||m!=="GET")return false;
 const a=u.searchParams.get("timeMin").slice(0,10),z=u.searchParams.get("timeMax").slice(0,10);
 rep(r,{items:u.pathname.includes("/primary/")?plant.filter(e=>e.start.dateTime.slice(0,10)>=a&&e.start.dateTime.slice(0,10)<z):[]});return true};
const salLs=(ano)=>({...finLs,gl:JSON.stringify([{id:FIN,n:"Gastos "+ano}]),"agenda-nav":JSON.stringify({p:"sal",v:"m",fm:"sal",t:Date.parse(NOW)})});
caso("SAL-2","planilha antiga de 2025 não é comparada com a agenda de 2026",async()=>{
 const t=await abrir({ls:salLs(2025),state:{hook:intervalo},sheets:{[FIN]:{title:"Gastos 2025",tabs:{"Salário":legado("Dezembro")}}}});await sleep(900);
 const x=await t.page.locator("#sal").textContent();await t.fechar();assert(/HC Campus|planilha selecionada é de 2025/.test(x),"controle: bloco ou bloqueio de ano não apareceu");assert(!/Usar agenda/.test(x),"oferece 'Usar agenda' com plantões de 2026")});
caso("SAL-3","mês carregado só em parte não oferece gravar a quantidade da agenda",async()=>{
 const t=await abrir({ls:salLs(2026),state:{hook:intervalo},sheets:{[FIN]:{title:"Gastos 2026",tabs:{"Salário":legado("Outubro")}}}});await sleep(900);
 const x=await t.page.locator("#sal").textContent();await t.fechar();assert.match(x,/HC Campus/,"controle: bloco não apareceu");
 const n=/agenda: ([\d,]+)/.exec(x);assert(!n||n[1]==="3","outubro tem 3 plantões na agenda; o app conta "+(n&&n[1])+(/Usar agenda/.test(x)?" e oferece gravar":""))});
// ---------- Celular ----------
for(const [w,h] of [[320,568],[360,720],[393,852],[430,932],[852,393]])caso("CEL-"+w+"x"+h,"sem rolagem lateral nem erro de JavaScript nas telas principais",async()=>{
 const t=await abrir({viewport:{width:w,height:h},events:plant,ls:{...finLs,...fixaLs,"agenda-nav":null},sheets:{...fixaSh,[FIN]:{title:"Gastos 2026",tabs:{"Gastos 01/12 - 31/12":gastos()}}}});const ruim=[];
 for(const p of ["ag","fx","sal"]){await t.page.locator('#nav [data-p="'+p+'"]').click();await sleep(500);
  const r=await t.page.evaluate(()=>{const a=document.getElementById(document.getElementById("app").className.includes("pgfx")?"fx":document.getElementById("app").className.includes("pgsal")?"sal":"grid");return {doc:document.documentElement.scrollWidth-innerWidth,el:a.scrollWidth-a.clientWidth}});
  if(r.doc>1||r.el>1)ruim.push(p+" "+JSON.stringify(r));if(process.env.AUD_FOTOS)await t.page.screenshot({path:path.join(process.env.AUD_FOTOS,w+"-"+p+".png")})}
 const er=t.s.errors;await t.fechar();assert.deepEqual([ruim,er],[[],[]])});
caso("CEL-V","botão Voltar do Android fecha o painel do dia aberto",async()=>{
 const t=await abrir({events:plant});await abrirDia(t.page,"2026-12-22");await t.page.evaluate(()=>history.back());await sleep(400);
 const on=await t.page.locator("#ovs").evaluate(x=>x.classList.contains("on"));await t.fechar();assert(!on,"o painel permanece aberto")});

// ---------- Contrato app-bot (bot simulado; o Escalacel real nunca é consultado) ----------
async function abrirBot(aba,rotas,ls={}){
 const t=await abrir({ls:{bk:KEY,bu:BOT,...ls},state:{hook:(r,q,u,m,rep)=>{if(u.origin!==BOT)return false;
  const f=rotas[m+" "+u.pathname]||rotas[u.pathname];if(f==="trava")return true;
  const x=typeof f==="function"?f(u,q):f;if(Array.isArray(x))rep(r,x[1],x[0]);else rep(r,x||({"/app/hoje":{mostrar:false},"/app/saude":{processos:{bot:true,servidor:true,tunel:true}},"/app/textos-cache":{versao:1,itens:{}}}[u.pathname]||{itens:[]}));return true}}});
 await t.page.locator('#nav [data-p="bot"]').click();if(aba!=="c")await t.page.locator('#botp .bt [data-t="'+aba+'"]').click();await sleep(700);
 t.txt=()=>t.page.locator("#botp .bb").innerText();return t}
const seg=()=>Math.floor(Date.parse(NOW)/1000),JOB="0123456789abcdef0123456789abcdef";
caso("BOT-1","consulta ao bot que não responde termina com aviso em até 60 s",async()=>{
 const t=await abrirBot("n",{"/app/novidades":"trava"});await t.page.clock.runFor(60000);await sleep(400);const x=await t.txt();await t.fechar();
 assert(/não respondeu|tempo|sem conexão/i.test(x),"tela após 60 s: "+x.replace(/\s+/g," ").slice(0,160))});
caso("BOT-2","tarefa já concluída não bloqueia o botão quando o bot reinicia e a esquece",async()=>{
 const t=await abrirBot("c",{"/app/job":[404,{error:{code:"job_unknown",message:"desconhecida"}}]},{"bot-job-pendencias":JSON.stringify({id:JOB,kind:"conferir",estado:"finalizado"})});
 const dis=await t.page.locator("#botp .bx",{hasText:"Conferir agora"}).isDisabled(),x=await t.txt();await t.fechar();assert(!dis,"botão desativado: "+(/O servidor não encontrou[^\n]*/.exec(x)||[""])[0])});
const semanas=n=>Array.from({length:n},()=>({mt:["HC","","","","","",""],n:["","","","","","",""]}));
caso("BOT-3","resultado antigo da Escala Fixa não é reapresentado para gravar sem indicar a data",async()=>{
 const t=await abrirBot("f",{"/app/job":{id:JOB,nome:"fixa",estado:"ok",dados:{semanas:semanas(4)}}},{"bot-job-fixa":JSON.stringify({id:JOB,kind:"fixa",estado:"finalizado"}),...fixaLs});
 const x=await t.txt();await t.fechar();assert(!/Aplicar na aba Editável/.test(x)||/\d{2}\/\d{2}/.test(x),"oferece gravar um resultado anterior, sem data")});
caso("BOT-4","Escala Fixa incompleta (3 semanas) vinda do bot é recusada",async()=>{
 const t=await abrirBot("f",{"/app/job":{id:JOB,nome:"fixa",estado:"ok",dados:{semanas:semanas(3)}}},{"bot-job-fixa":JSON.stringify({id:JOB,kind:"fixa",estado:"finalizado",startedAt:Date.parse(NOW)-60000}),...fixaLs});
 const x=await t.txt();await t.fechar();assert(!/Aplicar na aba Editável/.test(x),"aceita 3 semanas e oferece gravar")});
caso("BOT-5","texto do bot com mais de 8.000 caracteres é exibido ou gera aviso",async()=>{
 const t=await abrirBot("v",{"/app/texto/vagas":()=>({txt:"VAGAS "+"x".repeat(8100),ts:seg(),rodando:false})});
 await t.page.locator("#botp .xr button").click();await sleep(600);const x=await t.txt();await t.fechar();assert(/VAGAS |grande|longo/.test(x),"tela: "+x.replace(/\s+/g," ").slice(0,140))});
caso("BOT-6","cópia de ontem não afirma 'Nada pendente de hoje'",async()=>{
 const t=await abrirBot("c",{"/app/pendencias":{itens:[{id:1,rot:"HC",desc:"pendência nova"}]}},{"bc_/app/pendencias":JSON.stringify({ts:Date.parse(NOW)-864e5,j:{itens:[]}})});
 const x=await t.txt();await t.fechar();assert(!/Nada pendente de hoje/.test(x),"o bot tem 1 pendência; a tela afirma que não há nenhuma hoje")});
caso("BOT-7","erro 503 do bot pausa leitura sem fallback para Google direto",async()=>{
 const t=await abrir({semSync:true,ls:{"google-mode":"auto",bk:KEY,bu:BOT},state:{hook:(r,q,u,m,rep)=>{if(u.origin!==BOT)return false;if(u.pathname==="/ping")rep(r,{ok:true});else rep(r,{error:{message:"indisponível"}},503);return true}}});
 await sleep(1200);const n=t.s.calls.filter(c=>c.host==="www.googleapis.com").length,st=await t.page.locator("#stat").textContent(),bot=t.s.calls.filter(c=>c.host.endsWith("trycloudflare.com")&&c.path.startsWith("/calendar/")).length;await t.fechar();assert(bot>0,"a rota do bot precisa ser tentada");assert.equal(n,0,"sem fallback automático");assert(!/Sincronizado/.test(st),"falha não pode aparecer como sucesso")});
caso("BOT-8","aviso de sucesso não aparece em vermelho de erro",async()=>{
 const t=await abrirBot("t",{"/app/acao/link":{ok:true}});await t.page.locator("#botp .bx",{hasText:"Reenviar link"}).click();await sleep(300);
 const c=await t.page.locator("#__wm").evaluate(x=>[x.textContent,x.style.backgroundColor]);await t.fechar();assert.notEqual(c[1],"rgb(198, 40, 40)",c.join(" | "))});
caso("BOT-9","aparelho não aprovado recebe o fluxo de autorização e a chave não é descartada",async()=>{
 const t=await abrirBot("a",{"/app/aparelhos":[403,{error:{code:"aprovacao_necessaria",message:"novo aparelho"}}]});const x=await t.txt();await t.fechar();assert.match(x,/Autorizar este aparelho/)});
caso("BOT-10","envio de tarefa sem resposta não é repetido automaticamente",async()=>{
 let n=0;const t=await abrirBot("c",{"POST /app/conferir":()=>{n++;return [500,{}]},"/app/job":u=>u.searchParams.has("cap")?{job_protocol:1}:{id:u.searchParams.get("id"),nome:"conferir",estado:"rodando"}});
 await t.page.locator("#botp .bx",{hasText:"Conferir agora"}).click();await sleep(500);await t.page.clock.runFor(20000);await sleep(300);const x=await t.txt();await t.fechar();assert.equal(n,1);assert.match(x,/em andamento/)});
caso("BOT-11","vetor de referência da identidade da conferência permanece estável",async()=>{
 const c=visCtx([]);vm.runInContext(fnSrc("function vistoIdentidade(","function J(e,a)"),c);
 const id=c.vistoIdentidade({iCalUID:"uid-1@ficticio",updated:"2026-12-20T12:00:00.123Z",start:{dateTime:"2026-12-22T07:00:00-03:00"},end:{dateTime:"2026-12-22T19:00:00-03:00"},summary:"HC Campus",description:"P5 Urgência"});
 const h=await c.vistosHash(id);if(process.env.AUD_VETOR)console.log(JSON.stringify(id),h);assert.equal(h,"b2e590a3bbaf8899616b3bf1987b8e085fd2b4c5448c6e214ccc8d90123c9d00")});
// ---------- Controles: devem passar ----------
caso("CTL-1","edição e exclusão simples chegam ao Google uma única vez",async()=>{
 const t=await abrir({events:[ev("a","HC Campus","P1","2026-12-22T07:00","2026-12-22T19:00")]});await editar(t.page,"2026-12-22");await t.page.locator('#form textarea[placeholder^="Ex.: P5"]').fill("P2");await salvar(t.page);await sleep(600);
 const w=t.s.writes;await t.fechar();assert.equal(w.length,1);assert.equal(w[0].body.description,"P2")});
caso("CTL-2","título e observação com HTML são exibidos como texto",async()=>{
 const t=await abrir({events:[ev("a",'<img src=x onerror="window.__x=1">','<script>window.__x=1</script>',"2026-12-22T08:00","2026-12-22T09:00",{location:"javascript:alert(1)"})]});await abrirDia(t.page,"2026-12-22");await sleep(300);
 const r=await t.page.evaluate(()=>[window.__x,document.querySelectorAll("#sheet img,#sheet script,#sheet a[href^=javascript]").length]);await t.fechar();assert.deepEqual(r.map(x=>x??null),[null,0])});
caso("CTL-3","despesa que mudou na planilha gera conflito e não é sobrescrita",async()=>{
 const g=gastos(),t=await abrir({ls:finLs,sheets:{[FIN]:{title:"Gastos 2026",tabs:{"Gastos 01/12 - 31/12":g}}}});
 await t.page.locator("#sal button.gcat").first().click();await t.page.locator(".gmod input").first().fill("150");g[2][2]="777";
 await t.page.locator(".gmod .pri").click();await sleep(900);assert.equal(t.s.writes.length,0);await t.page.getByRole("button",{name:"Sincronizar agora",exact:true}).click();await t.page.waitForFunction(()=>/Conflito/.test(document.getElementById("sal").textContent));const w=t.s.writes.length,x=await t.page.locator("#sal").textContent();await t.fechar();assert.equal(w,0);assert.match(x,/Conflito/)});

// ---------- Login Google (v47): token só na sessão da aba ----------
const CHAVE="agenda-google-tab-v2",EV=()=>[ev("a","HC Campus","P1","2026-12-22T07:00","2026-12-22T19:00")];
const guardada=p=>p.evaluate(k=>sessionStorage.getItem(k),CHAVE);
const persistido=p=>p.evaluate(()=>Object.values(localStorage).join(" "));
const pronta=p=>p.evaluate(()=>window.__googleDirectReady());
const banner=p=>p.locator("#google-auth").isVisible();
async function aba(t,quando="2026-12-22T15:05:00Z",url=origin+"/app-agenda/"){const p=await t.ctx.newPage();p.setDefaultTimeout(6000);await p.clock.install({time:new Date(quando)});
 p.on("pageerror",e=>t.s.errors.push(e.message));p.on("console",m=>t.s.log.push(m.text()));p.on("dialog",d=>d.accept());await p.goto(url);return p}
async function sessao(o={}){const t=await abrir({events:EV(),...o,state:{log:[],...o.state}});t.page.on("console",m=>t.s.log.push(m.text()));return t}
for(const [w,h] of [[360,740],[390,844]])for(const tema of ["light","dark"]){const id=w+"-"+tema,tela={viewport:{width:w,height:h},tema};
 caso("LOG-1-"+id,"recarregar mantém a sessão; fechar e reabrir pede login e nada fica persistido",async()=>{const t=await sessao(tela);
  await t.page.reload();assert(await pronta(t.page),"sessão perdida ao recarregar");assert.equal(await banner(t.page),false);assert(!(await persistido(t.page)).includes("token-ficticio"));await t.page.close();
  const p=await aba(t);assert.equal(await pronta(p),false,"token não pode sobreviver ao fechamento");await p.locator("#sync").click();await p.locator("#google-auth button").waitFor();
  assert.equal(await p.evaluate(()=>window.__gis||0),0,"não abrir o login sozinho");assert.deepEqual(t.s.errors,[]);await t.fechar()});
 caso("LOG-2-"+id,"401 descarta o token, mostra Entrar de novo e não repete sozinho",async()=>{let recusar=false;const t=await sessao({...tela,state:{hook:(r,q,u,m,rep)=>recusar&&u.hostname==="www.googleapis.com"?(rep(r,{},401),true):false}});
  recusar=true;await t.page.locator("#sync").click();await t.page.getByRole("button",{name:"Entrar de novo"}).waitFor();const n=t.s.calls.length,g=await t.page.evaluate(()=>window.__gis||0);
  await t.page.clock.runFor(60000);await sleep(200);assert.equal(t.s.calls.filter(c=>c.host==="www.googleapis.com").length,t.s.calls.slice(0,n).filter(c=>c.host==="www.googleapis.com").length,"repetiu sozinho");
  assert.equal(await t.page.evaluate(()=>window.__gis||0),g);assert.equal(await guardada(t.page),null);
  const caixa=await t.page.locator("#google-auth button").boundingBox();assert(caixa.x>=0&&caixa.x+caixa.width<=w,"botão fora da tela");await t.fechar()});}
caso("LOG-3","token vencido é descartado e o login volta a ser pedido",async()=>{const t=await sessao();
 await t.page.clock.setSystemTime(new Date("2026-12-23T15:00:00Z"));await t.page.reload();assert.equal(await pronta(t.page),false);assert.equal(await guardada(t.page),null);await t.page.locator("#sync").click();await t.page.locator("#google-auth").waitFor();await t.fechar()});
caso("LOG-4","403 explica a permissão sem descartar o token nem abrir login",async()=>{let negar=false;const t=await sessao({state:{hook:(r,q,u,m,rep)=>negar&&u.hostname==="www.googleapis.com"?(rep(r,{},403),true):false}});
 negar=true;await t.page.locator("#sync").click();await sleep(800);assert(await pronta(t.page));assert(await guardada(t.page));assert.equal(await banner(t.page),false);await t.fechar()});
caso("LOG-5","falha de rede mantém sessão e compromisso na tela",async()=>{const t=await sessao();
 // o ajuste de largura da grade troca espaço comum por espaço fino: comparar o texto, não o tipo de espaço
 const dia=async()=>(await t.page.locator('#grid .dc[data-d="2026-12-22"]').innerText()).replace(/\s+/g," ");const antes=await dia();assert.match(antes,/HC/);
 t.s.online=false;await t.page.locator("#sync").click();await sleep(800);assert(await pronta(t.page));assert(await guardada(t.page));assert.equal(await banner(t.page),false);assert.equal(await dia(),antes);await t.fechar()});
caso("LOG-6","toque duplo gera um só pedido e o token não vai para log nem tela",async()=>{const t=await sessao({semSync:true,ls:{gt:null,gx:null}});await t.page.locator("#google-auth button").waitFor();
 await t.page.evaluate(()=>{const b=document.querySelector("#google-auth button");b.click();b.click()});await t.page.clock.runFor(100);await t.page.waitForFunction(()=>window.__googleDirectReady());
 assert.equal(await t.page.evaluate(()=>window.__gis),1);assert(!t.s.log.join(" ").includes("token-ficticio"));assert(!(await t.page.content()).includes("token-ficticio"));await t.fechar()});
caso("LOG-8","trocar o modo em outra aba larga a sessão antiga e preserva a fila",async()=>{const t=await sessao();const b=await aba(t);
 await t.page.evaluate(()=>localStorage.setItem("agenda-sheet-v2-teste:q:1","fila"));await b.evaluate(()=>{window.__googleMode("auto")});await t.page.waitForFunction(()=>!window.__googleDirectReady());
 assert.equal(await guardada(t.page),null);assert.equal(await t.page.evaluate(()=>localStorage.getItem("agenda-sheet-v2-teste:q:1")),"fila");await t.fechar()});
caso("LOG-11","aba nova não adota o token da aba aberta e a chave transitória é apagada",async()=>{const t=await sessao();
 await t.page.evaluate(()=>localStorage.setItem("agenda-google-sessao-v1",JSON.stringify({token:"token-antigo",until:Date.now()+100000,scope:"x",logout:""})));const b=await aba(t);
 assert.equal(await pronta(b),false);assert.equal(await guardada(b),null);assert.equal(await b.evaluate(()=>localStorage.getItem("agenda-google-sessao-v1")),null);assert(await pronta(t.page),"a primeira aba não muda");await t.fechar()});
caso("LOG-12","novo login em outra aba encerra o token da primeira",async()=>{const t=await sessao();const b=await aba(t);
 await b.locator("#sync").click();await b.locator("#google-auth button").click();await b.clock.runFor(100);await b.waitForFunction(()=>window.__googleDirectReady());
 await t.page.waitForFunction(()=>!window.__googleDirectReady());assert.equal(await guardada(t.page),null);assert(await pronta(b));assert(!(await persistido(b)).includes("token-ficticio"));
 await t.page.reload();assert.equal(await pronta(t.page),false);await t.fechar()});
caso("LOG-9","sair em outra aba apaga o token desta",async()=>{const t=await sessao();const b=await aba(t);
 const saiu=t.page.waitForEvent("load");await b.evaluate(()=>localStorage.setItem("agenda-logout-epoch","1"));await saiu;assert.equal(await pronta(t.page),false);assert.equal(await guardada(t.page),null);await t.fechar()});
caso("LOG-10","aviso de sessão vencida é atualizado ao entrar, sem sincronizar sozinho",async()=>{const t=await sessao({semSync:true,ls:{...finLs,gt:null,gx:null},sheets:{[FIN]:{title:"Gastos 2026",tabs:{"Gastos 01/12 - 31/12":gastos()}}}});
 const aviso=t.page.locator("#sal");await t.page.waitForFunction(()=>/precisam de revisão/.test(document.getElementById("sal").textContent));
 await t.page.locator("#google-auth button").click();await t.page.clock.runFor(100);await t.page.waitForFunction(()=>window.__googleDirectReady());
 const x=await aviso.textContent(),n=t.s.calls.filter(c=>c.host==="sheets.googleapis.com").length;await t.fechar();assert.doesNotMatch(x,/precisam de revisão/);assert.match(x,/Google conectado/);assert.equal(n,0)});
(async()=>{
 server=http.createServer((q,r)=>{const p=new URL(q.url,"http://x").pathname.replace("/app-agenda/","")||"index.html";if(!types[p]){r.writeHead(404);return r.end()}
  r.writeHead(200,{"Content-Type":types[p],"Cache-Control":"no-store"});r.end(fs.readFileSync(path.join(__dirname,p)))});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));origin="http://127.0.0.1:"+server.address().port;
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
 let bad=0,run=0;for(const c of cases){if(process.argv[2]&&!c.id.includes(process.argv[2]))continue;run++;
  try{await c.fn();console.log("passa  "+c.id+"  "+c.nome)}catch(e){bad++;console.log("FALHA  "+c.id+"  "+c.nome+"\n         "+String(e.message).split("\n").slice(0,8).join("\n         ").slice(0,1000))}}
 await browser.close();server.close();console.log("\n"+run+" casos: "+(run-bad)+" passam, "+bad+" falham");process.exitCode=bad?1:0;
})();
