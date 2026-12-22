"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const s=fs.readFileSync(__dirname+"/index.html","utf8");
const a=s.indexOf("async function rA(bd){"),b=s.indexOf("var HJ=null",a);
assert(a>=0&&b>a);
class El {
 constructor(tag,cls,txt){this.tagName=tag;this.className=cls;this.children=[];this.style={};this.txt=txt||"";this.value="";this.disabled=false;}
 appendChild(e){this.children.push(e);return e}
 set textContent(t){this.txt=String(t);this.children=[]}
 get textContent(){return this.txt+this.children.map(x=>x.textContent).join(" ")}
 setAttribute(){}
 focus(){}
 all(pred){return [...(pred(this)?[this]:[]),...this.children.flatMap(x=>x.all(pred))]}
}
(async()=>{
 let approved=false,requests=[],notice=[],ctx;
 const root=new El("div");
 ctx=vm.createContext({el:(...args)=>new El(...args),wm:t=>notice.push(t),pad:n=>String(n).padStart(2,"0"),window:{__googleMode:v=>v||"auto"},localStorage:{setItem(){}},confirm:()=>true,
 api:async(p,o)=>{
  requests.push({p,o});
  if(p==="/app/aparelhos"){
   if(!approved)throw Object.assign(new Error("Novo aparelho"),{code:"aprovacao_necessaria"});
   return {itens:[{id:"x",nome:"Aparelho",eu:true,visto:Date.now()/1000,tipo:"Android"}]}
  }
  assert.equal(p,"/app/aprovacao-aparelho");
  const d=JSON.parse(o.body);
  if(d.acao==="solicitar")return {estado:"aguardando"};
  assert.equal(d.codigo,"12345678");approved=true;return {estado:"aprovado"};
 }});
 vm.runInContext(s.slice(a,b),ctx);
 await ctx.rA(root);await new Promise(r=>setImmediate(r));
 assert.match(root.textContent,/Autorizar este aparelho/);
 const find=(t)=>root.all(e=>e.tagName==="button"&&e.textContent===t)[0];
 assert.equal(find("Trocar a chave (desconecta TODOS)").style.display,"none");
 assert.equal(requests[0].o.force,1);
 await find("Solicitar código no Telegram").onclick();await new Promise(r=>setImmediate(r));
 assert.match(root.textContent,/Confira o Telegram/);
 await find("Autorizar aparelho").onclick();await new Promise(r=>setImmediate(r));assert.match(root.textContent,/Digite os 8 dígitos/);
 assert.equal(requests.length,2);
 root.all(e=>e.tagName==="input")[0].value="12345678";
 await find("Autorizar aparelho").onclick();await new Promise(r=>setImmediate(r));
 assert.match(root.textContent,/Aparelho \(este aparelho\)/);assert.match(notice.join(" "),/autorizado/);
 assert.equal(find("Trocar a chave (desconecta TODOS)").style.display,"");
 console.log("OK: novo aparelho solicita código, valida, e abre painel; existente acessa normalmente.");
})().catch(e=>{console.error(e);process.exitCode=1});
