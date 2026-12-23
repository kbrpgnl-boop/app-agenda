"use strict";
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const src=n=>fs.readFileSync(path.join(__dirname,"src",n+".js"),"utf8");
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i);return s.slice(i,j)}
async function main(){
 const data=new Map();let writes=0,queries=0,fail=false,same=true,now=3600000;
 const ls={getItem:k=>data.get(k)||null,setItem(k,v){writes++;data.set(k,v)}};
 class D extends Date{static now(){return now}}
 const state={cov:[["2027-01-01","2027-03-01"],["2027-02-01","2027-04-01"]],wide:true,mcp:true,mode:"ok",last:now-150000};
 const m=new Map([["m:a",{rid:"a",k:"m",d:"2027-01-15",t:"Before"}],["m:b",{rid:"b",k:"m",d:"2027-01-20",t:"Other"}]]);
 const context=vm.createContext({localStorage:ls,Date:D,navigator:{onLine:true},
 b:state,l:100,oe:"cal",g:m,window:{__calendarSourceStillCurrent:()=>same,__markCalendarSource(){}},D(){},P(){},Y:()=>"offline",
 w:()=>({start:"2027-02-01",end:"2027-03-01"}),u:(dd,n)=>new Date(Date.parse(dd)+86400000*n).toISOString().slice(0,10),
 d:x=>String(x).padStart(2,"0"),v:"2027-03-05",$:async()=>{queries++;if(fail)throw Error("upstream")},Be(){},GRetrySync(){}});
 const cal=src("calendario-eventos");
 vm.runInContext(cut(cal,"function calendarCoverage(","function se(")+cut(cal,"async function V(","var K="),context);
 context.de();assert.equal(writes,1);assert.deepEqual(JSON.parse(JSON.stringify(state.cov)),[["2027-01-01","2027-04-01"]]);
 const old=data.get("cal");const a=m.get("m:a");m.delete("m:a");m.set("m:a",a);
 state.cov.push(["2027-02-01","2027-03-01"]);context.de();assert.equal(writes,1);assert.equal(data.get("cal"),old);
 await context.V(true,true);assert.equal(queries,0,"automatic repeat uses five-minute cooldown");
 context.X();await new Promise(setImmediate);assert.equal(queries,1,"user refresh always fetches");
 same=false;await context.V(true,true);assert.equal(queries,2,"changed auth scope revalidates without relying on old freshness");
 now+=65000;fail=true;a.t="Local copy";await context.V(true,true);assert.equal(state.mode,"err");assert.equal(data.get("cal"),old,"provider failure keeps existing offline storage");
 await context.V(true,true);assert.equal(queries,3,"rapid foreground retry backed off after provider failure");
 fail=false;m.delete("m:b");await context.V(true,false);assert.equal(writes,2);
 assert.deepEqual(JSON.parse(data.get("cal")).ev.map(e=>e.rid),["a"]);
 const sheets=src("planilhas-selecao");
 vm.runInContext(cut(sheets,"var GPreNext=","var GSQSeq="),context);
 context.GStoreConfirmed("one",[[1]],[[1]],now);const prev=data.get("one");const count=writes;
 context.GStoreConfirmed("one",[[1]],[[1]],now+1);assert.equal(writes,count);assert.equal(data.get("one"),prev);
 assert.equal(context.GPreNext.one,now+300001);
 context.GStoreConfirmed("other",[[1]],[[1]],now+1);assert.equal(writes,count+1,"other workbook cannot share offline storage");
 context.GStoreConfirmed("one",[[1]],[["=1"]],now+2);assert.equal(writes,count+2,"raw formula changes stay visible even when displayed value doesn't change");
 console.log("OK: automatic and manual entry points, offline fallback, verified deletions, sheet snapshot freshness and isolation.");
}
main().catch(e=>{console.error(e);process.exitCode=1});
