function GXNumber(D,r,c){
 var s=Gf(D,r,c);
 if(/^(?:R\$\s*)?[-–—]$/.test(s.trim()))return 0;
 if(!/^[+-]?(?:R\$\s*)?[\d.,]+$/.test(s.trim()))return null;
 var n=Ue(s);return Number.isFinite(n)?n:null
}
function GXMonthlyBase(D){
 var cents=0,found=false;
 for(var r=2;r<=41;r++){
  var raw=Gf(D,r,1);if(!raw)continue;
  var n=GXNumber(D,r,1);if(n===null)return null;
  found=true;cents+=Math.round(n*100)
 }
 return found?cents/100:null
}
function GXMonthly(D){
 if(Gf(D,0,13)!=="Despesas efetivas fora da tabela principal")return null;
 var h=["Categoria","Descrição","Valor","Origem"];
 if(h.some(function(x,i){return Gf(D,1,13+i)!==x})||Gf(D,39,13)!=="TOTAL FORA DA TABELA")return {invalid:true};
 var rows=[];
 for(var r=2;r<39;r++){
  var c=Gf(D,r,13),d=Gf(D,r,14),o=Gf(D,r,16),v=GXNumber(D,r,15);
  if(c||d||o||Gf(D,r,15)){if(!c||v===null)return {invalid:true};rows.push({c:c,d:d,o:o,v:v})}
 }
 var total=GXNumber(D,39,15),sum=rows.reduce(function(a,x){return a+Math.round(x.v*100)},0);
 return total===null||Math.round(total*100)!==sum?{invalid:true}:{rows:rows,total:total,effective:Gf(D,40,13)==="TOTAL EFETIVO DO CICLO"?GXNumber(D,40,15):null};
}
function GXAnnual(D){
 if(Gf(D,39,0)!=="Gastos efetivos consolidados")return null;
 var h=["Sem mês informado","Total anual","Média dos meses","% do total"];
 if(Gf(D,40,0)!=="Categoria"||h.some(function(x,i){return Gf(D,40,13+i)!==x}))return {invalid:true};
 var rows=[],r;
 for(r=41;r<Math.min(D.f.length,100);r++){
  var label=Gf(D,r,0);
  if(label==="TOTAL EFETIVO"||label==="TOTAL GASTO EFETIVO")break;
  if(!label)continue;
  var total=GXNumber(D,r,14);
  if(total===null)return {invalid:true};
  rows.push({n:label,v:total,undated:GXNumber(D,r,13),avg:GXNumber(D,r,15)});
 }
 if(r>=Math.min(D.f.length,100))return {invalid:true};
 var total=GXNumber(D,r,14),undated=GXNumber(D,r,13),periods=[];
 if(total===null||Math.round(total*100)!==rows.reduce(function(sum,x){return sum+Math.round(x.v*100)},0))return {invalid:true};
 for(var c=1;c<=12;c++){
  var l=Gf(D,40,c),v=GXNumber(D,r,c);
  if(l)periods.push({label:l,value:v,note:v===null?"Sem valor apurado":""})
 }
 var count=periods.filter(function(x){return x.value!==null}).length;
 rows.forEach(function(x){x.avg=count?x.v/count:null;x.pct=total?x.v/total:null});
 return {rows:rows,total:total,avg:count?total/count:null,count:count,undated:undated,periods:periods,terminal:r}
}
function GXRow(box,title,money,detail){
 var row=h("div","gcat"),rw=h("div","srw");
 rw.append(h("span","",title),h("b","",ue(money)));row.appendChild(rw);
 if(detail)row.appendChild(h("div","sm",detail));box.appendChild(row)
}
// Acesso direto ao detalhamento do ciclo, sem gravar nenhuma célula.
function GXQuickCard(data,D,cur,tab){
 var bt=h("button","gx-quick");bt.type="button";
 bt.setAttribute("aria-haspopup","dialog");bt.setAttribute("aria-label","Fora da tabela: "+ue(data.total)+". Ver detalhes");
 var title=h("span","gx-quick-title");title.appendChild(h("small","","Fora da tabela"),h("span","gx-quick-chevron","›"));
 bt.appendChild(title);bt.appendChild(h("b","",ue(data.total)));
 bt.onclick=function(){GXQuickDialog(data,D,cur,tab,bt)};return bt
}
function GXOriginLabel(origin){
 var s=String(origin||"").trim();
 if(/já no gasto total antigo/i.test(s))return "Já consta no gasto do orçamento";
 return s.replace(/\s*·\s*[A-Z]{1,2}\d+$/i,"").trim()
}
function GXQuickDialog(data,D,cur,tab,trigger){
 var overlay=h("div","gmod gcycle-modal gx-detail-modal"),sheet=h("div","gcycle-sheet gx-detail-sheet");overlay.appendChild(sheet);
 sheet.setAttribute("role","dialog");sheet.setAttribute("aria-modal","true");sheet.setAttribute("aria-label","Gastos extras e da reserva · detalhes");
 var head=h("div","gcycle-head"),title=h("div"),close=h("button","gcycle-close","×");close.type="button";close.setAttribute("aria-label","Fechar detalhes");
 var label=cur?GCycleLabel(cur)+(cur.e&&!cur.pad&&!cur.gen?" "+cur.e.slice(0,4):""):String(tab||"").replace(/^Gastos\s+/i,"");
 title.appendChild(h("h3","","Gastos extras e da reserva"));
 if(label)title.appendChild(h("p","gcycle-hint",label+(cur&&GCycleRange(cur)?" · "+GCycleRange(cur):"")));
 head.appendChild(title);head.appendChild(close);sheet.appendChild(head);
 var total=h("div","gx-detail-total");total.appendChild(h("small","","Total fora da tabela"),h("b","",ue(data.total)));sheet.appendChild(total);
 if(D.off||D.cc)sheet.appendChild(h("div","sm","Cópia salva neste aparelho."));
 if(!data.rows.length)sheet.appendChild(h("p","sm","Nenhum pagamento fora da tabela neste ciclo."));
 else{
  var list=h("div","gx-detail-list");
  data.rows.forEach(function(x){
   var desc=x.d&&x.d.trim().toLocaleLowerCase("pt-BR")!==x.c.trim().toLocaleLowerCase("pt-BR")?x.d:"";
   GXRow(list,x.c,x.v,[desc,GXOriginLabel(x.o)].filter(Boolean).join(" · "))
  });sheet.appendChild(list)
 }
 sheet.appendChild(h("p","gx-detail-note","Este valor já está incluído no gasto efetivo do ciclo."));
 function dismiss(){overlay.remove();if(trigger&&trigger.isConnected)trigger.focus({preventScroll:true})}
 close.onclick=dismiss;overlay.onclick=function(ev){if(ev.target===overlay)dismiss()};
 sheet.onkeydown=function(ev){if(ev.key==="Escape"){ev.preventDefault();dismiss()}else if(ev.key==="Tab"){ev.preventDefault();close.focus({preventScroll:true})}};
 document.body.appendChild(overlay);close.focus({preventScroll:true})
}
// Identifica a reserva pelo cabeçalho e pelas referências da fórmula, sem confundir pagamentos.
function GXReserveInfo(D){
 var header=null;
 for(var r=9;r<=11&&!header;r++)for(var c=7;c<=8;c++)if(/^reserva(?:\s*\(uso futuro\))?$/i.test(Gf(D,r,c).trim())){header={r:r,c:c};break}
 if(!header)return null;
 var total=GXNumber(D,header.r+1,header.c),formula=D.r?GRw(D,header.r+1,header.c).toUpperCase().replace(/\$/g,"").replace(/\s+/g,""):"";
 var refs=[],m=/^=SUM\(([IJ])(1[2-7]):\1(1[2-7])\)$/.exec(formula);
 if(m){for(var j=+m[2];j<=+m[3];j++)refs.push(m[1]+j)}
 else if(/^=[IJL]1[2-7](?:\+[IJL]1[2-7])*$/.test(formula))refs=formula.slice(1).split("+");
 if(!refs.length)return {rows:[],total:total,confirmed:false};
 var paid=new Set();
 for(var i=2;i<39;i++){var f=GRw(D,i,15).replace(/\$/g,"").toUpperCase();if(/^=[IJL]1[1-7]$/.test(f))paid.add(f.slice(1))}
 var rows=[],sum=0,verified=true,seen=new Set();
 refs.forEach(function(ref){
  if(seen.has(ref)){verified=false;return}seen.add(ref);
  var col=ref.charCodeAt(0)-65,row=Number(ref.slice(1))-1,label=Gf(D,row,col-1),raw=Gf(D,row,col),value=GXNumber(D,row,col);
  if(!label&&!raw)return;
  if(!label||value===null){verified=false;return}
  sum+=Math.round(value*100);
  if(!paid.has(ref))rows.push({label:label,row:row,col:col,value:value})
 });
 if(!verified||total===null||Math.abs(sum-Math.round(total*100))>0)return {rows:[],total:total,confirmed:false};
 return {rows:rows,total:rows.reduce(function(a,x){return a+Math.round(x.value*100)},0)/100,confirmed:true}
}
function GXReserveCard(e,D,tab){
 var data=GXReserveInfo(D);if(!data)return;
 var box=h("div","sh g-reserve");box.appendChild(h("h4","","Reserva programada"));
 if(data.total!==null)GXRow(box,data.confirmed?"Total reservado":"Total registrado na planilha",data.total);
 if(data.confirmed)data.rows.forEach(function(x){GRow(box,D,tab,x.label,x.row,x.col,true)});
 else box.appendChild(h("div","sm","Não foi possível confirmar a composição da reserva. Nenhum pagamento foi misturado aos itens programados."));
 e.appendChild(box)
}
function GXAddPayment(box,D,tab){
 if(!D.r||D.off||D.cc||!navigator.onLine||!D.sid||D.sid!==GID())return;
 var add=h("button","gx-add-payment","+ Registrar pagamento");add.type="button";
 add.onclick=function(){
  GMod("Pagamento fora da tabela",["Categoria (ex.: FIES)","Descrição","Valor","Origem (ex.: Reserva ou Conta)"],async function(v){
   var fresh=GS.d[tab];
   if(!fresh||fresh!==D||GID()!==D.sid||!navigator.onLine)throw Error("Sincronize e abra o ciclo novamente.");
   if([0,1,3].some(function(i){return !v[i]||v[i].length>140||/^[=+@'\-]/.test(v[i])}))throw Error("Preencha categoria, descrição e origem com texto simples.");
   var amount=Gnum(v[2]);
   if(!amount||!/^\d{1,9}(?:,\d{1,2})?$/.test(amount)||!(Ue(amount)>0))throw Error("Informe um valor positivo (ex.: 200,50).");
   var row=-1;
   for(var i=2;i<39;i++)if([13,14,15,16].every(function(c){return !Gf(D,i,c)&&!GRw(D,i,c)})){row=i;break}
   if(row<0)throw Error("Não há uma linha livre no bloco.");
   var vals=[v[0],v[1],amount,v[3]];
   var ok=await GSave(vals.map(function(x,i){return {tab:tab,r:row,c:13+i,val:x,old:""}}),D.sid);
   if(ok)wm("Pagamento registrado fora do orçamento do mês.");
  })
 };
 box.appendChild(add)
}
function GXEffective(data,base){
 if(!data||data.invalid)return null;
 var derived=base===null?null:Math.round(base*100+data.total*100)/100;
 if(data.effective!==null&&derived!==null&&Math.abs(data.effective-derived)>.005)return null;
 return data.effective!==null?data.effective:derived
}
function GXExpenseCard(e,D,data,base,tab){
 if(!data){if(D.cc||D.off)e.appendChild(h("p","sm","A cópia local não confirma se há despesas fora da tabela. Sincronize quando houver conexão."));return}
 var box=h("div","sh g-effective");box.appendChild(h("h4","","Gastos extras e da reserva"));
 if(data.invalid)box.appendChild(h("p","sm","Não foi possível confirmar o bloco de despesas efetivas."));
 else{
  data.rows.forEach(function(x){GXRow(box,x.c,x.v,[x.d,x.o].filter(Boolean).join(" · "))});
  GXRow(box,"Total fora da tabela",data.total);
  var derived=base===null?null:Math.round(base*100+data.total*100)/100;
  var effective=data.effective!==null?data.effective:derived;
  if(data.effective!==null&&derived!==null&&Math.abs(data.effective-derived)>.005){
   effective=null;box.appendChild(h("div","sm","O total efetivo não bate com a soma da tabela principal e das despesas adicionais."))
  }
  if(effective!==null)GXRow(box,"Gasto efetivo",effective,"Categorias da tabela principal + despesas fora da tabela. A base do ciclo pode incluir projeções.");
  box.appendChild(h("div","sm","Não altera o saldo nem os totais do orçamento do mês."));GXAddPayment(box,D,tab)
 }
 e.appendChild(box)
}
