"use strict";
// Cópia guardada da Agenda no HTML real, em abas de verdade do Chromium. Dados e contas fictícios; toda rede é interceptada.
const fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const HTML=fs.readFileSync(process.env.AGENDA_HTML||path.join(__dirname,"index.html"),"utf8").replace("function directReady()",()=>"window.__tg=function(x){return eval(x)};function directReady()").replace("var GPreNext=",()=>"window.__t=function(x){return eval(x)};var GPreNext="),URL0="https://agenda.test/";
const F="fixture-finance-00000000000000001",Y25="fixture-finance-2025-0000000000001",KEY="fake-key-only-for-test-0123456789",BOT="https://fixture-browser-test.trycloudflare.com";
const SC="https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/spreadsheets",CAB=["Sem mês informado","Total anual","Média dos meses","% do total"];
function resumo(v,muda){
 const f=Array.from({length:100},()=>Array(17).fill("")),t=v+",00";
 f[1]=["Categoria",...Array.from({length:12},(_,i)=>"C"+(i+1)),"Total da categoria","Média"];
 f[2]=["Mercado",t,...Array(11).fill(""),t,t];f[35]=["TOTAL GASTO",t,...Array(11).fill(""),t,t];
 f[39][0]="Gastos efetivos consolidados";f[40]=["Categoria",...Array.from({length:12},(_,i)=>"C"+(i+1)),...CAB];
 f[41][0]="Mercado";f[41][1]=f[41][14]=t;f[79][0]="TOTAL EFETIVO";f[79][1]=f[79][14]=t;
 if(muda)f.splice(0,f.length,...(muda(f)||f));return f
}
const K=(id,t)=>"agenda-sheet-v2-"+id+":tab:"+t,R="Resumo Gastos",espera=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,ruim=0;const T=(n,x,v)=>{x?ok++:ruim++;console.log(x?"PASSA":"FALHA",n,x?"":"| "+JSON.stringify(v)?.slice(0,300))};
(async()=>{
 const br=await chromium.launch();
 async function navegador(){
  const ctx=await br.newContext({viewport:{width:393,height:852},timezoneId:"America/Sao_Paulo",locale:"pt-BR"});
  await ctx.route("**/*",r=>{const u=r.request().url();if(/accounts\.google\.com\/gsi/.test(u))return r.fulfill({contentType:"text/javascript",body:"window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>setTimeout(()=>o.callback({access_token:'fake-login',expires_in:3599,scope:o.scope}),0)})}}}"});return u===URL0?r.fulfill({contentType:"text/html",body:HTML}):r.abort()});return ctx}
 // o: {conta, modo, id, le(aba) -> linhas | número de erro | Promise}
 async function aba(ctx,o){
  const p=await ctx.newPage();p.o=Object.assign({id:F,modo:"direct",conta:"A"},o);
  await p.addInitScript(([o,SC,KEY,BOT])=>{
   localStorage.setItem("google-mode",o.modo);localStorage.setItem("gid",o.id);if(o.semSessao)sessionStorage.setItem("saiu","1");localStorage.setItem("agenda-nav",JSON.stringify({p:"sal",fm:"res",t:Date.now()}));
   if(o.modo==="auto"){localStorage.setItem("bk",KEY);localStorage.setItem("bu",BOT)}
   else if(!sessionStorage.getItem("agenda-google-tab-v2")&&!sessionStorage.getItem("saiu"))sessionStorage.setItem("agenda-google-tab-v2",JSON.stringify({token:"fake-"+o.conta,until:Date.now()+3400000,scope:SC,logout:localStorage.getItem("agenda-logout-epoch")||""}));
   const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage&&window.__cheio&&/^agenda-sheet-v2-.*:(tab|salary)/.test(k))throw new DOMException("cheio","QuotaExceededError");return set.call(this,k,v)};
  },[{modo:p.o.modo,id:p.o.id,conta:p.o.conta,semSessao:p.o.semSessao},SC,KEY,BOT]);
  const cors={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"},json=(r,v,s=200)=>r.fulfill({status:s,headers:cors,contentType:"application/json",body:JSON.stringify(v)});
  await p.route(u=>/sheets\.googleapis\.com|trycloudflare/.test(u.host),async r=>{
   const u=new URL(r.request().url()),d=decodeURIComponent(u.pathname);if(r.request().method()==="OPTIONS")return r.fulfill({status:204,headers:cors});
   if(u.pathname==="/ping")return json(r,{ok:true});
   if(!/spreadsheets\//.test(d))return json(r,{},404);
   if(p.o.nega)return json(r,{error:{message:"denied",status:"PERMISSION_DENIED"}},403);
   if(!d.includes("/values/"))return json(r,{properties:{title:"Gastos 2026"},sheets:[{properties:{title:R}}]});
   const v=await p.o.le();return typeof v==="number"?json(r,{},v):json(r,{values:v})});
  p.erros=[];p.on("pageerror",e=>p.erros.push(String(e)));
  p.txt=()=>p.evaluate(()=>document.getElementById("sal").innerText);
  p.guardada=()=>p.evaluate(k=>{const x=JSON.parse(localStorage.getItem(k)||"null");return x&&x.f[2]&&x.f[2][1]},K(p.o.id,R));
  p.tem=async(re,ms=4000)=>{for(let i=0;i<ms/50;i++){if(re.test(await p.txt()))return true;await espera(50)}return false};
  p.login=async()=>{await p.waitForFunction(()=>window.google&&google.accounts);await p.evaluate(()=>__tg("startGoogleAuth()"));await p.waitForFunction(()=>__googleDirectReady())};
  p.vence=()=>p.evaluate(()=>{__tg("tx=1");sessionStorage.setItem("saiu","1");__t("GS.stale=1;GS.err='';Re()")});
  p.rele=()=>p.evaluate(()=>__t("GS.stale=1;Re()"));
  await p.goto(URL0);return p}

 {// 1. ordem entre abas
  const c=await navegador();let solta,pediu=0,trava=new Promise(r=>solta=r);const a=await aba(c,{le:()=>{pediu=1;return trava.then(()=>resumo(111))}});while(!pediu)await espera(20);
  const n=await aba(c,{le:()=>resumo(222)});T("aba nova lê e guarda",await n.tem(/222,00/)&&await n.guardada()==="222,00");
  solta();T("resposta atrasada não troca a cópia mais nova",(await espera(600),await n.guardada())==="222,00",await n.guardada());
  T("e a aba atrasada mostra a mais nova",await a.tem(/222,00/)&&!/111,00/.test(await a.txt()),await a.txt());
  a.o.le=()=>resumo(333);await a.rele();T("leitura pedida depois vale normalmente",await a.tem(/333,00/)&&await a.guardada()==="333,00");
  // igual ao guardado também marca a ordem
  pediu=0;trava=new Promise(r=>solta=r);n.o.le=()=>{pediu=1;return trava.then(()=>resumo(444))};await n.rele();while(!pediu)await espera(20);await espera(20);await a.rele();await espera(400);solta();await espera(600);
  T("leitura igual e mais nova também barra a atrasada",await a.guardada()==="333,00",await a.guardada());
  T("sem erro na página",!a.erros.length&&!n.erros.length,a.erros.concat(n.erros));
  await a.evaluate(k=>{const x=JSON.parse(localStorage.getItem(k));x.at=x.s=Date.now()+9e9;localStorage.setItem(k,JSON.stringify(x))},K(F,R));a.o.le=()=>resumo(555);await a.rele();T("relógio errado não prende a cópia",await a.tem(/555,00/)&&await a.guardada()==="555,00");await c.close()}

 {// 2. gravação confirmada
  const c=await navegador(),a=await aba(c,{le:()=>resumo(111)});await a.tem(/111,00/);
  const AV=/não foi guardada neste aparelho/;a.o.le=()=>resumo(222);await a.evaluate(()=>{window.__cheio=1});await a.rele();
  T("sem espaço: mostra o valor novo e avisa na tela",await a.tem(/222,00/)&&await a.tem(AV),await a.txt());T("sem espaço: a anterior fica inteira",await a.guardada()==="111,00");
  T("não marca como guardada",await a.evaluate(k=>{const t=JSON.parse(localStorage.getItem(k));return !(__t("GConfirmedAt")[k]>t.at)&&!__t("GPreNext")[k]},K(F,R)));
  await a.evaluate(()=>__t("Re()"));T("aviso continua ao redesenhar",AV.test(await a.txt()));
  await a.evaluate(()=>{window.__cheio=0});await a.rele();await espera(500);T("leitura igual guarda de novo e tira o aviso",await a.guardada()==="222,00"&&!AV.test(await a.txt()),await a.txt());await c.close()}

 {// 3. parcial
  const c=await navegador(),a=await aba(c,{le:()=>resumo(111)});await a.tem(/111,00/);const AV=/incompleto ou com erro/;
  for(const [n,m] of [["#REF! no total da categoria",f=>{f[41][14]="#REF!"}],["#REF! no mês do total",f=>{f[79][1]="#REF!"}],["categoria sumida com total antigo",f=>{f[41]=Array(17).fill("")}],["cortado em 39 linhas",f=>f.slice(0,39)]]){
   a.o.le=()=>resumo(222,m);await a.rele();const av=await a.tem(AV);T(n+": fica a conferida, com aviso",av&&/111,00/.test(await a.txt())&&!/222,00/.test(await a.txt())&&await a.guardada()==="111,00",await a.txt())}
  await a.reload();T("recarregar mantém a conferida",await a.tem(/111,00/)&&await a.guardada()==="111,00");
  a.o.le=()=>resumo(333);await a.rele();T("planilha corrigida troca e tira o aviso",await a.tem(/333,00/)&&(await espera(200),!AV.test(await a.txt())),await a.txt());await c.close();
  for(const [n,m,re] of [["#REF! no mês do total",f=>{f[79][1]="#REF!"},/não pôde ser confirmado/],["cortado em 39 linhas",f=>f.slice(0,39),/não trouxe o consolidado/],["cortado em 20 linhas",f=>f.slice(0,20),/sem a linha de total/],["#REF! na tabela principal",f=>{f[2][1]="#REF!";return f.slice(0,39)},/erro de fórmula na planilha em: Mercado/]]){
   const d=await navegador(),p=await aba(d,{le:()=>resumo(222,m)});T("primeira leitura, "+n+": avisa",await p.tem(re),await p.txt());
   const t=await p.txt();T("primeira leitura, "+n+": "+(/39/.test(n)?"total só da tabela principal":"sem total nem média"),/39/.test(n)?/Total gasto/.test(t):!/Total gasto|Média mensal/.test(t),t);
   p.o.le=()=>503;await p.reload();T("primeira leitura, "+n+": aviso também na cópia, com a rede falhando",await p.tem(/Cópia salva/)&&/não pôde ser confirmado|não confirma|sem a linha de total|erro de fórmula/.test(await p.txt()),await p.txt());await d.close()}}

 {// 4. outra conta, fila e 2025
  const c=await navegador(),a=await aba(c,{le:()=>resumo(111)});await a.tem(/111,00/);
  await a.evaluate(([F,R])=>__t("GEnq")(F,[{tab:R,r:2,c:1,val:"987654",old:"111,00"}]),[F,R]);const fila=()=>a.evaluate(F=>JSON.stringify(__t("GRecords")(F)),F),f0=await fila();await a.close();
  const q=await aba(c,{conta:"B",nega:1,le:()=>resumo(999)});T("conta recusada pelo Google não vê a cópia da outra",await q.tem(/sem permissão/)&&!/111,00/.test(await q.txt()),await q.txt());
  T("nem o conteúdo da fila, só que ela existe",/operação\(ões\) guardadas/.test(await q.txt())&&!/987654|Ver alterações/.test(await q.txt()),await q.txt());
  T("a cópia e a fila continuam no aparelho",await q.guardada()==="111,00"&&await q.evaluate(F=>JSON.stringify(__t("GRecords")(F)),F)===f0);
  await q.reload();await q.tem(/sem permissão/);T("recarregar a aba recusada não mostra a cópia",!/111,00/.test(await q.txt()));await q.close();
  const v=await aba(c,{le:()=>503});T("a conta dona volta a ver cópia e fila, mesmo com falha de rede",await v.tem(/111,00/)&&await v.tem(/Ver alterações/),await v.txt());await c.close();
  const e=await navegador(),d=await aba(e,{id:Y25,le:()=>resumo(777)});await d.tem(/777,00/);await d.close();
  const u=await aba(e,{id:Y25,modo:"auto",nega:1,le:()=>resumo(1)});await espera(800);T("2025 lida no Google direto segue visível no automático, com o bot recusado",await u.tem(/777,00/),await u.txt());
  T("sem erro na página",!u.erros.length&&!d.erros.length,u.erros);await e.close()}

 {// 5. duas contas: antes, durante e depois da recusa, sessão vencida, aba nova, bot e Escala Fixa
  const VE=/111,00|987654|Ver alterações/,corpo=p=>p.evaluate(()=>document.body.innerText),c=await navegador(),X="fixture-fixed-0000000000000000001",FX=/Semana 1|Ver alterações guardadas/;
  const fx=Array.from({length:80},()=>[]);for(const [i,t,hosp] of [[0,"ESCALA FIXA","HC"],[12,"SINAPSE","BP"]]){fx[i]=[t];for(let k=0;k<4;k++){fx[i+2+2*k]=["Sem "+(k+1),"MT",hosp];fx[i+3+2*k]=["","N","","SC"]}}fx[79]=Array(10).fill("").concat("ESCALA_FIXA_PESSOAL_V1");
  const a=await aba(c,{le:()=>resumo(111)});await a.tem(/111,00/);
  await a.evaluate(([F,R,X,fx])=>{__t("GEnq")(F,[{tab:R,r:2,c:1,val:"987654",old:"111,00"}]);localStorage.setItem("fx-workbook-v2",X);localStorage.setItem("agenda-fx-src-v1:"+X,JSON.stringify({id:X,grid:{f:fx,r:fx},title:"Escala"}));__t("GEnq")(X,[{tab:"Escala Fixa",r:2,c:2,val:"SC",old:"HC"}])},[F,R,X,fx]);
  const filas=p=>p.evaluate(()=>JSON.stringify(Object.keys(localStorage).filter(k=>/:q:|fx-src|:tab:/.test(k)).sort().map(k=>[k,localStorage.getItem(k)]))),f0=await filas(a);await a.close();
  const q=await aba(c,{semSessao:1,le:()=>resumo(999)});T("sem login e sem recusa anterior: a cópia abre como hoje",await q.tem(/111,00/)&&await q.tem(/Ver alterações/),await q.txt());
  await q.evaluate(()=>__t("GQueueView(GID())"));const antes=await corpo(q);let solta,trava=new Promise(r=>solta=r);
  await q.unroute(u=>true).catch(()=>{});await q.route(/sheets\.googleapis\.com/,async r=>{await trava;return r.request().method()==="OPTIONS"?r.fulfill({status:204,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"*"}}):r.fulfill({status:403,headers:{"access-control-allow-origin":"*"},contentType:"application/json",body:"{}"})});
  await q.login();T("entrou outra conta: janela aberta da fila fecha na hora",/987654/.test(antes)&&!/987654/.test(await corpo(q)),(await corpo(q)).slice(0,300));
  await espera(300);T("enquanto o Google confere: nem cópia nem fila",!VE.test(await q.txt()),await q.txt());await q.evaluate(()=>__t("GQueueView(GID())"));T("a fila não abre enquanto confere",!/987654/.test(await corpo(q)));
  await q.evaluate(()=>__t("b.page='fx';P()"));T("Escala Fixa também não aparece",!FX.test(await q.evaluate(()=>document.getElementById("fx").innerText)),await q.evaluate(()=>document.getElementById("fx").innerText));await q.evaluate(()=>__t("b.page='sal';P()"));
  solta();T("recusada: nem cópia nem fila",await q.tem(/sem permissão/)&&!VE.test(await q.txt()),await q.txt());
  await q.vence();await espera(300);T("sessão recusada vence: continua fechado",!VE.test(await q.txt()),await q.txt());
  await q.evaluate(()=>sessionStorage.removeItem("agenda-google-tab-v2"));await q.reload();await espera(500);T("recarregar depois de vencer: continua fechado",!VE.test(await q.txt()),await q.txt());await q.context().setOffline(true);await q.evaluate(()=>__t("Re()"));T("e sem internet também",!VE.test(await q.txt()));await q.context().setOffline(false);await q.close();
  const n=await aba(c,{semSessao:1,le:()=>resumo(111)});await espera(400);T("aba nova sem login depois da recusa: continua fechado",!VE.test(await n.txt()),await n.txt());T("nada foi apagado",await filas(n)===f0);
  n.o.le=()=>503;await n.login();T("conta com acesso confirmada, mesmo com falha de leitura: cópia e fila voltam",await n.tem(/111,00/)&&await n.tem(/Ver alterações/),await n.txt());
  await n.evaluate(()=>__t("b.page='fx';P()"));let fxok=false;for(let i=0;i<60&&!fxok;i++){fxok=FX.test(await n.evaluate(()=>document.getElementById("fx").innerText));await espera(50)}T("Escala Fixa volta com a conta confirmada, mesmo com fila",fxok&&await filas(n)===f0,await n.evaluate(()=>document.getElementById("fx").innerText));await n.evaluate(()=>__t("b.page='sal';P()"));
  await n.vence();await espera(300);T("sessão da conta dona vence: a cópia dela segue visível",/111,00/.test(await n.txt()),await n.txt());await n.close();
  const k=await aba(c,{semSessao:1,le:()=>503});T("aba nova da dona, sem login: cópia visível de novo",await k.tem(/111,00/),await k.txt());await k.close();
  const z=await aba(c,{modo:"auto",nega:1,le:()=>1});T("no automático, a cópia não depende de conta",await z.tem(/111,00/),await z.txt());T("sem erro na página",![q,n,k,z].some(p=>p.erros.length),[q,n,k,z].map(p=>p.erros));await c.close();
  // perde o acesso com a janela aberta
  const e=await navegador(),d=await aba(e,{le:()=>resumo(111)});await d.tem(/111,00/);await d.evaluate(([F,R])=>{__t("GEnq")(F,[{tab:R,r:2,c:1,val:"987654",old:"111,00"}]);__t("GQueueView(GID())")},[F,R]);d.o.nega=1;const ab=await corpo(d);await d.rele();await d.tem(/sem permissão/);T("recusa com a janela aberta: fecha a janela e a cópia",/987654/.test(ab)&&!/987654|111,00/.test(await corpo(d)),(await corpo(d)).slice(0,300));await e.close()}
 {// 6. botão "Atualizar resumo" da V53 junto com a ordem entre abas, a gravação confirmada e a fila
  const c=await navegador(),p=await aba(c,{modo:"auto",le:()=>resumo(111)});await p.tem(/111,00/);let envios=0;p.on("request",r=>{if(/spreadsheets/.test(r.url())&&!["GET","OPTIONS"].includes(r.method()))envios++});
  const botao=p.locator("[data-retry-summary]"),falha=async()=>{p.o.le=()=>503;await p.evaluate(()=>__t("GS.stale=1;GEns(true)"));for(let i=0;i<80&&!await botao.count();i++)await espera(50);return await botao.count()===1};
  T("leitura falhou: aparece Atualizar resumo com a cópia",await falha()&&/111,00/.test(await p.txt()),await p.txt());
  // outra aba já guardou leitura mais nova enquanto a do botão está no ar
  let solta,pediu=0,trava=new Promise(r=>solta=r);p.o.le=()=>{pediu=1;return trava.then(()=>resumo(222))};await p.waitForFunction(()=>{const b=document.querySelector("[data-retry-summary]");return b&&!b.disabled},null,{timeout:40000});await botao.click();for(let i=0;i<80&&!pediu;i++)await espera(50);
  const n=await aba(c,{modo:"auto",le:()=>resumo(333)});await n.evaluate(()=>__t("GS.stale=1;GEns(true)"));await n.tem(/333,00/);const g=await n.guardada();solta();await espera(700);
  T("resposta atrasada do botão não troca a cópia mais nova",pediu===1&&g==="333,00"&&await p.guardada()==="333,00"&&await p.tem(/333,00/),[pediu,g,await p.guardada()]);await n.close();
  // a fila entra só agora: no automático, abrir outra aba já tenta enviar sozinha, como na V53
  await p.evaluate(([F,R])=>__t("GEnq")(F,[{tab:R,r:5,c:1,val:"987654",old:""}]),[F,R]);const fila=()=>p.evaluate(()=>JSON.stringify(Object.keys(localStorage).filter(k=>/:q:/.test(k)).map(k=>[k,localStorage.getItem(k)]))),f0=await fila();
  await falha();await p.evaluate(()=>{window.__cheio=1});p.o.le=()=>resumo(444);await p.waitForFunction(()=>{const b=document.querySelector("[data-retry-summary]");return b&&!b.disabled},null,{timeout:40000});await botao.click();
  T("botão sem espaço no aparelho: mostra o novo, avisa e mantém a anterior",await p.tem(/444,00/)&&await p.tem(/não foi guardada neste aparelho/)&&await p.guardada()==="333,00",await p.txt());
  T("o botão não envia nem muda a fila",envios===0&&await fila()===f0,envios);T("sem erro na página",!p.erros.length&&!n.erros.length,p.erros);await c.close()}
 console.log(ok+" passam, "+ruim+" falham");await br.close();process.exit(ruim?1:0)
})().catch(e=>{console.error(e);process.exit(2)});
