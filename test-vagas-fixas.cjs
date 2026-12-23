"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const {fixture,livre,troca}=require("./test-vagas-fixas-fixture.cjs");
const s=fs.readFileSync(__dirname+"/src/bot-interface.js","utf8");
const a=s.indexOf("var DOW="),b=s.indexOf("function fixaPanel(",a);
assert(a>=0&&b>a);
class El{
 constructor(tag,cls,txt){this.tag=tag;this.className=cls;this.txt=txt||"";this.children=[];this.style={}}
 get textContent(){return this.txt+this.children.map(x=>x.textContent).join(" ")}
 set textContent(v){this.txt=v;this.children=[]}
 appendChild(c){this.children.push(c);return c}
 all(fn){return (fn(this)?[this]:[]).concat(this.children.flatMap(x=>x.all(fn)))}
}
const panelCalls=[];
const c=vm.createContext({document:{createElement:t=>new El(t)},el:(...x)=>new El(...x),fixaPanel:(...args)=>panelCalls.push(args)});
vm.runInContext(s.slice(a,b),c);
const parsed=JSON.parse(JSON.stringify(c.fxParseOffers(fixture)));
const wk={dom:0,seg:1,ter:2,qua:3,qui:4,sex:5,"sáb":6};
assert.deepEqual(parsed.sections.map(x=>x.kind),["livre","troca"]);
assert.equal(parsed.sections[0].rows.length,11);assert.equal(parsed.sections[1].rows.length,10);
for(const [i,expected] of [[0,livre],[1,troca]]){
 const rows=parsed.sections[i].rows.map(e=>[e.dw,e.turno,e.loc,e.sems,e.qtd,e.proxima,e.semProxima,e.fixo]);
 assert.deepEqual(rows,expected.map(r=>[wk[r[0]],r[1],r[2],r[3],r[4],r[5],r[6],r[7]||null]));
}
assert.equal(parsed.sections[0].rows.reduce((n,x)=>n+x.qtd,0),28);assert.equal(parsed.sections[1].rows.reduce((n,x)=>n+x.qtd,0),38);
// Data da consulta não é recalculada nem precisa de referência da data local.
const root=new El("div","bc",fixture);c.fxDecor(root);
assert.equal(root.all(x=>x.className==="fixed-offer"||x.className==="fxr fixed-offer").length,21);
const rows=root.all(x=>x.className==="fxr fixed-offer");
assert.match(rows[0].textContent,/14 vagas/);assert.match(rows[0].textContent,/25\/12 \(S1\)/);
assert.match(rows[11].textContent,/8 vagas/);assert.match(rows[11].textContent,/Fixo atual: Hospital Gama/);
assert.match(root.textContent,/28 vagas em 11 grupos/);assert.match(root.textContent,/38 vagas em 10 grupos/);
rows[11].onclick();assert.equal(panelCalls[0][3].kind,"troca");assert.equal(panelCalls[0][3].offer.qtd,8);
const missing="🔁 Escala FIXA do Sinapse: HORÁRIO VAGO em horário onde você já é fixo em OUTRO hospital (para trocar)\nQUARTA\n• qua MT 7–19 · Hospital teste · Sem 1, 3\n⚠ Texto sem formato reconhecido";
const partial=c.fxParseOffers(missing).sections[0].rows[0];assert.equal(partial.qtd,null);assert.equal(partial.proxima,null);assert.equal(partial.fixo,null);
const incomplete=new El("div","bc",missing);c.fxDecor(incomplete);
assert.match(incomplete.textContent,/Quantidade não informada/);assert.match(incomplete.textContent,/Próxima data não informada/);assert.match(incomplete.textContent,/Fixo atual não informado/);assert.match(incomplete.textContent,/Texto sem formato reconhecido/);
assert.equal(c.fxParseOffers("• sex MT 7–19 · Teste · Sem 1").sections[0].kind,"desconhecida");
console.log("OK vagas fixas: 21 grupos, 28 vagas sem fixo + 38 para troca, dias/semanas/data/hospital preservados e campos ausentes não inferidos.");
