"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const src=n=>fs.readFileSync(__dirname+"/src/"+n,"utf8");
function part(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,[a,b].join(" .. "));return s.slice(i,j)}
const val=vm.createContext({});
vm.runInContext(part(src("planilhas-selecao.js"),"function GTextSafe(","function GErr(")+part(src("escala-fixa.js"),"function Ue(e)","function He("),val);
for(const x of ["=1+1"," +1","-1","@IMPORTDATA","'=1","",null])assert.equal(val.GTextSafe(x),false);assert(val.GTextSafe("Mercado do mês"));
for(const x of ["12a,50","1,234.56","1.2.3","--1","=A1"])assert.equal(val.Gnum(x),"",x);
for(const [x,y] of [["R$ 2.000","2000"],["1.234,56","1234,56"],["123.45","123,45"],["0", "0"]])assert.equal(val.Gnum(x),y);
assert.equal(val.Ue("R$ 2.000"),2000);assert.equal(val.Ue("R$ 1.234,56"),1234.56);assert(Number.isNaN(val.Ue("12abc")));
for(const [x,y] of [["=1+2*3",7],["=(1+2)*3",9],["=100,50+20,10",120.6],["=-2+3",1],["=IMPORTDATA(1)",null],["=1.234.56",null],["=1/0",null]])assert.equal(val.Gsum(x),y);
assert(!part(src("planilhas-selecao.js"),"function Gsum(","function GErr(").includes("Function("));
console.log("OK: texto não executa fórmulas, valores pt-BR estritos e aritmética sem eval.");
class El{
 constructor(tag,c,t){this.tag=tag;this.c=c;this.textContent=t||"";this.children=[];this.style={};this.classList={add(){},remove(){},toggle(){}};this.value="";this.type="";this.disabled=false}
 appendChild(x){this.children.push(x);return x}append(...x){this.children.push(...x)}setAttribute(k,v){this[k]=v}focus(){}
 remove(){this.removed=true}
 querySelector(){return null}
 all(fn){return [ ...(fn(this)?[this]:[]),...this.children.flatMap(x=>x.all?x.all(fn):[])]}
}
async function names(){
 const s=src("gastos-interface.js");let invoke,modal,write=[],notices=[];
 const D={sid:"fake",f:Array.from({length:20},()=>[]),r:Array.from({length:20},()=>[])};
 const c=vm.createContext({GTextSafe:val.GTextSafe,GCatRows:()=>[2],Gf:()=>"",GRw:()=>"",GBar:(_b,_D,add)=>{invoke=add},GMod:(_t,_f,ok)=>{modal=ok},
 GSave:async x=>{write.push(JSON.parse(JSON.stringify(x)));return true},wm:t=>notices.push(t),GL:x=>String.fromCharCode(65+x),Gnum:val.Gnum,GRSum:()=>null});
 vm.runInContext(part(s,"function GCA(","function GEd("),c);
 c.GCA({},D,"Gastos");invoke();await assert.rejects(modal(["=1+1"]),/texto simples/);assert.equal(write.length,0);
 await modal(["Nome teste"]);assert.equal(write[0][0].val,"Nome teste");assert(write[0][1].val.startsWith("="),"fórmula interna continua");
 c.GRA({},D,"Gastos",[]);invoke();await assert.rejects(modal(["=1+1","25"]),/texto simples/);assert.equal(write.length,1);
 console.log("OK: categoria e reserva rejeitam =1+1 sem gravar; fórmulas internas preservadas.");
}
async function editor(){
 let fail=false;const writes=[],events=[],form=new El("form"),ovf=new El("div"),state={mcp:{callTool:async(_s,k,p)=>{writes.push([k,JSON.parse(JSON.stringify(p))]);if(fail)throw new Error("conexão interrompida");return {payload:{id:"fake"}}}}};
 const day=(s,n)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10);
 const ctx=vm.createContext({crypto:{randomUUID:()=>"aaaa1111-2222-3333-4444-555566667777"},document:{createTextNode:x=>new El("text","",x)},b:state,i:"Calendar",C:k=>({form,ovf}[k]),h:(...a)=>new El(...a),setTimeout:f=>0,F:r=>r.payload,ee:e=>"Não confirmado",A:s=>s,u:day,K:[["","blue","Padrão"],["11","red","Vermelho"]],ae:[],t:{},W:()=>"",P(){},X(){},Z(){},y:x=>events.push(x),g:new Map()});
 vm.runInContext(part(src("calendario-eventos.js"),"function ne(","function te("),ctx);
 const reset=(date,e)=>{form.children=[];ctx.ne(date,e);return{title:form.all(x=>x.placeholder==="Título")[0],note:form.all(x=>x.tag==="textarea")[0],dates:form.all(x=>x.type==="date"),times:form.all(x=>x.type==="time"),save:form.all(x=>x.textContent==="Salvar alterações"||x.textContent==="Salvar no Google Agenda")[0]}};
 const e={rid:"1",id:"m:1",d:"2026-12-23",ed:"2026-12-25",e:null,h:"19:00",he:"07:00",t:"Teste",x:"P5\nObservação",c:"11",l:"",vi:[]};
 let f=reset(e.d,e);assert.equal(f.note.value,e.x);assert.equal(f.dates[1].value,"2026-12-25");f.title.value="Outro título";await f.save.onclick();
 assert.deepEqual(writes[0][1],{summary:"Outro título",eventId:"1"});
 f=reset(e.d,e);f.note.value="P6\nSegunda linha";await f.save.onclick();
 assert.deepEqual(writes[1][1],{eventId:"1",description:"P6\nSegunda linha"});
 f=reset(e.d,e);f.dates[1].value="2026-12-24";await f.save.onclick();
 assert.equal(writes[2][1].endTime,"2026-12-24T07:00:00");
 f=reset("2026-12-23");f.title.value="Teste novo";f.times[0].value="19:00";f.times[1].value="07:00";f.times[1].onchange();await f.save.onclick();
 assert.equal(writes[3][1].endTime,"2026-12-24T07:00:00");assert.equal(writes[3][1].clientId,"aaaa1111222233334444555566667777");
 f=reset("2026-12-23");f.title.value="Fixture incerta";fail=true;await f.save.onclick();fail=false;await f.save.onclick();assert.equal(writes[4][1].clientId,writes[5][1].clientId,"repetição da mesma ficha usa o mesmo ID de calendário");
 console.log("OK: edição apenas de campos alterados, notas multiline, datas distintas e criação noturna.");
}
async function clinical(){
 const memory=new Map([["bx_fichas_mes",JSON.stringify({txt:"IDENTIFICADOR FICTÍCIO 999",ts:1})]]);
 const scope={base:"fake",key:"chave-fake",dev:"fake-device"};
 const calls=[];const sec=Math.floor(Date.now()/1000);
 const c=vm.createContext({Date,TextEncoder,crypto:require("node:crypto").webcrypto,window:{crypto:true},botCred:()=>scope,botVale:()=>true,
 localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},navigator:{onLine:true},
 api:async(p,o)=>{calls.push([p,o]);return {versao:1,itens:{fichas_mes:{txt:"IDENTIFICADOR REMOTO FICTÍCIO",ts:sec}}}}});
 vm.runInContext(part(src("bot-interface.js"),"var BTextKeys=","function rX("),c);
 assert(!memory.has("bx_fichas_mes"));
 c.bxSave("fichas_mes",{txt:"5 procedimentos (fixture)",ts:sec,origem:"bot"});
 assert.equal(c.bxLocal("fichas_mes").txt,"5 procedimentos (fixture)");assert(!memory.has("bx_fichas_mes"));
 c.bxSave("vagas",{txt:"Vaga fixture",ts:sec});
 await c.bxSync(true);
 assert.equal(c.bxLocal("fichas_mes").txt,"5 procedimentos (fixture)");
 assert(calls.some(([p,o])=>p==="/app/textos-cache"&&o.method==="POST"));
 assert(calls.filter(([p,o])=>o.body).every(([p,o])=>!o.body.includes("fichas_")&&!o.body.includes("procedimentos")));
 assert(![...memory.keys()].some(k=>k.startsWith("bx_fichas_")));c.bxClearClinical();assert.equal(c.bxLocal("fichas_mes"),null);
 console.log("OK: listagens de fichas só em memória; cópias antigas removidas e nenhuma ficha sincronizada.");
}
function salary(){
 const c=vm.createContext({M:["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"],d:i=>String(i).padStart(2,"0"),Date,
 b:{mode:"ok",liveCov:[["2026-10-05","2026-10-06"]]},E:()=>[{}],O:()=>({loc:"HC",w:1})});
 vm.runInContext(part(src("salario-anual.js"),"function GKey(","function GN("),c);
 const b={k:"out",rows:[{n:"HC Campus"}]};
 assert.equal(c.GAg(b,"2025"),null);assert.equal(c.GAg(b,"2026"),null);
 c.b.liveCov=[["2026-10-01","2026-11-01"]];assert.equal(c.GAg(b,"2026").HC,31);assert.equal(c.GAg(b,"2025"),null);
 console.log("OK: comparação salarial só com competência integral do ano selecionado.");
}
async function stale(){
 const s=src("calendario-eventos.js"),m=new Map([["new",{k:"m",d:"2026-12-23"}]]);
 let release;const p=new Promise(ok=>release=ok);
 const c=vm.createContext({b:{mcp:{callTool:()=>p},cov:[]},F:r=>r.payload,i:"Calendar",o:[{k:"m"}],g:m,J:(x,k)=>({...x,k}),y:x=>m.set(x.id,x)});
 vm.runInContext(part(s,"async function $(e,a)","async function V("),c);
 const read=c.$("2026-12-01","2027-01-01");c.b.calEditRevision=2;
 release({payload:{m:[{id:"old",d:"2026-12-23"}]}});
 await assert.rejects(read,/descartada/);assert(m.has("new"));assert(!m.has("old"));
 console.log("OK: leitura anterior à edição nunca sobrescreve a atualização.");
}
async function fixedQueue(){
 const fs=src("escala-fixa.js"),finance=src("planilhas-fila-cache.js");
 const store=new Map([["fx-workbook-v2","fake-fixed"]]),writes=[],records=[];
 function grid(){const g=[["ESCALA FIXA"]];for(let i=1;i<=4;i++)g.push(["Sem "+i,"MT","HC"],["","N",""]);
 g.push(["SINAPSE"]);for(let i=1;i<=4;i++)g.push(["Sem "+i,"MT","BP"],["","N",""]);g[79]=Array(10).fill("").concat("ESCALA_FIXA_PESSOAL_V1");return {f:g,r:g}}
 const raw=grid();
 const c=vm.createContext({document:{},Date,Z(){},wm(){},Le(){},Be(){},navigator:{onLine:false},b:{page:"fx"},qe:s=>/^livre$/i.test(s)?"L":s,
 localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},clearTimeout(){},setTimeout(){},wf:v=>v==="L"?"Livre":v,
 FXSt:null,he:null,ve:null,ge:null,GEnq(id,ch,meta){records.push({sid:id,cells:JSON.parse(JSON.stringify(ch)),meta:JSON.parse(JSON.stringify(meta)),attempted:false});return "fake-record"},
 GRecords:()=>records,GSync:async()=>{},FXTitle:()=>"Fixture",
 GCell:x=>x==null?"":String(x).trim(),GRange:(t,c)=>"'"+t+"'!"+c,GA:(r,c)=>String.fromCharCode(65+c)+(r+1),
 GC:async(tool,a)=>{
 if(tool==="batch_update"){writes.push(a);return {ok:true}}
 if(a.range.endsWith("A1:K80"))return raw;
 const m=/([A-Z])(\d+)$/.exec(a.range);return {r:[[raw.r[Number(m[2])-1]?.[m[1].charCodeAt(0)-65]??""]]}
 }});
 vm.runInContext(part(fs,"function FXCopy(","function wf("),c);
 vm.runInContext(part(src("planilhas-selecao.js"),"function FXMarker(","function FXPersonalId("),c);
 c.FXSt.id="fake-fixed";c.FXSt.live=true;c.FXApplyParsed(c.FXParse(raw));
 c.ve.ori[0].mt[0]="SC";await c.wy();
 assert.equal(writes.length,0);assert.equal(records.length,1);
 const item=records[0];assert.deepEqual(item.cells[0],{tab:"Escala Fixa",r:10,c:2,val:"SC",old:"BP"});
 assert.equal(item.meta.kind,"fixa");store.set("fake-record",JSON.stringify(item));
 vm.runInContext(part(finance,"async function GWrite(","function GSLock("),c);
 const permit=()=>{};
 await assert.rejects(c.GWrite("fake-fixed",{key:"fake-record",item}),/Confirme a sessão/);assert.equal(writes.length,0);
 await assert.rejects(c.GWrite("fake-fixed",{key:"fake-record",item},()=>{throw Error("rota recusada")}),/rota recusada/);assert.equal(writes.length,0);
 raw.r[79][10]="";await assert.rejects(c.GWrite("fake-fixed",{key:"fake-record",item},permit),/Layout/);assert.equal(writes.length,0);
 raw.r[79][10]="ESCALA_FIXA_PESSOAL_V1";
 raw.r[10][2]="HC";await assert.rejects(c.GWrite("fake-fixed",{key:"fake-record",item},permit),/Conflito/);assert.equal(writes.length,0);
 raw.r[10][2]="BP";await c.GWrite("fake-fixed",{key:"fake-record",item},permit);assert.equal(writes.length,1);assert.deepEqual(JSON.parse(JSON.stringify(writes[0].data)),[{range:"'Escala Fixa'!C11",values:[["SC"]]}]);
 assert.equal(item.attempted,true);
 await assert.rejects(c.GWrite("fake-fixed",{key:"fake-record",item},permit),/Envio anterior sem confirmação/);assert.equal(writes.length,1);
 raw.r[10][2]="SC";await c.GWrite("fake-fixed",{key:"fake-record",item},permit);assert.equal(writes.length,1,"valor confirmado não é reenviado");
 console.log("OK: fila da escala fixa persiste esquema/identidade e recusa layout/conflito; não repete confirmação.");
}
async function sw(){
 const source=fs.readFileSync(__dirname+"/sw.js","utf8"),cb={},base="https://fixture.invalid/app-agenda/",cache={match:async()=>new Response("copia-fixture"),put:async()=>{}};
 vm.runInNewContext(source,{URL,Response,AbortController,setTimeout:(f,n)=>setTimeout(f,n===3500?30:100),clearTimeout,caches:{open:async()=>cache},fetch:()=>new Promise(()=>{}),
 self:{registration:{scope:base},addEventListener:(n,f)=>cb[n]=f}});
 let reply,wait;cb.fetch({request:{url:base,mode:"navigate",method:"GET"},respondWith:p=>reply=p,waitUntil:p=>wait=p});
 assert.equal(await (await reply).text(),"copia-fixture");await wait;
 console.log("OK: rede permanentemente travada devolve cópia no prazo suave, encerra no prazo rígido.");
}
(async()=>{await names();await editor();await clinical();salary();await stale();await fixedQueue();await sw();})().catch(e=>{console.error(e);process.exitCode=1});
