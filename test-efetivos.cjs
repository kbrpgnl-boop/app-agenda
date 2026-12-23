"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const s=fs.readFileSync(__dirname+"/src/gastos-efetivos.js","utf8");
class El {
 constructor(tag,c,t){this.tag=tag;this.c=c;this.t=t||"";this.children=[];this.style={};}
 append(...x){this.children.push(...x)}
 appendChild(x){this.children.push(x)}
 get textContent(){return [this.t,...this.children.map(x=>x.textContent)].join(" ")}
}
let writes=[],mod,notice=[],D;
const g=vm.createContext({h:(...v)=>new El(...v),Gf:(d,r,c)=>String(d.f[r]?.[c]??""),GRw:(d,r,c)=>String(d.r[r]?.[c]??""),
 Ue:x=>Number(String(x).replace(/^R\$\s*/,"").replace(/\.(?=\d{3})/g,"").replace(",",".")),
 Gnum:s=>s,GID:()=>"fake-workbook",ue:x=>"R$ "+x,GStripR:()=>new El("scroll"),GMod:(_t,_l,save)=>{mod=save},
 navigator:{onLine:true},GS:{d:{}},GSave:async data=>{writes.push(Array.from(data));return true},wm:x=>notice.push(x)});
const gs=fs.readFileSync(__dirname+"/src/planilhas-selecao.js","utf8");vm.runInContext(gs.slice(gs.indexOf("function GTextSafe("),gs.indexOf("function Gnum(")),g);
vm.runInContext(s,g);
function sheet(){return {f:Array.from({length:100},()=>[]),r:Array.from({length:100},()=>[]),sid:"fake-workbook"}}
D=sheet();g.GS.d.fake=D;
D.f[0][13]="Despesas efetivas fora da tabela principal";["Categoria","Descrição","Valor","Origem"].forEach((x,i)=>D.f[1][13+i]=x);
["Saúde","Pagamento","100,00","Reserva"].forEach((x,i)=>D.f[2][13+i]=x);
D.f[39][13]="TOTAL FORA DA TABELA";D.f[39][15]="100,00";
// Reserva ativa: pagamentos antigos ficam fora, inclusive a coluna L do ciclo atual.
D.f[10][8]="Reserva (uso futuro)";D.f[11][8]="600";
D.r[11][8]="=J14+J15+J16+J17+L17";D.r[2][15]="=J13";
D.f[12][8]="Pagamento";D.f[12][9]="100";
D.f[13][8]="Reserva A";D.f[13][9]="200";
D.f[16][8]="Reserva B";D.f[16][9]="100";
D.f[16][10]="Suporte";D.f[16][11]="300";
D.f[13][10]="Despesa antiga";D.f[13][11]="100";
var inf=g.GXReserveInfo(D);assert.equal(inf.confirmed,true);assert.equal(inf.total,600);
assert.deepEqual(Array.from(inf.rows,x=>x.label),["Reserva A","Reserva B","Suporte"]);
D.r[11][8]="=SUM(J13:J17)";D.f[11][8]="400";
inf=g.GXReserveInfo(D);assert.equal(inf.confirmed,true);assert.equal(inf.total,300);assert.deepEqual(Array.from(inf.rows,x=>x.label),["Reserva A","Reserva B"]);
const old=sheet();old.f[9][7]="Reserva (uso futuro)";old.f[10][7]="150";old.r[10][7]="=SUM(I12:I16)";old.f[11][7]="Reserva antiga";old.f[11][8]="150";
assert.equal(g.GXReserveInfo(old).confirmed,true);assert.equal(g.GXReserveInfo(old).total,150);
old.r[10][7]="=75+75";assert.equal(g.GXReserveInfo(old).confirmed,false);
D.f[3][1]="R$ –";D.f[7][1]="-";D.f[2][1]="120";D.f[41][1]="80";D.f[10][7]="999";D.f[42][1]="10000";
assert.equal(g.GXMonthlyBase(D),200);
D.f[40][13]="TOTAL EFETIVO DO CICLO";D.f[40][15]="300,00";
const page=new El("section");g.GXExpenseCard(page,D,g.GXMonthly(D),200,"fake");
assert.match(page.textContent,/Gasto efetivo R\$ 300/);assert.match(page.textContent,/Não altera o saldo/);
const add=page.children[0].children.at(-1);add.onclick();
(async()=>{
 await assert.rejects(mod(["=SOMA(1)","Teste","25","Reserva"]),/texto simples/);
 await mod(["FIES","Parcela","25,10","Conta"]);
 assert.deepEqual(writes[0].map(x=>[x.r,x.c,x.old,x.val]),[[3,13,"","FIES"],[3,14,"","Parcela"],[3,15,"","25,10"],[3,16,"","Conta"]]);
 assert.match(notice[0],/registrado/);
 D.f[39][15]="99,00";assert.equal(g.GXMonthly(D).invalid,true);
 for(const y of [2026,2027]){
  const A=sheet();
  A.f[39][0]="Gastos efetivos consolidados";
  A.f[40]=["Categoria",...Array.from({length:12},(_,i)=>"Ciclo "+(i+1)),"Sem mês informado","Total anual","Média dos meses","% do total"];
  A.f[41][0]="Mercado";A.f[41][1]="200";A.f[41][14]="200";
  A.f[78][0]="FIES";A.f[78][13]=y===2026?"34":"0";A.f[78][14]=A.f[78][13];
  A.f[79][0]="TOTAL EFETIVO";A.f[79][1]="200";A.f[79][14]=y===2026?"234":"200";A.f[79][13]=A.f[78][13];
  A.f[81][0]="Carro no consolidado";A.f[81][14]="20";
  A.f[82][0]="Carro na conferência pessoal (referência)";A.f[82][14]="30";
  A.f[83][0]="Diferença de escopo (consolidado − conferência)";A.f[83][14]="-10";
  var out=g.GXAnnual(A);assert.equal(out.total,y===2026?234:200);assert.equal(out.periods.length,12);
  assert.equal(out.periods[1].value,null);
  assert.equal(out.avg,y===2026?234:200);assert.equal(out.count,1);
  assert.equal(out.rows.find(x=>x.n==="FIES").avg,y===2026?34:0);
 }
 assert.equal(g.GXMonthly(sheet()),null);assert.equal(g.GXAnnual(sheet()),null);
 console.log("OK: despesas separadas, sem dupla contagem, reserva protegida, lançamento via fila, resumo 2026/27 e compatibilidade.")
})().catch(e=>{console.error(e);process.exitCode=1});
