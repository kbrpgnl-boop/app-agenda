const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto').webcrypto;
const s=fs.readFileSync(__dirname+'/index.html','utf8');
for(const m of s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
let mode="direct",key="owner",online=true,calls=0,connected=true,events=[],value={};
const raw={iCalUID:"test",updated:"2026-12-20T12:00:00.060Z",start:{dateTime:"2026-12-21T08:00:00-03:00"},end:{dateTime:"2026-12-21T17:00:00-03:00"},summary:"HC",description:"P7"};
let map=new Map,win={crypto,__vistosScope:()=>[key,"base","device"],__googleMode:()=>mode,__vistosConectado:()=>connected,__vistosAPI:()=>{calls++;return Promise.resolve(value)}};
const ctx=vm.createContext({window:win,Date,TextEncoder,AbortController,setTimeout,clearTimeout,navigator:{get onLine(){return online}},
 localStorage:{getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},O:()=>({loc:"HC"}),E:()=>events,P:()=>{},requestAnimationFrame:()=>{}});
vm.runInContext(s.slice(s.indexOf('var vistosDados='),s.indexOf('function MChip(')),ctx);
vm.runInContext(s.slice(s.indexOf('function vistoIdentidade('),s.indexOf('function J(e,a)')),ctx);
const wait=()=>new Promise(r=>setTimeout(r,20));
(async()=>{
 const id=ctx.vistoIdentidade(raw);
 assert.deepEqual(Array.from(id),['test',1797768000,'2026-12-21T11:00:00.000Z','2026-12-21T20:00:00.000Z','HC','P7']);
 let event={k:"m",d:"2026-12-21",vi:id},shift={loc:"HC"},hash=await ctx.vistosHash(id),now=Math.floor(Date.now()/1000);
 events=[event]; value={quando:now,expira:now+100800,itens:{[hash]:"ambos"}};
 ctx.vistosBusca();await wait();assert.equal(calls,0);
 mode="auto";connected=false;ctx.vistosBusca();assert.equal(calls,0);
 connected=true;ctx.vistosBusca();await wait();assert.equal(calls,1);assert.ok(map.has('agenda-vistos-v2'));
 assert.equal(ctx.vistoStatus(event,event.d,shift),null);await wait();
 assert.equal(ctx.vistoStatus(event,event.d,shift),"ambos");
 assert.match(ctx.vistosTexto(),/^Vistos: /);
 for(const edited of [{description:"P7 Raissa"},{end:{dateTime:"2026-12-21T16:00:00-03:00"}},{iCalUID:"outro"},{updated:"2026-12-21T12:00:00Z"}]){
  let e={...event,vi:ctx.vistoIdentidade({...raw,...edited})};ctx.vistoStatus(e,e.d,shift);await wait();assert.equal(ctx.vistoStatus(e,e.d,shift),null);
 }
 events=[event,event];assert.equal(ctx.vistoStatus(event,event.d,shift),null);events=[event];
 mode="direct";ctx.__unused=true;ctx.vistosScope=null;ctx.vistosDados=null;ctx.vistosBusca();await wait();
 assert.equal(calls,1);assert.equal(ctx.vistoStatus(event,event.d,shift),"ambos");
 key="other";ctx.vistosBusca();await wait();assert.equal(calls,1);assert.equal(ctx.vistoStatus(event,event.d,shift),null);
 assert.ok(s.includes('function P(){FXV();if(window.__sn)window.__sn();C("cal-tools").hidden="ag"!==b.page;vistosMarcaTempo();'));
 // O estado fica na observação, não na prévia do mês.
 function el(cls,txt=""){return {cls,textContent:txt,children:[],dataset:{},style:{},attrs:{},classList:{add(x){this.last=x}},appendChild(x){this.children.push(x)},setAttribute(k,v){this.attrs[k]=v},querySelector(q){return this.children.find(x=>"."+x.cls===q)}}}
 ctx.h=(_tag,cls,txt)=>el(cls,txt);ctx.k=()=> "MT HC P3";ctx.S=()=>"#e53935";
 ctx.c=()=>new Date("2026-12-21T00:00:00Z");ctx.O=()=>({loc:"HC",text:"MT · HC · P3"});
 vm.runInContext(s.slice(s.indexOf('function MChip('),s.indexOf('function fitMonthShift(')),ctx);
 const e={...event,x:"P3",id:"m:fixture"};
 events=[e];ctx.C=id=>id==="ovs"?{classList:{contains:q=>q==="on"}}:null;
 for(const [status,expected] of [["escala","✓ Planilha conferida"],["ambos","✓✓ Planilha e Sinapse conferidos"],["diverge","⚠ Divergência na conferência"],[null,""]]){
  ctx.vistoStatus=()=>status;ctx.vistosDetalhes=[];
  const chip=ctx.MChip(e,e.d);
  assert.equal(chip.children.find(x=>x.cls==="month-visto"),undefined);
  assert.equal(chip.children[0].textContent,"MT HC P3");
  const card=el("card");const obs=el("ds","P3");card.appendChild(obs);
  ctx.vistosObservacao(e,card);ctx.vistosAtualizarDetalhes();
  const mark=obs.children[0]; assert.equal(mark.textContent,expected?" · "+expected:"");assert.equal(mark.hidden,!expected);
  assert.equal(obs.textContent,"P3");
  events=[{...e,x:"P4"}];ctx.vistosAtualizarDetalhes();assert.equal(mark.textContent,"");assert.equal(mark.hidden,true);events=[e];
 }
 ctx.vistosDetalhes=[];
 let removed=0;ctx.C=id=>id==="vistos-hora"?{remove(){removed++}}:null;
 ctx.vistosMarcaTempo();assert.equal(removed,1);
 ctx.C=()=>null;ctx.vistosMarcaTempo();assert.equal(removed,1);
 assert.ok(!s.includes('insertAdjacentElement("afterend",stamp)'));
 console.log("vistos fixture: network mode, offline cache scope, identity, stamps, and expiry shape OK")
})().catch(e=>{console.error(e);process.exitCode=1});
