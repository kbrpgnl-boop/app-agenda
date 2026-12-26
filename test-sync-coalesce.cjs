"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const text=fs.readFileSync(require("node:path").join(__dirname,"src/sincronizacao-google.js"),"utf8");
const part=(a,b)=>{const i=text.indexOf(a),j=text.indexOf(b,i+1);assert(i>=0&&j>i);return text.slice(i,j)};
const calls=[], ls=new Map([["gt","signed-in-a"],["google-mode","direct"]]);
let provider=async()=>({items:[]});
const ctx=vm.createContext({window:{},localStorage:{getItem:k=>ls.get(k)??null},tk:"signed-in-a",tx:10,authGeneration:1,epoch:()=>ls.get("agenda-logout-epoch")||"",
 googleMode:()=>ls.get("google-mode"),proxyScope:()=>({key:ls.get("bk"),base:ls.get("bu")}),
 URLSearchParams,gf:async(url,opts)=>{calls.push([new URL(url),opts]);return provider(url,opts)},sheetsBatch:async()=>({ok:true})});
vm.runInContext(part("var CB=","async function sheetsBatch(")+part("function checkedCall(","if('serviceWorker'"),ctx);
const api=ctx.window.claude;
const R=(a,b)=>({startTime:a+"T00:00:00",endTime:b+"T00:00:00"});
const a=R("2027-01-01","2027-04-01"), b=R("2027-03-01","2027-06-01");
const bulk=async x=>(await api.use()).callTool("Google Agenda","bulk",x);
const edit=async ()=>(await api.use()).callTool("Google Agenda","delete_event",{eventId:"fake-event"});
const wait=()=>new Promise(setImmediate);
async function main(){
 provider=async(url,opts)=>{
  if(opts?.method)return null;
  const u=new URL(url),page=u.searchParams.get("pageToken");
  if(!u.pathname.includes("/primary/"))return {items:[]};
  return page?{items:[{id:"b"}]}:{items:[{id:"a"}],nextPageToken:"p2"};
 };
 let [x,y]=await Promise.all([bulk(a),bulk(a)]);
 assert.equal(calls.length,3,"share the two independent calendar requests and the required second page");
 assert.equal(JSON.stringify(x),JSON.stringify(y));
 assert.deepEqual(Array.from(x.payload.m,e=>e.id),["a","b"]);
 for(const [url] of calls){
   const fields=url.searchParams.get("fields");
   assert(fields.includes("iCalUID")&&fields.includes("updated"),"bulk must request event identity");
 }

 await bulk(a);assert.equal(calls.length,6,"settled response never held as cache");
 calls.length=0;await Promise.all([bulk(a),bulk(b)]);assert.equal(calls.length,6,"distinct exact bounds never coalesce");
 let unblock;const blocker=new Promise(r=>unblock=r);
 provider=async(_url,opts)=>{if(opts?.method)return null;await blocker;return {items:[]}};
 calls.length=0;
 const old=bulk(a);await wait();
 // LAB03 changes auth generation on new direct authorization; legacy gt is not adopted.
 ctx.tk="signed-in-b";ctx.authGeneration++;ctx.tx=20;
 const next=bulk(a);await wait();assert.equal(calls.filter(c=>!c[1]?.method).length,4,"new credential cannot reuse old read");
 await edit();
 const post=bulk(a);await wait();assert.equal(calls.filter(c=>!c[1]?.method).length,6,"post-mutation requests cannot reuse old read");
 unblock();await Promise.all([old,next,post]);
 calls.length=0;
 provider=async url=>new URL(url).pathname.includes("/primary/")?{items:[{id:"partial"}],nextPageToken:"loop"}:{items:[]};
 await assert.rejects(bulk(a),x=>/não terminou/.test(x.message));
 assert.equal(calls.length,3);
 const view=fs.readFileSync(require("node:path").join(__dirname,"src/calendario-eventos.js"),"utf8");
 const ai=view.indexOf("async function $(e,a)"),bi=view.indexOf("async function V(",ai);
 const m=new Map([["old",{k:"m",d:"2027-02-01"}],["other",{k:"m",d:"2027-06-01"}]]);
 const v=vm.createContext({b:{mcp:await api.use(),cov:[]},o:[{k:"m"},{k:"f"}],i:"Google Agenda",F:x=>x.payload,g:m,J:(x,k)=>({...x,k}),y:x=>m.set(x.id,x)});
 vm.runInContext(view.slice(ai,bi),v);
 await assert.rejects(v.$("2027-01-01","2027-04-01"));
 assert(m.has("old"),"failed page does not evict working cache");
 provider=async()=>({items:[{id:"changed",d:"2027-02-05"}]});
 await v.$("2027-01-01","2027-04-01");
 assert(!m.has("old")&&m.has("changed")&&m.has("other"),"complete replacement incorporates a deletion and change without disturbing other window");
 console.log("OK: synchronisation coalescing, source, bounds, pagination, mutations and snapshot deletion.");
}
main().catch(e=>{console.error(e);process.exitCode=1});
