// Preferências de navegação locais; as escolhas financeiras são vinculadas à planilha.
var navSavedFinance=null,navLastTap=null;
function NavFinancialMode(mode){return mode==="sal"||mode==="res"?mode:"gas"}
function NavRestore(){
 try{
  var sv=JSON.parse(localStorage.getItem("agenda-nav")||"null");
  if(!sv)return;
  if(sv.f==="sin"||sv.f==="ori")b.fxv=sv.f;
  if(sv.v==="m"||sv.v==="w")b.view=sv.v;
  if(Number.isInteger(sv.y)&&sv.y>=1900&&sv.y<=2200&&Number.isInteger(sv.m)&&sv.m>=0&&sv.m<12&&sv.t&&Date.now()-sv.t<432e5){
   b.y=sv.y;b.m=sv.m;if(typeof sv.w==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(sv.w))b.ws=sv.w
  }
  var fs=sv.finance;
  if(fs&&fs.id&&fs.id===GID()){
   navSavedFinance=fs;
   b.gskSid=fs.id;if(typeof fs.s==="string"&&/^(?:20\d{2}-(?:0[1-9]|1[0-2])|[a-z]{3}|fix)$/.test(fs.s))b.gsk=fs.s;
   if(Number.isInteger(fs.y)&&fs.y>=2000&&fs.y<=2099)b.salY=fs.y
  }
  var old;try{old=localStorage.getItem("gsm")}catch(e){}
  b.salm=NavFinancialMode(sv.fm||old);
  if(sv.p==="sal"||sv.p==="fx")se(sv.p);else P()
 }catch(e){}
}
function NavStore(){
 try{
  var id=GID(),same=navSavedFinance&&navSavedFinance.id===id;
  var cycle=GS.sid===id&&GS.tab?GS.tab:same?navSavedFinance.c:null;
  var fs=id?{id:id,c:cycle,s:b.gsk||null,y:b.salY||null}:null;
  navSavedFinance=fs;
  localStorage.setItem("agenda-nav",JSON.stringify({p:b.page,v:b.view,f:b.fxv,y:b.y,m:b.m,w:b.ws||null,t:Date.now(),fm:NavFinancialMode(b.salm),finance:fs}))
 }catch(e){}
}
function NavPickCycle(){
 var mt=GS.mt||[],fs=navSavedFinance;
 // O ciclo salvo só vale se ainda constar no conjunto de abas da mesma planilha.
 if(!mt.some(function(x){return x.t===GS.tab})){
  var restore=fs&&fs.id===GS.sid&&mt.some(function(x){return x.t===fs.c});
  GS.tab=restore?fs.c:(mt.cur||{}).t||""
 }
}
function NavDoubleTap(page){
 var now=Date.now(),duplo=!!(navLastTap&&navLastTap.p===page&&now-navLastTap.at>=0&&now-navLastTap.at<=420);
 navLastTap=duplo?null:{p:page,at:now};
 return duplo
}
function NavResetFinance(){
 b.salm="gas";b.gchg=0;navSavedFinance=null;
 var mt=GS.mt||[];
 GS.tab=(mt.cur||{}).t||null;
 Re()
}
function GKey(n){n=String(n).trim();return/^hc.*ue|^ue/i.test(n)?"UE":/^hc/i.test(n)?"HC":/^(sert|sc).*fds/i.test(n)?"SCF":/^(sert|sc)/i.test(n)?"SC":/^bp/i.test(n)?"BP":""}
function GAg(B,year){var mi=M.indexOf(B.k);if(mi<0||"fix"===B.k||!/^20\d{2}$/.test(String(year))||b.mode!=="ok"||!Array.isArray(b.liveCov))return null;var yy=Number(year),nd=new Date(Date.UTC(yy,mi+1,0)).getUTCDate(),ct={},hasF=B.rows.some(function(r){return"SCF"===GKey(r.n)}),tt=0;for(var u=1;u<=nd;u++){var day=yy+"-"+d(mi+1)+"-"+d(u);if(!b.liveCov.some(function(range){return day>=range[0]&&day<range[1]}))return null}for(var u=1;u<=nd;u++){var ds=yy+"-"+d(mi+1)+"-"+d(u),wd=new Date(Date.UTC(yy,mi,u)).getUTCDay();E(ds).forEach(function(x){var o=O(x);if(!o)return;var k=o.loc;"SC"===k&&hasF&&(0===wd||6===wd)&&(k="SCF");ct[k]=(ct[k]||0)+o.w;tt+=o.w})}return tt?ct:null}
function GN(x){return String(x).replace(".",",")}
function GAgH(AG,rw,cur){if(!AG)return null;var k=GKey(rw.n);if(!k)return null;var n=AG[k]||0;return h("small","gag"+((isNaN(cur)?0:cur)!==n?" d":""),"agenda: "+GN(n))}
function GAgB(D,tab,B,AG){var x=h("div");if(!AG||!D.r)return x;var ch=[];B.rows.forEach(function(rw){var k=GKey(rw.n);if(!k||Gcalc(D,rw.r,B.t+1))return;var n=AG[k]||0,cu=Ue(Gf(D,rw.r,B.t+1));if((isNaN(cu)?0:cu)!==n)ch.push({tab:tab,r:rw.r,c:B.t+1,val:GN(n),old:Gr(D,rw.r,B.t+1).trim()})});if(!ch.length){x.appendChild(h("div","sm","Quantidades iguais às da agenda."));return x}var bt=h("button","btn2","Usar agenda ("+ch.length+(1===ch.length?" diferença":" diferenças")+")");bt.onclick=async function(){bt.disabled=!0;try{var rs=await GSave(ch,D.sid);rs&&wm("Quantidades da agenda salvas")}catch(e2){bt.disabled=!1;wm(String(e2&&e2.message||e2),1)}};x.appendChild(bt);return x}
function GWait(){GS.wt||(GS.wt=setInterval(function(){b.mcp&&(clearInterval(GS.wt),GS.wt=0,"sal"===b.page&&Re())},400))}
function GRetry(){var x=h("button","btn2","Tentar de novo");x.onclick=function(){GS.err="";GS.et="";GS.tabs=null;GS.stale=1;Re()};return x}
function GLegacyBlocks(D){var out=[];for(var n=1;n<Math.min(D.f.length,84);n++)[0,6].forEach(function(t){if("Total"!==Gf(D,n,t))return;var hd=Gf(D,n-1,t),nm,k;if(/^M[êe]s\s*-\s*/i.test(hd)){nm=hd.replace(/^M[êe]s\s*-\s*/i,"");k=nm.slice(0,3).toLowerCase()}else if(/fixo/i.test(hd)){nm="Fixo";k="fix"}else return;var c=n+2;while(c<D.f.length&&c<n+40&&!/^Total Plant/i.test(Gf(D,c,t)))c++;var rows=[];for(var s=n+2;s<c;s++){var u=Gf(D,s,t);u&&!/^Institui/i.test(u)&&rows.push({r:s,n:u})}var lab={};for(var q=n;q<c+3&&q<D.f.length;q++){var ix=GPE.indexOf(GNorm(Gf(D,q,t+3)));if(!(ix<0))for(var g=q+1;g<=q+3&&g<D.f.length;g++){var mv=Gf(D,g,t+3);if(""===mv||GPE.indexOf(GNorm(mv))>=0)continue;if(!isNaN(Ue(mv))){lab[ix]=[g,t+3];break}}}out.push({n:nm,k:k,t:t,top:n,rows:rows,tr:c,lab:lab})});return out}
var GANualNames=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
function GAnnual(D){
 if(Gf(D,318,5)!=="SALARIO_ANUAL_V1")return null;
 var out=[],previews=[],year=null;
 var status=["Registrado","Projeção","Sem histórico","Estimativa pela agenda"];
 for(var mi=0;mi<14;mi++){
  var preview=mi>=12, month=mi%12;
  var hrow=319+mi*21,end=hrow+21;
  var heading=/^Mês - ([^ ]+) (20\d{2})$/.exec(Gf(D,hrow,0));
  var st=Gf(D,hrow,5);
  var valid=heading&&heading[1]===GANualNames[month]&&
   (preview?(heading[2]===String(Number(year)+1)&&st==="Prévia pela agenda"):
    ((year===null||year===heading[2])&&status.includes(st)));
  if(!valid){if(preview)break;return []}
  if(!preview)year=heading[2];
  var top=hrow+1,tr=top+2,rows=[],lab={};
  while(tr<end&&!/^Total Plant/i.test(Gf(D,tr,0)))tr++;
  if(!preview&&st!=="Sem histórico"&&(Gf(D,top,0)!=="Total"||tr===end))return [];
  for(var r=top+2;r<tr;r++){
   var nm=Gf(D,r,0);if(nm&&!/^Institui/i.test(nm))rows.push({r:r,n:nm});
  }
  for(var q=top;q<Math.min(end,tr+3);q++){
   var ix=GPE.indexOf(GNorm(Gf(D,q,3)));
   if(ix<0)continue;
   for(var t=q+1;t<Math.min(end,q+4);t++){
    var amt=Gf(D,t,3);
    if(amt&&GPE.indexOf(GNorm(amt))<0&&!isNaN(Ue(amt))){lab[ix]=[t,3];break}
   }
  }
  (preview?previews:out).push({annual:true,preview:preview,year:heading[2],month:month,k:heading[2]+"-"+String(month+1).padStart(2,"0"),n:heading[1]+" "+heading[2],
   status:st,t:0,top:top,rows:rows,tr:tr,lab:lab});
 }
 var all=previews.length===2?out.concat(previews):out;
 // A competência anterior é opcional e jamais altera o ano principal.
 if(Gf(D,297,5)==="SALARIO_ANTERIOR_V1"){
  var ph=/^Mês - Dezembro (20\d{2})$/.exec(Gf(D,298,0)), ps=Gf(D,298,5);
  var ok=ph&&Number(ph[1])===Number(year)-1&&status.includes(ps);
  var pt=299, pe=318, pr=pt+2, prows=[], plab={};
  while(pr<pe&&!/^Total Plant/i.test(Gf(D,pr,0)))pr++;
  if(ps!=="Sem histórico"&&(Gf(D,pt,0)!=="Total"||pr===pe))ok=false;
  if(ok){
   for(var x=pt+2;x<pr;x++){var nm=Gf(D,x,0);if(nm&&!/^Institui/i.test(nm))prows.push({r:x,n:nm})}
   for(var q=pt;q<Math.min(pe,pr+3);q++){
    var ix=GPE.indexOf(GNorm(Gf(D,q,3)));if(ix<0)continue;
    for(var z=q+1;z<Math.min(pe,q+4);z++){
     var amt=Gf(D,z,3);
     if(amt&&GPE.indexOf(GNorm(amt))<0&&!isNaN(Ue(amt))){plab[ix]=[z,3];break}
    }
   }
   all.unshift({annual:true,previous:true,year:ph[1],month:11,k:ph[1]+"-12",
    n:"Dezembro "+ph[1],status:ps,t:0,top:pt,rows:prows,tr:pr,lab:plab});
  }else all.previousInvalid=true;
 }else if(/^SALARIO_ANTERIOR_/.test(Gf(D,297,5))||/^Mês - Dezembro /.test(Gf(D,298,0)))all.previousInvalid=true;
 return all;
}
function GVS(e){var tab="Salário",D=GS.d[tab];if(!D)return void GINFO(e,GS.err?"Não deu para ler a planilha: "+GS.err+".":"Lendo a planilha…",GS.err?GRetry():null);var annual=GAnnual(D),bl=annual===null?GLegacyBlocks(D):annual;
// Mês de fora do ano (anterior ou prévia) que some numa leitura: cai num mês do ano, avisa, e volta se reaparecer.
var lost=b.gskLost;
if(lost&&(lost.id!==D.sid||lost.to!==b.gsk))b.gskLost=lost=null;
if(lost&&bl.some(function(x){return x.k===lost.k})){b.gsk=lost.k;b.salY=Number(lost.k.slice(0,4));b.gskLost=lost=null}
var selectedBefore=bl.find(function(x){return x.k===b.gsk})||(!b.gsk&&bl.find(function(x){return x.previous&&x.k===v.slice(0,7)}));
GOff(e,selectedBefore&&selectedBefore.previous?Object.assign({},D,{r:null}):D);
if(annual!==null&&!bl.length)return void GINFO(e,"O histórico anual está incompleto ou fora do formato esperado. Não foi usada a tabela antiga como substituto.");
var year=annual===null?null:(bl.find(function(x){return x.annual&&!x.preview&&!x.previous})||{}).year;
if(annual&&annual.previousInvalid)GINFO(e,"Competência anterior indisponível: espelho inválido.");
var workbookYears=String(GS.title||"").match(/\b20\d{2}\b/g)||[];
var visibleYear=year||(workbookYears.length===1?workbookYears[0]:null);
var vy=Number(visibleYear);
if(vy&&b.gskSid===D.sid&&b.salY&&[(vy-1)+"-12",(vy+1)+"-01",(vy+1)+"-02"].indexOf(b.gsk)>=0&&String(b.salY)===b.gsk.slice(0,4)&&!bl.some(function(x){return x.k===b.gsk})){
 lost=b.gskLost={id:D.sid,k:b.gsk,to:null};
 b.gsk=annual===null?null:v.slice(0,4)===visibleYear?v.slice(0,7):visibleYear+(b.salY<vy?"-01":"-12");b.salY=vy
}
var requestedKey=/^20\d{2}-\d{2}$/.test(b.gsk||"")?b.gsk:String(b.salY)+"-"+String(M.indexOf(b.gsk)+1).padStart(2,"0");
if(visibleYear&&b.salY&&String(b.salY)!==visibleYear&&!bl.some(function(x){return (x.preview||x.previous)&&x.k===requestedKey}))return void GINFO(e,"A planilha selecionada é de "+visibleYear+", não de "+b.salY+". Selecione a planilha de gastos do ano solicitado.",
 (function(){var bt=h("button","btn2","Trocar planilha");bt.onclick=function(){b.gchg=1;Re()};return bt})());
if(year&&b.gsk&&!/^\d{4}-\d{2}$/.test(b.gsk)){
 var pick=M.indexOf(b.gsk);if(pick>=0)b.gsk=(b.salY?String(b.salY):year)+"-"+String(pick+1).padStart(2,"0");
}
if(!b.gsk||(!bl.some(function(x){return x.k===b.gsk})&&!(year&&b.gsk==="fix"&&GLegacyBlocks(D).some(function(x){return x.k==="fix"})))){
 var cur=year?(bl.some(function(x){return x.previous&&x.k===v.slice(0,7)})?v.slice(0,7):year+v.slice(4,7)):M[+v.slice(5,7)-1].slice(0,3);
 b.gsk=(bl.find(function(x){return x.k===cur})||bl.find(function(x){return x.k!=="fix"})||bl[0]||{}).k;
}
b.gskSid=D.sid;
if(lost){lost.to=b.gsk;GINFO(e,GMonthNames[Number(lost.k.slice(5))-1]+" "+lost.k.slice(0,4)+" não veio na última leitura desta planilha. Mostrando outro mês; ele volta quando a planilha trouxer de novo.")}
if(annual===null)bl.sort(function(a,c){var o=["nov","dez","jan","fev","mar","abr","mai","jun","jul","ago","set","out"];return"fix"===a.k?1:"fix"===c.k?-1:o.indexOf(a.k)-o.indexOf(c.k)});
b.gso=bl.map(function(x){return x.k});
if(year){
 var fx=GLegacyBlocks(D).find(function(x){return x.k==="fix"});if(fx){bl=bl.concat([fx]);b.gso=bl.map(function(x){return x.k});}}
GPeriodNav(e,bl,bl.findIndex(function(x){return x.k===b.gsk}),{
 label:function(x){return x.k==="fix"?"Fixo":x.annual||!visibleYear?x.n:x.n+" "+visibleYear},
 cardLabel:function(x){return x.annual&&!x.preview&&!x.previous?GMonthNames[x.month]:x.n},
 detail:function(x){return x.k==="fix"?"Valores fixos":x.previous?"Competência anterior · consulta":x.preview?"Prévia pela agenda":"Competência"},
 badge:function(){return ""},action:"Trocar competência do salário",prev:"Competência anterior",next:"Próxima competência",
 dialog:"Escolher competência do salário",close:"Fechar lista de competências",
 heading:"Salário"+(visibleYear?" · "+visibleYear:""),hint:"Escolha a competência",empty:"Nenhuma competência disponível nesta planilha.",
 extra:function(x){return x.k==="fix"},pick:function(x){b.gskLost=null;b.gsk=x.k;if(x.annual)b.salY=Number(x.year);else if(year&&x.k==="fix")b.salY=Number(year);Re()}
});
var B=bl.find(function(x){return x.k===b.gsk});
if(!B)return void GINFO(e,"Esse mês ainda não está na aba Salário.");
if(B.previous){
 D=Object.assign({},D,{r:null});
 GINFO(e,B.n+" · Competência anterior. Consulta apenas.");
 var espelho=Gf(D,297,7);if(/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(espelho))GINFO(e,"Espelho atualizado em "+espelho.replace("T"," ").slice(0,16)+" UTC.");
}
if(B.preview){
 GINFO(e,B.n+" · Prévia pela agenda, fora do ano principal. Consulta apenas.");
 if(!B.rows.length||!(Ue(Gf(D,B.tr,1))>0))return void GINFO(e,"Nenhum plantão registrado na prévia. Valores ainda indisponíveis.");
 D=Object.assign({},D,{r:null});
}
if(B.status==="Sem histórico")return void GINFO(e,B.n+" · Sem histórico disponível. Valores não registrados, não equivalem a zero.");
if(B.status==="Estimativa pela agenda")GINFO(e,B.n+" · Estimativa pela agenda. Não é um valor confirmado.");
else if(B.status==="Projeção")GINFO(e,B.n+" · Projeção. Não é um valor confirmado.");var t=B.t,o=h("div","sh");o.appendChild(h("div","sm",B.n+" · a receber"));var bg=h("div","big");bg.appendChild(GVal(D,tab,B.top,t+3,"A receber",!0));o.appendChild(bg);var qt=Gf(D,B.tr,t+1),md=Gf(D,B.tr+1,t+1);o.appendChild(h("div","sm","Bruto "+Gm(Gf(D,B.top,t+1))+" · "+(qt?qt+" plantões":"plantões não registrados")+(md?" · média "+Gm(md):"")));e.appendChild(o);
var ib=h("div","sh"),AG=(B.annual||B.k==="fix")?null:GAg(B,visibleYear);ib.appendChild(h("h4","","Plantões por instituição"));ib.appendChild(GAgB(D,tab,B,AG));B.rows.forEach(function(rw){var x=h("div","gpl"),l=h("div","gpn");l.appendChild(h("span","",rw.n.replace(/\s+$/,"").replace(/^Sertaozinho/,"Sertãozinho")));var vb=h("small");vb.appendChild(GVal(D,tab,rw.r,t+2,rw.n.trim()+" · valor",!0));l.appendChild(vb);var ah=GAgH(AG,rw,Ue(Gf(D,rw.r,t+1)));ah&&l.appendChild(ah);x.appendChild(l);var q=Ue(Gf(D,rw.r,t+1));if(0===q&&0===Ue(Gf(D,rw.r,t+2)))x.classList.add("z");if(D.r&&!Gcalc(D,rw.r,t+1)){var st=h("div","gst"),mi=h("button","","−"),pl=h("button","","+"),nm=h("span","gq",Gf(D,rw.r,t+1)||(B.annual?"–":"0"));mi.onclick=function(){GStep(tab,rw.r,t+1,-1)};pl.onclick=function(){GStep(tab,rw.r,t+1,1)};nm.onclick=function(){GEd(rw.n.trim()+" · quantidade",[{lab:"Quantidade",tab:tab,r:rw.r,c:t+1,raw:Gr(D,rw.r,t+1),shown:B.annual&&/^=\d+(?:[,.]\d+)?\+N\("Agenda"\)$/.test(Gr(D,rw.r,t+1))?String(Ue(Gf(D,rw.r,t+1))).replace(".",","):null}])};st.appendChild(mi);st.appendChild(nm);st.appendChild(pl);x.appendChild(st)}else{var nm2=h("div","gq",Gf(D,rw.r,t+1)||"–");x.appendChild(nm2)}ib.appendChild(x)});e.appendChild(ib);
var dv=h("div","sh");dv.appendChild(h("h4","","Divisão do líquido"));GRow(dv,D,tab,"Líquido",B.top,t+4,!0);
var difLiq=Ue(Gf(D,B.top,t+3))-Ue(Gf(D,B.top,t+4));
if(Number.isFinite(difLiq))dv.appendChild(h("div","sm","Diferença no líquido: "+ue(difLiq)));
GRow(dv,D,tab,"Líquido após FIES",B.top+1,t+4,!0);[[0,"Uso pessoal"],[1,"Guardar"],[4,"Carro",1],[5,"Reserva",1],[2,"CDB",1],[3,"Dólar",1],[6,"BTC",1],[7,"FIES",1]].forEach(function(p){var L=B.lab[p[0]];if(L){GRow(dv,D,tab,p[1],L[0],L[1],!0,!!p[2]);
if(p[0]===0){
 var usoAjustado=Ue(Gf(D,L[0],L[1]+1));
 if(Number.isFinite(usoAjustado))dv.appendChild(h("div","sm","Uso pessoal ajustado: "+ue(usoAjustado)));
}
}});e.appendChild(dv);
if(!B.preview&&!B.previous){var sm=document.createElement("details"),su=document.createElement("summary");su.textContent="Simulação por salário total";su.className="gsm";sm.appendChild(su);var wr=h("div","gtw"),tb=document.createElement("table");tb.className="gtb";for(var r=0;r<16&&r<D.f.length;r++){if(!Gf(D,r,0))continue;var tr=document.createElement("tr");for(var c=0;c<8;c++){var td=document.createElement("td");if(0===c)td.textContent=Gf(D,r,c);else td.appendChild(GVal(D,tab,r,c,Gf(D,r,0)+" · "+(Gf(D,0,c)||"coluna "+c),!1));tr.appendChild(td)}tb.appendChild(tr)}wr.appendChild(tb);sm.appendChild(wr);e.appendChild(sm)};
e.appendChild(h("div","sm",(GS.busy?"Atualizando… ":"")+"Totais e divisão são calculados pela planilha. "+(B.previous?"Consulta apenas.":"Use − e + para as quantidades; toque no número para digitar (ex.: 10,5).")+"")).style.cssText="font-size:12px;color:var(--mut);padding:2px 4px"}
function Re(){var e=C("sal");e.textContent="";if(GSEG(e)){if(window.__sn)window.__sn();return}b.salk||(b.salk=M[+v.slice(5,7)-1]);var a=h("div","chs");ze.forEach(function(e){var n=h("button",b.salk===e.k?"on":"","fix"===e.k?"Fixo":e.n.slice(0,3));n.onclick=function(){b.salk=e.k,Re()},a.appendChild(n),"fix"===e.k&&function(){var g=h("button","edit"===b.salk?"on":"","Editável");g.onclick=function(){b.salk="edit",Re()},a.appendChild(g)}()}),function(){var q=h("button","real"===b.salk?"on":"","Agenda");q.onclick=function(){b.salk="real",Re()},a.appendChild(q)}(),e.appendChild(a);if("real"===b.salk)return void ReR(e);var n=ze.filter(function(e){return e.k===("edit"===b.salk?"fix":b.salk)})[0];if(!n){var t=h("div","sh");return t.appendChild(h("div","sm","Esse mês ainda não está na aba Salário da planilha.")),void e.appendChild(t)}"fix"===n.k&&(n=FXS(n,"edit"===b.salk?"ori":"sin"),"edit"===b.salk&&(n.n="Fixo (Editável)"));var o=h("div","sh");o.appendChild(h("div","sm",n.n+" · a receber")),o.appendChild(h("div","big",ue(n.rec))),o.appendChild(h("div","sm","Bruto "+ue(n.tot)+" · "+String(n.q).replace(".",",")+" plantões · média "+ue(n.med)+(n.ag?" · "+n.ag:""))),e.appendChild(o);var i=h("div","sh");i.appendChild(h("h4","","Por instituição")),n.loc.forEach(function(e){var a=h("div","srw");a.appendChild(h("span","",e[0]+" · "+String(e[1]).replace(".",","))),a.appendChild(h("b","",ue(e[2]))),i.appendChild(a)}),e.appendChild(i);var r=h("div","sh");function l(e,a,n){var t=h("div","srw"+(n?" sub":""));t.appendChild(h("span","",e)),t.appendChild(h("b","",ue(a))),r.appendChild(t)}r.appendChild(h("h4","","Divisão do líquido")),l("Líquido após FIES",n.liq),l("Uso pessoal",n.uso),l("Guardar",n.gua),l("Carro",n.carro,!0),l("Reserva",n.res,!0),l("CDB",n.cdb,!0),l("Dólar",n.dol,!0),n.btc&&l("BTC",n.btc,!0),e.appendChild(r),e.appendChild(h("div","sm",Ae()+" "+(n._fx||"Os valores mudam na planilha, não aqui."))).style.cssText="font-size:12px;color:var(--mut);padding:2px 4px"}function Ie(e){var a=0,n=0;e.addEventListener("touchstart",function(e){a=e.touches[0].clientX,n=e.touches[0].clientY},{passive:!0}),e.addEventListener("touchend",function(e){var t=e.changedTouches[0].clientX-a,o=e.changedTouches[0].clientY-n;Math.abs(t)>60&&Math.abs(t)>1.5*Math.abs(o)&&G(t<0?1:-1)},{passive:!0})}(function(){var vt0=document.getElementById("vtog");if(vt0)vt0.onclick=function(){C(b.view==="m"?"vw":"vm").click()};var bs=[].slice.call(document.querySelectorAll("#nav button"));function bo(){var p=document.getElementById("botp");return!!(p&&p.classList.contains("on"))}function nv(){var ap=document.getElementById("app"),nb=document.getElementById("nav");if(ap&&nb){var vv=window.visualViewport,vh=Math.min(innerHeight,vv&&vv.scale<=1.01?vv.height:innerHeight),ovf=nb.getBoundingClientRect().bottom+8-vh;if(ovf>1&&ovf<200)ap.style.bottom=((parseFloat(ap.style.bottom)||0)+ovf)+"px"}var vt=document.getElementById("vtog");if(vt){vt.style.display=b.page==="ag"&&!bo()?"":"none";var m=b.view==="m";if(vt.dataset.v!==b.view){vt.dataset.v=b.view;vt.firstChild.innerHTML=m?'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 12.5h8M8 16h8"/>':'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16M15 4v16"/>';vt.title=m?"Ver semana":"Ver mês"}}var cur=bo()?"bot":b.page;bs.forEach(function(x){x.classList.toggle("on",x.dataset.p===cur)})}bs.forEach(function(x){x.onclick=function(){var p=x.dataset.p,duplo=NavDoubleTap(p);if(p==="aj"){window.__aj();return}if(p==="bot"){if(!bo())window.__bot();nv();return}var wb=bo();if(wb){if(typeof window.__botClearClinical==="function")window.__botClearClinical();document.getElementById("botp").classList.remove("on");try{localStorage.removeItem("botp")}catch(e){}}if(b.page!==p)se(p);if(duplo&&p==="ag"){b.view="m";C("tod").click()}else if(duplo&&p==="sal")NavResetFinance();nv()}});window.addEventListener("resize",function(){var a=document.getElementById("app");if(a)a.style.bottom="";nv()});nv();setInterval(function(){document.hidden||nv()},1000)})(),window.__aj=function e(){var a=C("drawer");a.textContent="",a.appendChild(h("h2","","Ajustes")),a.appendChild(h("h3","","Aparência"));var n=h("div","seg");[["auto","Auto"],["light","Claro"],["dark","Escuro"]].forEach(function(a){var t=h("button",le()===a[0]?"on":"",a[1]);t.onclick=function(){!function(e){try{localStorage.setItem(ie,e)}catch(e){}re(e)}(a[0]),e()},n.appendChild(t)}),a.appendChild(n),a.appendChild(h("h3","","Ordem dos ícones"));var nl=h("div");function nr(){nl.textContent="";var nb=document.getElementById("nav"),bt=[].slice.call(nb.querySelectorAll("button"));bt.forEach(function(x,i){var rw=h("div","srw");rw.appendChild(h("span","",x.getAttribute("aria-label")||x.dataset.p));var bx=h("span");[["↑",-1],["↓",1]].forEach(function(q){var bb=h("button","gsb",q[0]);bb.style.marginLeft="6px";bb.onclick=function(){var j=i+q[1];if(j<0||j>=bt.length)return;var arr=bt.map(function(y){return y.dataset.p}),tt=arr[i];arr[i]=arr[j];arr[j]=tt;try{localStorage.setItem("nvo",JSON.stringify(arr))}catch(z){}NVO();nr()};bx.appendChild(bb)});rw.appendChild(bx);nl.appendChild(rw)})}nr();a.appendChild(nl);
