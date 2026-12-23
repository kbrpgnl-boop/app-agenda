"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const html=fs.readFileSync(__dirname+"/index.html","utf8");
const file=process.argv[2];
const source=file?fs.readFileSync(file,"utf8"):html;
function part(first,last){
  const i=source.indexOf(first),j=source.indexOf(last,i+first.length);
  assert(i>=0&&j>i);return source.slice(i,j)
}
class El{
  constructor(tag){this.tagName=tag;this.className="";this.children=[];this.attributes={};this.style={};this.scrollTop=0;this.parent=null;this.txt=""}
  appendChild(n){n.parent=this;this.children.push(n);return n}
  append(...nodes){for(const n of nodes)this.appendChild(n)}
  set textContent(x){this.txt=String(x);this.children=[]}
  get textContent(){return this.txt+this.children.map(c=>c.textContent).join(" ")}
  setAttribute(k,v){this.attributes[k]=v}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this)}
  all(filter){return [...(filter(this)?[this]:[]),...this.children.flatMap(c=>c.all(filter))]}
  hasClass(c){return this.className.split(/\s+/).includes(c)}
}
const legacy="old-workbook-fixture-aaaaaaaaaaaa",personal="new-workbook-fixture-bbbbbbbbbbbb";
function grid(marked){
  const g=Array.from({length:marked?80:22},()=>[]);
  for(const [start,title,kind] of [[0,"ESCALA FIXA","HC"],[12,"SINAPSE","BP"]]){
    g[start]=[title];
    for(let i=0;i<4;i++) {
      const r=start+2+i*2;g[r]=["Sem "+(i+1),"MT",kind];g[r+1]=["","N","","SC"];
    }
  }
  if(marked)g[79]=Array(10).fill("").concat("ESCALA_FIXA_PESSOAL_V1");
  return {f:g,r:g}
}
function fixture(id,configured){
  const container=new El("section"),body=new El("body"),nodes={fx:container};
  body.appendChild(container);
  const map=new Map([["fid",id],["gid",legacy],["fx-confirmed-v1",legacy],["fsw",'{"id":"old-switch","d":"2026-12-25"}']]);
  if(configured)map.set("fx-workbook-v2",id);
  if(id)map.set("agenda-fx-src-v1:"+id,JSON.stringify({id,title:configured?"Escala Fixa":"Gastos antigo",grid:grid(configured)}));
  let jobs=0;
  const weeks=()=>Array.from({length:4},()=>({mt:Array(7).fill(""),n:Array(7).fill("")}));
  const ctx=vm.createContext({
    b:{fxv:"sin",page:"fx"},v:"2026-12-22",document:{body,createElement:t=>new El(t),getElementById:id=>nodes[id]||null},
    h:(tag,cls,text)=>{const e=new El(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;},
    C:id=>nodes[id],z:()=>0,ue:x=>"R$ "+x,
    d:n=>String(n).padStart(2,"0"),c:s=>new Date(s+"T00:00:00Z"),n:["dom","seg","ter","qua","qui","sex","sáb"],
    pe:{HC:2000,SC:1840,BP:1700},t:{9:"#353"},fe:{HC:"#333",SC:"#111",BP:"#000"},
    ve:{sin:weeks(),ori:weeks()},he:null,ge:{},Fc:configured?[{d:"2026-12-22",t:"local",s:"ter",E:"HC",A:"SC"}]:null,
    navigator:{onLine:true},localStorage:{getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)},
    GID:()=>legacy,GLs:()=>[],GRecords:()=>[],confirm:()=>true,clearTimeout(){},setTimeout:()=>{jobs++;return jobs;},
    GC:()=>{throw Error("Renderização tentou acessar a rede")}
  });
  vm.runInContext(part("function FXMarker(","function GSelect("),ctx);
  vm.runInContext(part("function FXCopy(","var Oe,ze=[]"),ctx);
  return {container,body,map,ctx,jobs:()=>jobs}
}
function test(id,configured){
 const {container,body,map,ctx,jobs}=fixture(id,configured);
 ctx.FXSt.live=!!id;
 assert.doesNotThrow(()=>ctx.Le());
 assert.equal(container.all(e=>e.hasClass("fxw")).length,4);
 assert.equal(container.all(e=>e.hasClass("fxc")).length,56);
 assert.doesNotMatch(container.textContent,/Troca agendada/);
 assert.equal(container.all(e=>e.tagName==="button"&&e.hasClass("on"))[0].textContent,"Referência");
 if(id)assert.equal(container.all(e=>e.hasClass("fxc"))[0].textContent,"HC");
 const edit=container.all(e=>e.tagName==="button"&&e.textContent==="Editável")[0];
 assert.doesNotThrow(()=>edit.onclick());
 assert.equal(container.all(e=>e.hasClass("fxw")).length,4);
 assert.equal(container.all(e=>e.hasClass("fxc")).length,56);
 if(id)assert.equal(container.all(e=>e.hasClass("fxc"))[0].textContent,"BP");
 if(configured){
   assert.match(container.textContent,/Destino das edições: Escala Fixa/);
   assert.match(container.textContent,/Local diferente: Sinapse HC, agenda SC/);
   const n=jobs();container.all(e=>e.hasClass("fxc"))[0].onclick();
   assert.equal(ctx.ve.ori[0].mt[0],"L");
   assert.equal(jobs(),n+1);
 }else{
   assert.match(container.textContent,id?/antes de editar/:/Escolha a planilha/);
   container.all(e=>e.hasClass("fxc"))[0].onclick();
   assert.match(body.textContent,/Planilha independente da Escala Fixa/);
   assert.equal(ctx.ve.ori[0].mt[0],id?"BP":"");
 }
 assert.equal(map.get("gid"),legacy);
 assert.match(map.get("fsw"),/old-switch/);
}
test("",false);test(legacy,false);test(personal,true);
console.log("OK: Referência e Editável renderizam a grade pelo Le(), com ou sem vínculo e sem troca anual.");
