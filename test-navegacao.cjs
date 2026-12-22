"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const html=fs.readFileSync(__dirname+"/index.html","utf8");
function part(a,b){let i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert(i>=0&&j>i);return html.slice(i,j)}
const smoke=part('function P(){FXV();','vistosMarcaTempo();');
assert.match(smoke,/window\.__sn/);
assert.match(html,/function Re\(\).*?GSEG\(e\).*?window\.__sn/);
class Button{
 constructor(p){this.dataset={p};this.on=false;this.classList={toggle:(_,v)=>this.on=v,contains:()=>this.on,remove:()=>this.on=false}}
 click(){this.onclick()}
}
const saved = new Map();
let currentYearSheet="gastos-fixture-2026";
const present=[{t:"Gastos 12/11 - 11/12"},{t:"Gastos 12/12 - 11/01"}];
present.cur=present[1];
function create(){
 let ctx, render=0,day=0,time=5000;
 const ag=new Button("ag"),fin=new Button("sal"),fx=new Button("fx"),bot=new Button("bot"),aj=new Button("aj");
 const known=[ag,fin,fx,bot,aj],todos={click(){let b=ctx.b;day++;b.page="ag";b.m=11;b.y=2026;b.sel=null;ctx.P()}};
 const win={addEventListener(){},__aj(){},__bot(){}};
 ctx=vm.createContext({document:{getElementById:()=>null,querySelectorAll:()=>known}, window:win,
  localStorage:{setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k)||null},
  Date:{now:()=>time},setInterval(){},navigator:{onLine:true},C:id=>id==="tod"?todos:null,
  b:{page:"ag",view:"w",fxv:"sin",y:2026,m:1,sel:null},GS:{sid:currentYearSheet,mt:present,tab:null},
  GID:()=>currentYearSheet, Q(){}, P(){render++;if(win.__sn)win.__sn()},Re(){render++;if(win.__sn)win.__sn()}
 });
 vm.runInContext(part("// Preferências de navegação locais;",'a.appendChild(h("div","sm","Versão do ap'),ctx);
 vm.runInContext(part('function se(e){','function FXV(){'),ctx);
 vm.runInContext(part('(function(){var vt0=',',window.__aj=function'),ctx);
 vm.runInContext('NavRestore();window.__sn=NavStore;NavPickCycle();',ctx);
 return {ctx,ag,fin,fx,bot,aj,advance:n=>time+=n, renders:()=>render,today:()=>day};
}
// Sem alterar as abas reais, simula o evento de clique instalado nos ícones.
let start=create(),c=start.ctx;
start.fin.click();assert.equal(c.b.page,"sal");assert.equal(c.b.salm,"gas");
for(const mode of ["sal","res","gas"]){
 c.b.salm=mode;c.b.gsk="2026-11";c.b.salY=2026;c.GS.tab=present[0].t;c.Re();
 start=create();c=start.ctx;
 assert.equal(c.b.page,"sal");assert.equal(c.b.salm,mode);
 assert.equal(c.b.gsk,"2026-11");assert.equal(c.GS.tab,present[0].t);
}
c.b.salm="res";c.Re();
start.fin.click();assert.equal(c.b.salm,"res");assert.equal(c.GS.tab,present[0].t);
start.advance(500);start.fin.click();assert.equal(c.b.salm,"res");
start.advance(160);start.fin.click();assert.equal(c.b.salm,"gas");assert.equal(c.GS.tab,present.cur.t);
start=create();c=start.ctx;assert.equal(c.b.salm,"gas");assert.equal(c.GS.tab,present.cur.t);
c.b.view="w";c.b.m=1;
start.ag.click();assert.equal(c.b.page,"ag");assert.equal(c.b.view,"w");assert.equal(c.b.m,1);assert.equal(start.today(),0);
start.advance(160);start.ag.click();assert.equal(c.b.view,"m");assert.equal(c.b.m,11);assert.equal(start.today(),1);
start.advance(160);start.ag.click();assert.equal(start.today(),1);
start.aj.click();start.ag.click();assert.equal(start.today(),1);
c.GS.tab=present[0].t;c.b.salm="sal";start.fin.click();c.Re();
currentYearSheet="gastos-fixture-2027";
start=create();c=start.ctx;
assert.equal(c.b.salm,"sal");assert.equal(c.GS.tab,present.cur.t);assert.equal(c.b.gsk,undefined);
c.GS.tab="Aba excluída";c.NavPickCycle();assert.equal(c.GS.tab,present.cur.t);
console.log("OK: recarga preserva Salário/Gastos/Resumo e período por arquivo, dois toques nos ícones e toque simples não resetam indevidamente.");
