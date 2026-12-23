"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const source=fs.readFileSync(__dirname+"/index.html","utf8");
function part(a,b){let i=source.indexOf(a),j=source.indexOf(b,i+1);assert(i>=0&&j>i);return source.slice(i,j)}
const old="old-finance-fixture-aaaaaaaaaaaaaaaaaa",target="new-personal-fixture-bbbbbbbbbbbbbbbb";
const mem=new Map([["fid",old],["gid",old],["fx-confirmed-v1",old],["fsw",'{"id":"never","d":"2026-01-01"}']]);
const reads=[];let parsed,render=0,sync=0;
const row=(...v)=>v;
const grid=[row("ESCALA FIXA")];
for(let i=1;i<=4;i++)grid.push(row("Sem "+i,"MT","HC"),row("","N",""));
grid.push(row("SINAPSE"));
for(let i=1;i<=4;i++)grid.push(row("Sem "+i,"MT","BP"),row("","N",""));
grid[79]=Array(10).fill("").concat("ESCALA_FIXA_PESSOAL_V1");
const raw={f:grid,r:grid};
const ctx=vm.createContext({localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)},navigator:{onLine:true},
 qe:s=>s?String(s).toUpperCase():"",GID:()=>old,GRecords:()=>[],GLs:()=>[{id:old}],Fc:null,
 GC:async(t,o)=>{reads.push([t,o.spreadsheetId]);return t==="list_sheets"?{title:"Escala Fixa Pessoal",titles:["Escala Fixa"]}:raw},
 FXEdited:()=>false,clearTimeout(){},Be(){sync++},P(){render++},FXApplyParsed(p){parsed=p}});
vm.runInContext(part("function FXCopy(","function wf("),ctx);
ctx.FXEdited=()=>false;ctx.FXApplyParsed=p=>{parsed=p};
vm.runInContext(part("function FXMarker(","function FXPick("),ctx);
(async()=>{
 assert.equal(ctx.FXSel(),old);assert.equal(ctx.FXIsConfirmed(old),false);
 assert.equal(ctx.FXPersonalId("https://mozilla.org/spreadsheets/d/"+target),"");
 assert.equal(ctx.FXPersonalId("https://docs.google.com/spreadsheets/d/"+target+"/edit"),target);
 await assert.rejects(ctx.FXVincular(old),/independente/);assert.equal(reads.length,0);
 grid[79][10]="";
 await assert.rejects(ctx.FXVincular(target),/modelo/);assert.equal(ctx.FXSel(),old);
 grid[79][10]="ESCALA_FIXA_PESSOAL_V1";
 await ctx.FXVincular(target);
 assert.equal(ctx.FXSel(),target);assert.equal(ctx.FXIsConfirmed(target),true);
 assert.equal(ctx.FXIsConfirmed(old),false);assert.equal(parsed.a.sin[0].mt[0],"HC");assert.equal(sync,1);assert.equal(render,1);
 assert.equal(mem.get("gid"),old);assert.match(mem.get("fsw"),/never/);
 assert.equal(source.includes('ft>=fq.d'),false);
 assert.ok(mem.get(ctx.FXCache(target)));assert.ok(!mem.get(ctx.FXCache(old)));
 assert.equal(reads.some(x=>x[1]===old),false);
 console.log("OK: Escala Fixa independente validada, arquivo anterior só leitura e seleção financeira preservada.");
})().catch(e=>{console.error(e);process.exitCode=1});
