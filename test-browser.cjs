"use strict";
// Testa o HTML real em Chromium, em uma origem localhost e com serviços fictícios.
// Nunca usa os dados, tokens, links de túnel ou contas reais.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");
const hashFixture=v=>require("node:crypto").createHash("sha256").update(JSON.stringify(v)).digest("hex");
const finance="fixture-finance-00000000000000001",fixed="fixture-fixed-0000000000000000001",past="Gastos 01/11 - 30/11",current="Gastos 01/12 - 31/12",baseTitle="Gastos 2026";
const staticRoot=process.env.AGENDA_TEST_DIR?path.resolve(process.env.AGENDA_TEST_DIR):__dirname;
const fakeToken="fake-oauth-token-for-test",fakeKey="fake-key-only-for-test-0123456789";
const tunnel="https://fixture-browser-test.trycloudflare.com";
const files={"index.html":"text/html; charset=utf-8","version.json":"application/json","sw.js":"text/javascript","manifest.webmanifest":"application/manifest+json","icon-192.png":"image/png","icon-512.png":"image/png"};
const months=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
function salary(){
 const r=Array.from({length:613},()=>[]);
 r[318]=["","","","","","SALARIO_ANUAL_V1"];
 for(let i=0;i<14;i++){
   const n=319+21*i; r[n]=["Mês - "+months[i%12]+" "+(i<12?2026:2027),"","","","",i<12?"Projeção":"Prévia pela agenda"];
   // Cada competência tem valores próprios para detectar regressões de seleção.
   const bruto=2000+i*100,liquido=1800+i*100,receber=liquido+50,fmt=x=>x+",00";
   r[n+1]=["Total",fmt(bruto),"",fmt(receber),fmt(liquido)];r[n+2]=["Instituição","Qtd","Valor"];
   r[n+3]=["HC Campus",String(i+1),fmt(bruto)];r[n+4]=["Total Plantões",String(i+1),fmt(bruto)];
   r[n+5]=["Líquido","",fmt(liquido)];
 }
 return r
}
function fixedGrid(){
 const r=Array.from({length:80},()=>[]);
 for(const [start,title,hospital] of [[0,"ESCALA FIXA","HC"],[12,"SINAPSE","BP"]]){
  r[start]=[title];
  for(let i=0;i<4;i++){let n=start+2+2*i;r[n]=["Sem "+(i+1),"MT",hospital];r[n+1]=["","N","","SC"]}
 }
 r[79]=Array(10).fill("").concat("ESCALA_FIXA_PESSOAL_V1");return r
}
const gridFinance=Array.from({length:35},()=>[]);
gridFinance[0]=["Categoria","Total","Cartão","","","","Restante","","Salário do mês"];
gridFinance[1]=["","",100,"","","","R$ 900,00","","R$ 1000,00"];
gridFinance[2]=["Alimentação","100,00","100,00"];
gridFinance[5][8]="trabalho";gridFinance[6][8]="100";
gridFinance[7][8]="previsão gastos";gridFinance[8][8]="200";

const summary=[["Categoria","01/11 - 30/11","01/12 - 31/12","Total da categoria","Média"],["Alimentação","100,00","200,00","300,00","150,00"],["TOTAL GASTO","100,00","200,00","300,00","150,00"]];
gridFinance[0][13]="Despesas efetivas fora da tabela principal";
for(const [j,x] of ["Categoria","Descrição","Valor","Origem"].entries())gridFinance[1][13+j]=x;
for(const [j,x] of ["Saúde","Pagamento fictício","40,00","Reserva"].entries())gridFinance[2][13+j]=x;
gridFinance[39]=[];gridFinance[39][13]="TOTAL FORA DA TABELA";gridFinance[39][15]="40,00";gridFinance[40]=[];gridFinance[40][13]="TOTAL EFETIVO DO CICLO";gridFinance[40][15]="140,00";
const pastFinance=structuredClone(gridFinance);
pastFinance[1][6]="R$ 800,00";pastFinance[2][13]="Carro";pastFinance[2][14]="Pagamento de teste anterior";pastFinance[2][15]="25,00";pastFinance[2][16]="Reserva · L11";pastFinance[39][15]="25,00";pastFinance[40][15]="125,00";

summary[39]=["Gastos efetivos consolidados"];
summary[40]=["Categoria",...Array.from({length:12},(_,i)=>"Ciclo "+(i+1)),"Sem mês informado","Total anual","Média dos meses","% do total"];
function efetivo(r,name,period,undated,total){
 summary[r]=[name,period];summary[r][13]=undated;summary[r][14]=total;
}
efetivo(41,"Mercado","300,00","0","300,00");
efetivo(78,"FIES","","40,00","40,00");
efetivo(79,"TOTAL EFETIVO","300,00","40,00","340,00");
efetivo(81,"Carro no consolidado","","","20,00");
efetivo(82,"Carro na conferência pessoal (referência)","","","30,00");
efetivo(83,"Diferença de escopo (consolidado − conferência)","","","-10,00");
const shift={id:"test-shift",iCalUID:"fixture-only@invalid",updated:"2026-12-20T12:00:00.123Z",status:"confirmed",summary:"HC Campus",description:"P3",start:{dateTime:"2026-12-22T07:00:00-03:00"},end:{dateTime:"2026-12-22T19:00:00-03:00"},colorId:"11"};
function serve(){return new Promise(resolve=>{
 const server=http.createServer((req,res)=>{
   const pn=new URL(req.url,"http://localhost").pathname;
   const name=pn==="/app-agenda/"?"index.html":pn.startsWith("/app-agenda/")?pn.slice("/app-agenda/".length):"";
   if(!Object.hasOwn(files,name)||!fs.existsSync(path.join(staticRoot,name))){res.writeHead(404);res.end();return}
   res.writeHead(200,{"Content-Type":files[name],"Cache-Control":"no-store"});res.end(fs.readFileSync(path.join(staticRoot,name)))
 });server.listen(0,"127.0.0.1",()=>resolve(server))
})}
async function run(){
 const server=await serve(),origin="http://127.0.0.1:"+server.address().port,url=origin+"/app-agenda/";
 let browser;try{
  browser=await chromium.launch({headless:true});
  const ctx=await browser.newContext({viewport:{width:Number(process.env.AGENDA_TEST_WIDTH||393),height:852},isMobile:true,hasTouch:true,timezoneId:"America/Sao_Paulo",locale:"pt-BR"});
  let holKind="legacy";let calls=[],unexpected=[],errors=[],offline=false,healthModern=true,healthFail=false,calendarMode="normal",financeReadFail=false,central={"fichas_mes":{txt:"Cópia central fictícia de fichas",ts:Math.floor(Date.parse("2026-12-22T11:00:00Z")/1000),origem:"bot"}};
  central.fixas={txt:require("./test-vagas-fixas-fixture.cjs").fixture,ts:Math.floor(Date.parse("2026-12-22T11:00:00Z")/1000),origem:"bot"};
  const cors={"access-control-allow-origin":"*","access-control-allow-methods":"GET,POST,OPTIONS,PUT,PATCH,DELETE","access-control-allow-headers":"*"};
  const reply=(route,value,status=200)=>route.fulfill({status,contentType:"application/json",headers:cors,body:JSON.stringify(value)});
  await ctx.route("**/*",async route=>{
   const req=route.request(),u=new URL(req.url()),method=req.method();
   if(u.origin===origin)return offline?route.abort("internetdisconnected"):route.continue();
   // Toda requisição externa é interceptada: nenhuma conta de verdade.
   if(method==="OPTIONS")return route.fulfill({status:204,headers:cors});
   calls.push({origin:u.origin,path:u.pathname,method});
   if(offline)return route.abort("internetdisconnected");
   if(u.hostname==="accounts.google.com"&&u.pathname==="/gsi/client")return route.fulfill({contentType:"text/javascript",body:`window.google={accounts:{oauth2:{initTokenClient:(o)=>({requestAccessToken:()=>setTimeout(()=>{if(window.__fixtureDenyGoogle){window.__fixtureDenyGoogle=false;o.error_callback({type:"popup_closed"});window.__fixtureAuthDenied=true;}else{o.callback({access_token:"${fakeToken}",scope:o.scope,expires_in:3600})}},0)})}}};`});
   if(method==="GET"&&u.hostname==="www.googleapis.com"&&u.pathname.includes("/calendar/v3/calendars/")){
     assert.equal(req.headers().authorization,"Bearer "+fakeToken);
     if(calendarMode!=="normal"&&u.pathname.includes("/primary/events")){
       if(u.searchParams.get("pageToken")==="fixture-second")return calendarMode==="partial"?reply(route,{error:{message:"Erro simulado durante a página 2"}},503):reply(route,{items:[{...shift,id:"fixture-replacement",description:"P9"}]});
       return reply(route,{items:[],nextPageToken:"fixture-second"});
     }
     return reply(route,{items:u.pathname.includes("/primary/events")?[shift]:[]});
   }
   if(method==="GET"&&u.hostname==="sheets.googleapis.com"){
     assert.equal(req.headers().authorization,"Bearer "+fakeToken);
     let dec=decodeURIComponent(u.pathname),id=dec.split("/")[3];
     if(![finance,fixed].includes(id)){unexpected.push(dec);return reply(route,{},403)}
     if(!dec.includes("/values/"))return reply(route,{properties:{title:id===fixed?"Escala Fixa":baseTitle},sheets:(id===fixed?["Escala Fixa"]:["Salário","Resumo Gastos",past,current,"Gastos Padrão"]).map(title=>({properties:{title}}))});
     const tab=(/\/values\/'([^']+)'!/.exec(dec)||[])[1];
     if(financeReadFail&&id===finance&&tab===past)return reply(route,{error:{message:"Falha de leitura simulada da aba de novembro"}},503);
     const values=tab==="Escala Fixa"?fixedGrid():tab==="Salário"?salary():tab==="Resumo Gastos"?summary:tab===past?pastFinance:gridFinance;
     return reply(route,{range:tab,values});
   }
   if(u.pathname==="/ping"&&method==="GET"&&[tunnel,"http://localhost:8765","http://127.0.0.1:8765"].includes(u.origin))
    return req.headers()["x-key"]===fakeKey?reply(route,{ok:true}):reply(route,{},401);
   if(u.origin===tunnel&&u.pathname==="/app/textos-cache"){
    assert.equal(req.headers()["x-key"],fakeKey);
    if(method==="POST"){
     const input=req.postDataJSON().itens;assert(!Object.keys(input).some(k=>k.startsWith("fichas_")),"dados clínicos não podem retornar ao cache compartilhado");
     for(const [k,r] of Object.entries(input))if(!central[k]||(central[k].origem==="aparelho"&&r.ts>central[k].ts))central[k]={...r,origem:"aparelho"};
    }
    return reply(route,{versao:1,itens:central});
   }
   if(u.origin===tunnel&&method==="GET"){
    assert.equal(req.headers()["x-key"],fakeKey);
    if(u.pathname==="/app/texto/vagas"&&u.searchParams.get("f")==="1"){
      central.vagas={txt:"Consulta de teste concluída",ts:Math.floor(Date.parse("2026-12-22T12:00:00Z")/1000),origem:"bot"};return reply(route,{...central.vagas,rodando:false});
    }
    if(u.pathname==="/app/aparelhos")return reply(route,{itens:[{id:req.headers()["x-dev"],nome:"Aparelho de teste",tipo:"Android",via:"local",visto:1766404800,eu:true,bloqueado:false}]});
    if(u.pathname==="/app/saude"){
     if(healthFail)return reply(route,{error:{message:"Teste indisponível"}},500);
     const s={processos:{bot:true,servidor:true,tunel:true},livre_mb:1000,agora:1766404800,inicio_servidor:1766404800,arquivos:{}};
     if(healthModern)s.rotinas={versao:1,cron:"ok",verificado:1766404800,itens:[
      {nome:"Salario",estado:"codigo_zero",codigo:0,fim:1766404750,duracao_s:123},
      {nome:"Conferir escala",estado:"incompleta",codigo:0,fim:1766404749,duracao_s:45},
      {nome:"Backup",estado:"erro",codigo:1,fim:1766404748,duracao_s:null},
      {nome:"Pulso",estado:"sem_registro",codigo:null,fim:null,duracao_s:null},
      {nome:"Sincronizar",estado:"nao_executada",codigo:75,fim:1766404700,duracao_s:null}
     ]};
     return reply(route,s);
    }
    if(u.pathname==="/app/holerite-comparacao")return reply(route,require("./test-holerite-fixture.cjs")(holKind,u.searchParams.get("competencia")));
    if(u.pathname==="/app/hoje")return reply(route,{mostrar:false});
    if(u.pathname.startsWith("/app/texto/"))return reply(route,{txt:"Dados sintéticos do bot",ts:1766404800,rodando:false});
    if(u.pathname.startsWith("/app/"))return reply(route,{itens:[]});
   }
   unexpected.push(method+" "+u.hostname+u.pathname);return route.abort("blockedbyclient");
  });
  const fixtureWhen=Date.parse("2026-12-22T11:00:00Z")/1000;
  const fixtureIdentity=[shift.iCalUID,Math.floor(Date.parse(shift.updated)/1000),new Date(shift.start.dateTime).toISOString(),new Date(shift.end.dateTime).toISOString(),shift.summary,shift.description];
  const vistosFixture={scope:hashFixture([fakeKey,tunnel,"a".repeat(32)]),data:{quando:fixtureWhen,expira:fixtureWhen+100800,itens:{[hashFixture(fixtureIdentity)]:"ambos"}}};
  await ctx.addInitScript(({finance,fixed,fakeKey,tunnel,vistosFixture})=>{
   if(location.protocol!=="http:"||localStorage.getItem("fixture-init"))return;
   localStorage.setItem("fixture-init","1");localStorage.setItem("google-mode","direct");
   localStorage.setItem("gid",finance);localStorage.setItem("gl",JSON.stringify([{id:finance,n:"Gastos 2026"}]));
   localStorage.setItem("fx-workbook-v2",fixed);localStorage.setItem("fid",fixed);
   localStorage.setItem("bk",fakeKey);localStorage.setItem("bu",tunnel);
   localStorage.setItem("dv","a".repeat(32));
   localStorage.setItem("agenda-vistos-v2",JSON.stringify(vistosFixture));
   localStorage.setItem("bx_vagas",JSON.stringify({txt:"Cópia local fictícia de vagas",ts:Math.floor(Date.parse("2026-12-22T10:00:00Z")/1000)}));
  },{finance,fixed,fakeKey,tunnel,vistosFixture});
  const page=await ctx.newPage();page.setDefaultTimeout(12000);page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error"&&/ReferenceError|TypeError|SyntaxError/.test(m.text()))errors.push(m.text())});
  await page.clock.setFixedTime(new Date("2026-12-22T12:00:00Z"));await page.goto(url);
  const nav=(s)=>page.locator("#nav").getByRole("button",{name:s,exact:true});
  const tab=(s)=>page.locator("#sal .gseg").getByRole("button",{name:s,exact:true});
  const visible=(sel)=>page.locator(sel).first().waitFor({state:"visible",timeout:10000});
  const active=async(s)=>assert.equal(await page.locator("#sal .gseg .on").textContent(),s);
  const noErr=()=>assert.deepEqual(errors,[]);
  // Fechar o popup de OAuth não autentica, não consulta dados e permite tentar de novo.
  await page.getByRole("button",{name:"Entrar com Google"}).waitFor({state:"visible"});
  await page.evaluate(()=>{window.__fixtureDenyGoogle=true});
  await page.getByRole("button",{name:"Entrar com Google"}).click();
  await page.waitForFunction(()=>window.__fixtureAuthDenied===true);
  await page.waitForFunction(()=>!document.getElementById("sync").classList.contains("spin"));
  assert.equal(await page.evaluate(()=>localStorage.getItem("gt")),null);
  assert(!calls.some(x=>x.path.includes("/calendar/")||x.origin==="https://sheets.googleapis.com"),"denial must not reach provider");
  await page.getByRole("button",{name:"Entrar com Google"}).click();
  await page.waitForFunction(()=>window.__googleDirectReady());
  assert.equal(await page.evaluate(()=>localStorage.getItem("gt")),null);
  assert(await page.evaluate(()=>!!localStorage.getItem("agenda-google-sessao-v1")));
  await page.locator("#sync").click();
  await page.waitForFunction(()=>document.querySelector("#stat").textContent.includes("Sincronizado"),null,{timeout:15000});
  assert(calls.some(x=>x.path.includes("/calendar/"))); assert(!calls.some(x=>x.origin===tunnel));
  const calendarCalls=()=>calls.filter(x=>x.path.includes("/calendar/")).length;
  const previousCalendarCalls=calendarCalls();
  await page.clock.setFixedTime(new Date("2026-12-22T12:03:00Z"));
  await page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  await page.waitForTimeout(125);
  assert.equal(calendarCalls(),previousCalendarCalls,"voltar ao app em até cinco minutos não repete a consulta");
  await page.locator("#sync").click();
  await page.waitForFunction(()=>document.querySelector("#stat").textContent.includes("Sincronizado"),null,{timeout:15000});
  assert(calendarCalls()>previousCalendarCalls,"atualização explícita consulta mesmo dentro da janela");
  // Uma falha após o primeiro lote não apaga o calendário conhecido; uma
  // nova resposta integral pode substituir um plantão que saiu da agenda.
  await nav("Agenda").dblclick();await visible("#grid");
  const shiftsInMonth=async()=>(await page.locator('#grid .dc[data-d="2026-12-22"] .month-chip').allTextContents()).map(x=>x.replace(/\s+/g," ").trim());
  await page.waitForFunction(()=>document.querySelectorAll('#grid .dc[data-d="2026-12-22"] .month-chip').length>0);
  const beforePageFailure=await shiftsInMonth();
  assert(beforePageFailure.join(" ").includes("P3"));
  // Verifica o caminho real Google -> evento -> observação, sem contaminar a agenda.
  await page.locator('#grid .dc[data-d="2026-12-22"]').click();
  await page.locator("#sheet .obs-visto").waitFor({state:"visible"});
  assert.match(await page.locator("#sheet .ds").first().textContent(),/P3 · ✓✓ Planilha e Sinapse conferidos/);
  assert.equal(await page.locator("#grid .month-visto").count(),0);
  await page.locator("#ovs").click({position:{x:10,y:10}});
  await page.locator("#ovs").waitFor({state:"hidden"});

  calendarMode="partial";const failureAt=calls.length;
  await page.locator("#sync").click();
  await page.waitForFunction(()=>!document.getElementById("sync").classList.contains("spin"));
  assert(!((await page.locator("#stat").textContent()).includes("Sincronizado")),"falha da página 2 deve ser informada");
  assert.deepEqual(await shiftsInMonth(),beforePageFailure,"a página incompleta não substitui a cópia exibida");
  assert(calls.slice(failureAt).some(x=>x.path.includes("/calendar/")));
  calendarMode="replacement";
  await page.locator("#sync").click();
  await page.waitForFunction(()=>document.querySelector("#stat").textContent.includes("Sincronizado"));
  assert((await shiftsInMonth()).join(" ").includes("P9"));
  assert(!(await shiftsInMonth()).join(" ").includes("P3"));
  calendarMode="normal";
  await page.locator("#sync").click();
  await page.waitForFunction(()=>document.querySelector("#stat").textContent.includes("Sincronizado"));


  await nav("Agenda").dblclick();await visible("#grid");
  // Mesma sequência de toque horizontal captada no Android.
  await page.locator("#grid").evaluate(el=>{
   const finger=x=>new Touch({identifier:1,target:el,clientX:x,clientY:150});
   el.dispatchEvent(new TouchEvent("touchstart",{touches:[finger(300)],bubbles:true}));
   el.dispatchEvent(new TouchEvent("touchend",{changedTouches:[finger(80)],bubbles:true}));
  });
  assert.match(await page.locator("#mt").textContent(),/janeiro/i);
  await nav("Agenda").dblclick();
  await visible("#grid"); assert.match(await page.locator("#mt").textContent(),/dezembro/i);noErr();
  const checkCompactFinance=async name=>{
   const header=page.locator("#app>header"),title=header.locator("#mt");
   assert.equal(await title.isVisible(),false);
   assert(await header.locator("#stat").isVisible());
   assert(await header.getByRole("button",{name:"Sincronizar",exact:true}).isVisible());
   assert(await header.getByRole("button",{name:"Ir para hoje",exact:true}).isVisible());
   assert.equal(await page.getByRole("group",{name:"Finanças"}).getByRole("button",{name,exact:true}).getAttribute("aria-pressed"),"true");
   assert((await header.boundingBox()).height<=45);
  };
  assert(await page.locator("#app>header #mt").isVisible());
  assert((await page.locator("#app>header").boundingBox()).height<=60,"cabeçalho compacto da agenda");
  await nav("Salário").click();await active("Gastos");await visible(".gcurrent-period");await checkCompactFinance("Gastos");console.log("OK: login e agenda");
  assert.match(await page.locator(".gcurrent-period").textContent(),/Dezembro 2026.*01\/12 – 31\/12.*Ciclo atual/i);
  await visible("#sal .g-effective");
  assert.match(await page.locator("#sal .g-effective h4").textContent(),/^Gastos extras e da reserva/);
  assert(await page.getByText(/^Planejamento até o fim do ciclo/).first().isVisible());
  assert(await page.getByText(/^Saldo e ajustes/).first().isVisible());
  const secondary=await page.locator("#sal .gact.gla button").evaluateAll(items=>items.map(x=>({w:x.getBoundingClientRect().width,h:x.getBoundingClientRect().height})));
  assert(secondary.length>=2&&secondary.every(x=>x.w>=44&&x.w<145&&x.h>=44&&x.h<=48),JSON.stringify(secondary));

  assert.match(await page.locator("#sal .g-effective").innerText(),/Gasto efetivo[\s\S]*140,00/);
  assert.match(await page.locator("#sal .g-budget").innerText(),/900,00/);
  let card=page.getByRole("button",{name:/Fora da tabela:.*40,00.*Ver detalhes/i});
  await card.click();
  let extraModal=page.getByRole("dialog",{name:"Gastos extras e da reserva · detalhes"});
  await extraModal.waitFor({state:"visible"});
  assert.match(await extraModal.innerText(),/Dezembro 2026/);
  assert.match(await extraModal.innerText(),/Total fora da tabela[\s\S]*40,00[\s\S]*Saúde[\s\S]*40,00[\s\S]*Pagamento fictício · Reserva/);
  assert.match(await extraModal.innerText(),/já está incluído/);
  await page.keyboard.press("Escape");assert.equal(await extraModal.count(),0);
  assert(await card.evaluate(el=>el===document.activeElement));
  await card.click();await extraModal.getByRole("button",{name:"Fechar detalhes"}).click();assert.equal(await extraModal.count(),0);


  const shot=async name=>{
   if(process.env.AGENDA_TEST_SCREENSHOTS){
    const folder=process.env.AGENDA_TEST_SCREENSHOTS;
    fs.mkdirSync(folder,{recursive:true});
    await page.screenshot({path:path.join(folder,name+"-"+page.viewportSize().width+".png")});
   }
  };
  await shot("gastos-seletor");
  assert(await page.getByRole("button",{name:"Ciclo anterior",exact:true}).isEnabled());
  await page.getByRole("button",{name:"Ciclo anterior",exact:true}).click();
  assert.match(await page.locator(".gcurrent-period").textContent(),/Novembro 2026.*01\/11 – 30\/11/i);
  await page.getByRole("button",{name:/Fora da tabela:.*25,00.*Ver detalhes/i}).click();
  await extraModal.waitFor({state:"visible"});
  assert.match(await extraModal.innerText(),/Novembro 2026[\s\S]*Carro[\s\S]*Pagamento de teste anterior · Reserva/);
  assert(!(await extraModal.innerText()).includes("L11"));assert(!(await extraModal.innerText()).includes("Saúde"));
  await extraModal.getByRole("button",{name:"Fechar detalhes"}).click();
  assert.match(await page.locator("#sal .g-budget").innerText(),/800,00/);

  await page.getByRole("button",{name:"Próximo ciclo",exact:true}).click();
  assert.match(await page.locator("#sal .g-budget").innerText(),/900,00/);
  await page.locator(".gcurrent-period").click();
  await shot("gastos-lista");
  assert.equal(await page.getByRole("dialog",{name:"Escolher ciclo de gastos"}).getByRole("button",{name:/Dezembro.*ciclo atual/i}).getAttribute("aria-pressed"),"true");
  await page.getByRole("button",{name:/Novembro/}).click();
  assert.match(await page.locator(".gcurrent-period").textContent(),/Novembro/i);
  // Falha isolada na planilha: o ciclo salvo e seus valores permanecem.
  financeReadFail=true;
  await page.reload();await visible(".gcurrent-period");await active("Gastos");
  assert.match(await page.locator(".gcurrent-period").textContent(),/Novembro/i);
  await page.getByText(/^Cópia salva\. Alterações ficam neste aparelho até a sincronização\.$/).waitFor({state:"visible"});
  assert.match(await page.locator("#sal .g-effective").innerText(),/Gasto efetivo[\s\S]*125,00/);
  assert.match(await page.locator("#sal .g-budget").innerText(),/800,00/);
  financeReadFail=false;
  await page.reload();await visible(".gcurrent-period");await active("Gastos");
  await tab("Salário").click();await active("Salário");await visible("#sal .gcurrent-period");
  await checkCompactFinance("Salário");
  const financePeriod=page.locator("#sal .gcurrent-period");
  for(const selector of ["#sal .gperiod-prev","#sal .gcurrent-period","#sal .gperiod-next"])await page.waitForFunction(selector=>{
   const el=document.querySelector(selector);if(!el)return false;
   const r=el.getBoundingClientRect();return r.width>=43.9&&r.left>=0&&r.right<=document.documentElement.clientWidth+1&&el.scrollWidth<=el.clientWidth+1
  },selector);
  assert.match(await financePeriod.textContent(),/Dezembro 2026.*Competência/);
  const aReceber=()=>page.locator("#sal .sh .big").first().innerText();
  assert.match(await aReceber(),/2\.950,00/);
  await shot("salario-seletor");
  await page.getByRole("button",{name:"Competência anterior",exact:true}).click();
  assert.match(await financePeriod.textContent(),/Novembro 2026/);assert.match(await aReceber(),/2\.850,00/);
  await financePeriod.click();
  const salaryDialog=page.getByRole("dialog",{name:"Escolher competência do salário"});
  assert.equal(await salaryDialog.locator(".gcycle-card").count(),14);
  await shot("salario-lista");
  assert.equal(await salaryDialog.getByRole("button",{name:/Novembro/}).getAttribute("aria-pressed"),"true");
  await page.keyboard.press("Escape");
  assert.equal(await salaryDialog.count(),0);
  assert(await financePeriod.evaluate(e=>e===document.activeElement));
  await financePeriod.click();
  await salaryDialog.getByRole("button",{name:/Janeiro 2027.*Prévia/}).click();
  assert.match(await financePeriod.textContent(),/Janeiro 2027.*Prévia/);
  await page.getByText(/fora do ano principal/).waitFor({state:"visible"});assert.match(await aReceber(),/3\.050,00/);
  await page.getByRole("button",{name:"Competência anterior",exact:true}).click();
  assert.match(await financePeriod.textContent(),/Dezembro 2026/);
  await page.reload();await visible("#sal .gcurrent-period");await active("Salário");assert.match(await aReceber(),/2\.950,00/);
  await tab("Resumo anual").click();await active("Resumo anual");await checkCompactFinance("Resumo anual");await page.getByText(/^(Por categoria|Por categoria \(tabela principal\))$/).waitFor({state:"visible"}).catch(async e=>{console.error(await page.locator("body").innerText(),calls.slice(-15),unexpected,errors);throw e});
  await visible("#sal .g-effective-annual");
  assert.match(await page.locator("#sal .g-effective-annual").innerText(),/Total gasto[\s\S]*340,00[\s\S]*Média mensal[\s\S]*340,00[\s\S]*40,00 sem mês informado/i);
  assert.equal(await page.locator("#sal .g-annual-categories").count(),1);
  assert.equal(await page.locator("#sal .g-annual-categories .gcat").filter({hasText:"FIES"}).count(),1);
  assert.match(await page.locator("#sal .g-annual-categories").innerText(),/FIES[\s\S]*40,00[\s\S]*Média/);
  await page.locator("#sal .g-annual-categories").getByRole("button",{name:"Média",exact:true}).click();
  assert.equal(await page.locator("#sal .g-annual-categories").getByRole("button",{name:"Média",exact:true}).getAttribute("aria-pressed"),"true");
  assert.match(await page.locator("#sal .g-annual-categories").innerText(),/FIES[\s\S]*40,00[\s\S]*Total/);
  await page.reload();await page.getByText(/^(Por categoria|Por categoria \(tabela principal\))$/).waitFor({state:"visible"}).catch(async e=>{console.error(await page.locator("body").innerText(),calls.slice(-15),unexpected,errors);throw e});await active("Resumo anual");
  await nav("Salário").dblclick();await visible(".gcurrent-period");await active("Gastos");
  assert.match(await page.locator(".gcurrent-period").textContent(),/Dezembro/i);noErr();
  console.log("OK: navegação financeira");await nav("Escala fixa").click();await visible("#fx .fxw");assert(await page.locator("#app>header #mt").isVisible());assert((await page.locator("#app>header").boundingBox()).height<=60,"cabeçalho compacto da escala fixa");assert.equal(await page.locator("#fx .fxw").count(),4);
  await page.locator("#fx").getByRole("button",{name:"Editável",exact:true}).click();assert.equal(await page.locator("#fx .fxw").count(),4);noErr();
  console.log("OK: Escala Fixa");await nav("Bot do celular").click();await visible("#botp.on");
  await page.locator("#botp").getByRole("button",{name:"Aparelhos",exact:true}).click();
  await page.getByText(/Aparelho de teste/).waitFor({state:"visible"});
  await page.locator("#botp .bt").getByRole("button",{name:"Vagas",exact:true}).click();
  await page.getByText("Cópia local fictícia de vagas",{exact:true}).waitFor({state:"visible"});
  assert.equal(central.vagas?.origem,"aparelho");
  await page.locator("#botp .bt").getByRole("button",{name:"Fichas",exact:true}).click();
  await page.getByText("Cópia central fictícia de fichas",{exact:true}).waitFor({state:"visible"});assert(await page.evaluate(()=>Object.keys(localStorage).every(k=>!k.startsWith("bx_fichas_"))),"listagem não persiste no navegador");
  assert.equal(calls.filter(x=>x.path.startsWith("/app/texto/")).length,0,"abrir as telas não consulta fonte");
  // Regressão de escopo: fechar Fichas pela navegação geral precisa chamar a
  // função de limpeza privada do painel através da interface compartilhada.
  await nav("Agenda").click();
  await page.locator("#botp").waitFor({state:"hidden"});
  noErr();
  central.fichas_mes={...central.fichas_mes,txt:"Nova cópia central fictícia de fichas",ts:central.fichas_mes.ts+1};
  await nav("Bot do celular").click();
  await page.getByText("Nova cópia central fictícia de fichas",{exact:true}).waitFor({state:"visible"});
  assert.equal(await page.getByText("Cópia central fictícia de fichas",{exact:true}).count(),0);
  noErr();
  await page.locator("#botp .bt").getByRole("button",{name:"Vagas",exact:true}).click();
  await page.getByRole("button",{name:"↻ Atualizar fonte",exact:true}).click();
  await page.getByText("Consulta de teste concluída",{exact:true}).waitFor({state:"visible"});
  assert.equal(calls.filter(x=>x.path.startsWith("/app/texto/")).length,1,"somente botão explícito consulta fonte");
  // Entrada real Bot > Vagas > Fixas, com texto do contrato atual.
  await page.locator("#botp .bs").getByRole("button",{name:"Fixas",exact:true}).click();
  await page.getByText("28 vagas em 11 grupos",{exact:true}).waitFor({state:"visible"});
  await page.getByText("38 vagas em 10 grupos",{exact:true}).waitFor({state:"visible"});
  const fixedOffers=page.locator("#botp .fixed-offer");
  assert.equal(await fixedOffers.count(),21);
  assert.match(await fixedOffers.nth(0).innerText(),/14 vagas/);
  assert.match(await fixedOffers.nth(0).innerText(),/25\/12/);
  assert.match(await fixedOffers.nth(11).innerText(),/8 vagas/);
  assert.match(await fixedOffers.nth(11).innerText(),/Fixo atual: Hospital Gama/);
  await fixedOffers.nth(11).click();
  await page.getByText("TROCA DE FIXO",{exact:true}).waitFor({state:"visible"});
  assert.match(await page.locator("#botp .mw").innerText(),/Fixo atual: Hospital Gama/);
  await page.locator("#botp .mw button").first().click();
  assert.equal(calls.filter(x=>x.path.startsWith("/app/texto/")).length,1,"abrir Fixas usa a consulta salva, sem disparar fonte");
  await page.locator("#botp .bs").getByRole("button",{name:"Escalas",exact:true}).click();
  noErr();


  // Atalhos do bot: oito opções, duas linhas e alvo físico de pelo menos 44x44px.
  const labels=["Vagas","Fichas","Holerites","Conferência","Avisos","Escala fixa","Aparelhos","Status"];
  async function measureBotGrid(expectedCount,expectedRows){
    const m=await page.locator("#botp .bt").evaluate(g=>{
      const gr=g.getBoundingClientRect();return {width:innerWidth,gridWidth:gr.width,height:gr.height,scrollWidth:g.scrollWidth,clientWidth:g.clientWidth,rows:[...g.querySelectorAll("button")].filter(e=>getComputedStyle(e).display!=="none").map(e=>{const r=e.getBoundingClientRect(),l=e.lastElementChild,i=e.firstElementChild,q=l.getBoundingClientRect();return {label:l.textContent,x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,labelOverflow:l.scrollWidth>l.clientWidth+1||q.right>r.right+1||q.left<r.left-1,icon:i.querySelector("svg")!==null}})};
    });
    assert.equal(m.rows.length,expectedCount);assert.equal(new Set(m.rows.map(x=>x.y)).size,expectedRows);
    assert(m.rows.every(r=>r.h>=44&&r.w>=44&&r.x>=0&&r.right<=m.width+.1&&!r.labelOverflow&&r.icon),JSON.stringify(m));
    assert(m.scrollWidth<=m.clientWidth+1,JSON.stringify(m));assert(m.height<=104,"atalhos devem liberar espaço: "+JSON.stringify(m));return m;
  }
  for(const width of [360,400]){
    await page.setViewportSize({width,height:800});
    assert((await page.locator("#botp .bh").boundingBox()).height<=55,"cabeçalho compacto do bot");
    const m=await measureBotGrid(8,2);assert.deepEqual(m.rows.map(r=>r.label),labels);
    console.log(`OK grade Bot ${width}px: ${m.height}px, alvos ${m.rows[0].w}x${m.rows[0].h}px`);
    if(process.env.BOT_LAYOUT_SCREENSHOTS)await page.screenshot({path:path.join(process.env.BOT_LAYOUT_SCREENSHOTS,`bot-${width}.png`)});
    // Quando Hoje é oferecido pela fonte, não pode abrir uma terceira linha nem reduzir o alvo.
    const today=page.locator('#botp .bt button[data-t="h"]');
    await today.evaluate(e=>e.style.display="");
    await measureBotGrid(9,2);
    await today.evaluate(e=>e.style.display="none");
  }
  await page.setViewportSize({width:393,height:852});
  for(const item of ["Vagas","Fichas","Holerites","Conferência","Avisos","Escala fixa","Status"]){
   await page.locator("#botp .bt").getByRole("button",{name:item,exact:true}).click();
   assert.equal(await page.locator("#botp .bt button.on").textContent(),item);
   noErr();
  }
  // Homologação focal de Holerites pela rota real, totalmente simulada.
  await page.locator("#botp .bt").getByRole("button",{name:"Holerites",exact:true}).click();
  let holN=0;
  async function holTest(kind){
    holKind=kind;await page.getByLabel("Competência do holerite").fill("2026-"+String(++holN).padStart(2,"0"));await page.getByText("Nenhuma conferência salva para esta competência.").waitFor(); await page.getByRole("button",{name:"Consultar",exact:true}).click();
    const output=page.locator(".hol-output");
    await output.getByText("4. Plantões x Sinapse",{exact:true}).waitFor({state:"visible"});
    return output
  }
  function panel(o,n){return o.locator(".hol-box").filter({hasText:n})}
  let ho=await holTest("legacy");
  let vs=panel(ho,"2. Valores x Agenda"),sn=panel(ho,"4. Plantões x Sinapse");
  assert.match(await vs.innerText(),/HC Campus[\s\S]*Não calculado[\s\S]*HC UE[\s\S]*Sertãozinho/);
  assert.match(await sn.innerText(),/20,5 de 21,5 plantões/);
  assert.match(await sn.innerText(),/HC UE[\s\S]*Não conferido/);
  assert.equal(await sn.locator(".hol-tr").filter({hasText:"Total comparado"}).locator(".hol-good").count(),0);
  assert.match(await ho.locator(".hol-head").innerText(),/Conferência incompleta/);
  for(const kind of ["modern","absent","different","malformed","duplicate","xss","full"]){
    ho=await holTest(kind);vs=panel(ho,"2. Valores x Agenda");sn=panel(ho,"4. Plantões x Sinapse");
    if(kind==="modern"){assert.match(await vs.innerText(),/21.000,00/);assert.match(await vs.innerText(),/2.000,00/)}
    if(kind==="absent"){assert.match(await sn.innerText(),/Não conferido/);assert(!/Total comparado/.test(await sn.innerText()))}
    if(kind==="different"){assert.match(await ho.locator(".hol-head").innerText(),/Diferenças detectadas/);assert.match(await sn.innerText(),/Diferença por instituição/)}
    if(kind==="malformed"||kind==="duplicate"){assert.match(await ho.locator(".hol-head").innerText(),/Conferência incompleta/)}
    if(kind==="xss"){assert.equal(await page.evaluate(()=>window.pwned),undefined);assert.equal(await ho.locator("img").count(),0)}
    if(kind==="full"){assert.match(await ho.locator(".hol-head").innerText(),/Sem divergências/)}
  }
  await page.locator("#botp .bt").getByRole("button",{name:"Conferência",exact:true}).click();
  assert.match(await page.locator("#botp .bv").innerText(),/Nenhuma pendência (retornada|na cópia)/);
  assert(!/✓/.test(await page.locator("#botp .bv").innerText()));
  await page.locator("#botp .bt").getByRole("button",{name:"Status",exact:true}).click();
  console.log("OK Holerites: casos legado, moderno, fonte ausente, divergência, parser inválido, repetição, XSS e cobertura integral.");
  // Saúde consulta apenas metadados locais; abrir ou recarregar não dispara fontes.
  const health=page.getByLabel("Estado das rotinas agendadas");
  await health.getByText("Salario",{exact:true}).waitFor({state:"visible"});
  assert.match(await health.innerText(),/Sem erro sinalizado pelo comando \(código 0\)/);
  assert.match(await health.innerText(),/Duração: 2min 3s/);
  assert.match(await health.innerText(),/Checagem incompleta/);
  assert.match(await health.innerText(),/Erro \(código 1\)/);
  assert.match(await health.innerText(),/Sem registro de término/);
  assert.match(await health.innerText(),/Duração: Não registrada/);
  assert.match(await health.innerText(),/Sem execução confirmada/);
  const startCheck=calls.length;
  healthModern=false;await health.getByRole("button",{name:"↻ Atualizar registros"}).click();
  await health.getByText(/Esta versão do servidor ainda não fornece/).waitFor({state:"visible"});
  assert(!calls.slice(startCheck).some(x=>x.origin===tunnel&&x.path!=="/app/saude"),"Atualizar registros não chama outras rotas do bot");
  healthFail=true;await health.getByRole("button",{name:"↻ Atualizar registros"}).click();
  await health.getByText(/Não foi possível consultar os registros agora/).waitFor({state:"visible"});
  healthModern=true;healthFail=false;
  await nav("Agenda").click();const hcall=calls.length;
  await page.locator("#botdot").click();
  await health.getByText("Salario",{exact:true}).waitFor({state:"visible"});
  assert(!calls.slice(hcall).some(x=>x.origin===tunnel&&x.path!=="/app/saude"),"Abrir Saúde não dispara rotinas ou cópias");
  await nav("Ajustes").click();await visible("#ovd.on");noErr();
  await page.getByRole("heading",{name:"Ajustes"}).waitFor({state:"visible"});
  assert.equal(await page.locator("#drawer").evaluate(el=>getComputedStyle(el).paddingTop),"12px");
  // Sem rede externa, a página real continua carregando dados já salvos.
  console.log("OK: bot e ajustes");await page.keyboard.press("Escape");
  await nav("Salário").click();await visible(".gcurrent-period");
  await page.waitForFunction(async()=>Boolean(navigator.serviceWorker.controller&&await caches.match(new URL("index.html",location.href).href)),null,{timeout:20000});
  offline=true;await ctx.setOffline(true);
  // Also stop the local origin so a reload cannot succeed via the network.
  await new Promise(r=>{server.close(r);server.closeAllConnections()});
  await page.reload();await visible(".gcurrent-period");await active("Gastos");
  assert.match(await page.locator(".gcurrent-period").textContent(),/Dezembro/i);
  assert.match(await page.locator("#sal .g-effective").innerText(),/Gasto efetivo[\s\S]*140,00/);
  assert.match(await page.locator("#sal .g-budget").innerText(),/900,00/);
  await tab("Salário").click();await active("Salário");await visible("#sal .sh .big");
  assert.match(await aReceber(),/2\.950,00/);
  assert.equal(await page.evaluate(async()=>{try{await fetch("version.json?network-only="+Math.random(),{cache:"no-store"});return true}catch{return false}}),false);
  noErr();assert.deepEqual(unexpected,[]);
  console.log("OK navegador completo: autenticação simulada, calendário, salário, gastos/ciclos, resumo, escala fixa, bot/aparelhos, ajustes e cópia offline.");
  await ctx.close();
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
}
run().catch(e=>{console.error(e);process.exitCode=1});
