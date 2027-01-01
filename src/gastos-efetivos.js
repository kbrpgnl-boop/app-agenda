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
// Somente para o consolidado com diferença. Índices de grade começam em zero.
function GXExtra(D,t){
 var n=t===74?9:t===79?12:0,ext=n===9?33:37,name=Gf(D,ext,0);
 if(!n||!/^Fatura prévia(?: \((?=[^()]*\p{L})[\p{L}\p{N}]+(?:[ .-][\p{L}\p{N}]+)*\))?$/u.test(name))return null;
 var headers=new Set(),sums=Array(15).fill(0);
 for(var c=1;c<=12;c++){
  var h=Gf(D,40,c);
  if(c>n){if(h||Gf(D,t,c))return null;continue}
  if(!h||headers.has(h)||h!==Gf(D,1,c))return null;
  headers.add(h);
 }
 function cents(r,c){
  var v=GXNumber(D,r,c),k=Math.round(v*100);
  return v!==null&&Number.isSafeInteger(k)&&Math.abs(v*100-k)<1e-6?k:NaN;
 }
 for(var r=0;r<Math.min(100,D.f.length);r++){
  if(r!==ext&&/^fatura pr[eé]via(?:\s|\(|$)/i.test(Gf(D,r,0)))return null;
  if(r<41||r>=t)continue;
  var row=0;
  for(c=1;c<=13;c++){
   if(!Gf(D,r,c))continue;
   if(!Gf(D,r,0)||(c<=12&&(c>n||!Gf(D,t,c))))return null;
   var k=cents(r,c);row+=k;sums[c]+=k;
   if(!Number.isSafeInteger(row)||!Number.isSafeInteger(sums[c]))return null;
  }
  if(Gf(D,r,0)?row!==cents(r,14):!!Gf(D,r,14))return null;
 }
 var undated=Gf(D,t,13)?cents(t,13):0;
 if(undated!==sums[13])return null;
 var extra=0,upper=0,annual=undated;
 for(c=1;c<=n;c++){
  var present=!!Gf(D,t,c);
  if(!present&&!Gf(D,ext,c))continue;
  var amount=Gf(D,ext,c)?cents(ext,c):0;
  if(!Number.isSafeInteger(amount)||amount<0)return null;
  upper+=amount;
  if(!Number.isSafeInteger(upper))return null;
  // Previsão sem ciclo só participa da conferência da linha superior.
  if(!present)continue;
  var value=cents(t,c);
  if(value-sums[c]!==amount)return null;
  extra+=amount;annual+=value;
  if(!Number.isSafeInteger(extra)||!Number.isSafeInteger(annual))return null;
 }
 if(!extra||annual!==cents(t,14)||(Gf(D,ext,n+1)&&cents(ext,n+1)!==upper))return null;
 return {n:name,v:extra/100,undated:null,avg:null};
}
// Resumo conferido: o consolidado fecha com o total e não há erro de fórmula do cabeçalho ao total.
function GXError(x){return /^#[A-ZÀ-Ú]/i.test(x)}
// No formato de nove ciclos, o total antigo também fecha sem a antecipação.
// Não deduzir um valor da diferença entre as duas versões da planilha.
function GXBillUnverified(D,a){
 if(!a||a.invalid||a.terminal!==74||a.periods.length!==9)return false;
 function bill(label){return /^Fatura prévia(?: \((?=[^()]*\p{L})[\p{L}\p{N}]+(?:[ .-][\p{L}\p{N}]+)*\))?$/u.test(label)}
 if(a.rows.some(function(x){return bill(x.n)}))return false;
 if(!bill(Gf(D,33,0)))return true;
 var knownZero=GXNumber(D,33,10)===0;
 for(var c=1;c<=10;c++){
  if(!Gf(D,33,c)){if(c<10&&!knownZero)return true;continue}
  if(GXNumber(D,33,c)!==0)return true
 }
 return false
}
function GSummaryWhole(o,forCache){
 if(!o||!Array.isArray(o.f))return false;
 var a=GXAnnual(o);if(!a||a.invalid||(forCache&&GXBillUnverified(o,a)))return false;
 for(var r=40;r<=a.terminal;r++)for(var c=0;c<=14;c++)if(GXError(Gf(o,r,c)))return false;
 return true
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
 if(total===null)return {invalid:true};
 var delta=Math.round(total*100)-rows.reduce(function(sum,x){return sum+Math.round(x.v*100)},0);
 if(delta){
  var extra=GXExtra(D,r);
  if(!extra||Math.round(extra.v*100)!==delta)return {invalid:true};
  rows.push(extra);
 }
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
 var title=h("span","gx-quick-title");title.append(h("small","","Fora da tabela"),h("span","gx-quick-chevron","›"));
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
 var total=h("div","gx-detail-total");total.append(h("small","","Total fora da tabela"),h("b","",ue(data.total)));sheet.appendChild(total);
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
// Detalhamento somente leitura: mesma coluna e mesmas linhas da tabela principal.
// Valores formatados em centavos, sem somar números de ponto flutuante.
function GCardCents(value){
 var s=String(value==null?"":value).trim().replace(/\u2212/g,"-");
 if(/^(?:R\$\s*)?[-–—]$/.test(s))return 0;
 if(!s)return null;
 var sign=1,m=/^\((.*)\)$/.exec(s),signed=false;
 if(m){sign=-1;s=m[1].trim();signed=true}
 if(/^[+-]/.test(s)){if(signed)return null;sign=s[0]==="-"?-1:1;s=s.slice(1).trim();signed=true}
 s=s.replace(/^R\$\s*/,"");
 if(/^[+-]/.test(s)){if(signed)return null;sign=s[0]==="-"?-1:1;s=s.slice(1).trim()}
 var p=/^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(s);
 if(!p)p=/^(\d+)\.(\d{1,2})$/.exec(s);
 if(!p)return null;
 var whole=Number(p[1].replace(/\./g,"")),part=Number((p[2]||"").padEnd(2,"0"));
 var cents=whole*100+part;
 return Number.isSafeInteger(cents)?sign*cents:null
}
function GCardBreakdown(D,c){
 if(!D||!Array.isArray(D.f)||D.f.length<2||!Number.isInteger(c)||c<2||c>6||!GIC(D,c))return null;
 var total=GCardCents(Gf(D,1,c)),rows=[],byName=new Map(),sum=0,missing=0,categoryRows=GCatRows(D);
 // Se a lista parar por ausência da fórmula B numa linha plausível de categoria, não confirme o total.
 var stop=categoryRows.length?categoryRows[categoryRows.length-1]+1:2;
 var incomplete=!!(D.r&&Gf(D,stop,0)&&!GRw(D,stop,1)&&(GCardCents(Gf(D,stop,1))!==null||Gf(D,stop,c)!==""));
 categoryRows.forEach(function(r){
  var name=Gf(D,r,0),formatted=Gf(D,r,c),raw=GRw(D,r,c);
  var fr=D.f[r],rr=D.r&&D.r[r],cached=D.off||D.cc||!D.r;
  // Na cópia, só uma célula explicitamente presente pode representar vazio/zero.
  var known=Array.isArray(fr)&&c<fr.length&&Object.prototype.hasOwnProperty.call(fr,c)||Array.isArray(rr)&&c<rr.length&&Object.prototype.hasOwnProperty.call(rr,c)||!cached&&Array.isArray(rr);
  var cents=formatted?GCardCents(formatted):raw===""&&known?0:null;
  if(cents===null){missing++;return}
  if(!cents)return;
  if(!Number.isSafeInteger(sum+cents)){missing++;return}
  var item=byName.get(name);
  if(item&&!Number.isSafeInteger(item.cents+cents)){missing++;return}
  sum+=cents;
  if(item){item.cents+=cents;item.lines++}
  else{item={name:name,cents:cents,lines:1};byName.set(name,item);rows.push(item)}
 });
 rows.sort(function(a,b){return b.cents-a.cents||a.name.localeCompare(b.name,"pt-BR")});
 return {name:Gf(D,0,c),total:total,rows:rows,sum:sum,missing:missing,incomplete:incomplete,ok:total!==null&&!missing&&!incomplete&&sum===total}
}
function GCardQuick(D,c,cur,tab){
 var name=Gf(D,0,c),shown=Gm(Gf(D,1,c)),data=GCardBreakdown(D,c)||{name:name,total:null,rows:[],sum:0,missing:1,ok:false},bt=h("button","g-card-quick");bt.type="button";
 bt.setAttribute("aria-haspopup","dialog");bt.setAttribute("aria-label",name+": "+shown+". Ver categorias");
 var title=h("span","gx-quick-title");title.append(h("small","",name),h("span","gx-quick-chevron","›"));
 bt.appendChild(title);bt.appendChild(h("b","",shown));
 bt.onclick=function(){GCardDialog(data,D,cur,tab,bt,shown)};return bt
}
function GCardDialog(data,D,cur,tab,trigger,shown){
 if(!data)return;
 var overlay=h("div","gmod gcycle-modal gx-detail-modal"),sheet=h("div","gcycle-sheet gx-detail-sheet g-card-detail");overlay.appendChild(sheet);
 sheet.setAttribute("role","dialog");sheet.setAttribute("aria-modal","true");sheet.setAttribute("aria-label","Gastos por cartão · "+data.name);
 var head=h("div","gcycle-head"),title=h("div"),close=h("button","gcycle-close","×");close.type="button";close.setAttribute("aria-label","Fechar detalhes");
 var label=cur?GCycleLabel(cur)+(cur.e&&!cur.pad&&!cur.gen?" "+cur.e.slice(0,4):""):String(tab||"").replace(/^Gastos\s+/i,"");
 title.appendChild(h("h3","",data.name));
 if(label)title.appendChild(h("p","gcycle-hint",label+(cur&&GCycleRange(cur)?" · "+GCycleRange(cur):"")));
 head.appendChild(title);head.appendChild(close);sheet.appendChild(head);
 var total=h("div","gx-detail-total");total.append(h("small","","Total do cartão na planilha"),h("b","",shown));sheet.appendChild(total);
 if(D.off||D.cc||!D.r)sheet.appendChild(h("div","sm","Dados disponíveis na cópia salva; podem estar desatualizados."));
 if(data.rows.length){
  var list=h("div","gx-detail-list");
  data.rows.forEach(function(x){GXRow(list,x.name,x.cents/100,x.lines>1?x.lines+" linhas da mesma categoria":"")});
  sheet.appendChild(list)
 }else if(data.ok)sheet.appendChild(h("p","sm","Nenhum gasto neste cartão neste ciclo."));
 var sum=h("div","gx-detail-total");sum.append(h("small","","Soma das categorias"+(data.missing||data.incomplete?" legíveis":"")),h("b","",ue(data.sum/100)));sheet.appendChild(sum);
 if(!data.ok){
  var note="Não foi possível conferir a composição do total com os dados disponíveis.";
  if(data.missing)note+=" "+data.missing+" "+(data.missing===1?"valor não pôde ser lido.":"valores não puderam ser lidos.");
  if(data.incomplete)note+=" A lista de categorias pode estar incompleta: faltou a fórmula de identificação de uma linha."; 
  if(data.total!==null&&!data.missing&&!data.incomplete&&Number.isSafeInteger(data.total-data.sum))note+=" Diferença entre o total informado e a soma: "+ue((data.total-data.sum)/100)+".";
  var warn=h("p","gx-detail-note",note+" Confira a planilha; nenhum valor foi ajustado.");
  warn.setAttribute("role","status");sheet.appendChild(warn)
 }else sheet.appendChild(h("p","gx-detail-note","A soma das categorias confere com o total informado."));
 function dismiss(){overlay.remove();if(trigger&&trigger.isConnected)trigger.focus({preventScroll:true})}
 close.onclick=dismiss;overlay.onclick=function(ev){if(ev.target===overlay)dismiss()};
 sheet.onkeydown=function(ev){if(ev.key==="Escape"){ev.preventDefault();dismiss()}else if(ev.key==="Tab"){ev.preventDefault();close.focus({preventScroll:true})}};
 document.body.appendChild(overlay);close.focus({preventScroll:true})
}
function GCardSection(e,D,cur,tab){
 var ch=h("div","gchips g-card-grid");
 for(var c=2;c<=6;c++)if(GIC(D,c))ch.appendChild(GCardQuick(D,c,cur,tab));
 if(ch.children.length){var box=h("div","sh");box.appendChild(h("h4","","Gastos por cartão"));box.appendChild(h("div","gcategory-hint","Toque em um cartão para ver as categorias"));box.appendChild(ch);e.appendChild(box)}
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
   if([0,1,3].some(function(i){return !GTextSafe(v[i])}))throw Error("Preencha categoria, descrição e origem com texto simples.");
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
