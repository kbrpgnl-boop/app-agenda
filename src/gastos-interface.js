function GNorm(s){return String(s||"").trim().toLowerCase()}
function GIC(D,c){var n=Gf(D,0,c);return!!n&&!/^sal[aá]rio/i.test(n)}
function GFind(D,lab,c0,c1,r0){for(var r=r0||0;r<D.f.length;r++)for(var c=c0;c<=c1;c++)if(GNorm(Gf(D,r,c))===lab)for(var k=1;k<=3;k++){var x=Gf(D,r+k,c);if(""!==x&&!isNaN(Ue(x)))return{r:r+k,c:c,v:x}}return null}
function GVal(D,tab,r,c,lab,money,saveSub){var s=Gf(D,r,c),x=h("span","",money?Gm(s):s||"–");if(D.r&&!Gcalc(D,r,c)){x.className="ged";x.onclick=function(){GEd(lab,[{lab:lab,tab:tab,r:r,c:c,raw:Gr(D,r,c)}],saveSub)}}else x.onclick=function(){wm("Calculado pela planilha, não dá para editar aqui")};return x}
function GRow(box,D,tab,lab,r,c,money,sub,saveSub){var x=h("div","srw"+(sub?" sub":""));x.appendChild(h("span","",lab.charAt(0).toUpperCase()+lab.slice(1)));var bb=h("b");bb.appendChild(GVal(D,tab,r,c,lab,money,saveSub));x.appendChild(bb);box.appendChild(x)}
function GLTot(hr,vc,last){var L=GL(vc),p=[];for(var r=hr+1;r<=last;r++)p.push(L+(r+1));return p.length?"="+p.join("+"):"=0"}
function GLA(box,D,tab,hr,lc,vc,rows,saveSub){var bar=h("div","gact gla"),ad=h("button","","＋ Adicionar"),rm=h("button","","− Remover");ad.onclick=function(){GLAdd(D,tab,hr,lc,vc,rows,saveSub)};rm.onclick=function(){GLRem(D,tab,hr,lc,vc,rows,saveSub)};rows.length||(rm.disabled=!0);if(!D.r){ad.disabled=!0;rm.disabled=!0}bar.appendChild(ad);bar.appendChild(rm);box.appendChild(bar)}
function GLAdd(D,tab,hr,lc,vc,rows,saveSub){var nr=rows.length?rows[rows.length-1]+1:hr+1;if(Gf(D,nr,lc)||Gf(D,nr,vc))return void wm("A linha logo abaixo da lista não está vazia. Adicione pela planilha.",1);var m=h("div","gmod"),bx=h("div");m.appendChild(bx);m.onclick=function(ev){ev.target===m&&m.remove()};bx.appendChild(h("h3","","Adicionar item"));bx.appendChild(h("label","","Nome"));var i1=document.createElement("input");i1.type="text";i1.autocomplete="off";bx.appendChild(i1);bx.appendChild(h("label","","Valor (pode deixar em branco)"));var i2=document.createElement("input");i2.type="text";i2.inputMode="decimal";i2.autocomplete="off";bx.appendChild(i2);var act=h("div","gact"),cn=h("button","","Cancelar");cn.onclick=function(){m.remove()};var sv=h("button","pri","Salvar");sv.onclick=async function(){var nm=i1.value.trim();if(!GTextSafe(nm))return void wm("Digite um nome em texto simples (sem fórmula).",1);var vl=i2.value.trim(),vn=vl?Gnum(vl):"";if(vl&&!vn)return void wm("Valor inválido, ex.: 49,90",1);var ch=[{tab:tab,r:nr,c:lc,val:nm,old:Gr(D,nr,lc).trim()}];vn&&ch.push({tab:tab,r:nr,c:vc,val:vn,old:Gr(D,nr,vc).trim()});ch.push({tab:tab,r:hr,c:vc,val:GLTot(hr,vc,nr),old:Gr(D,hr,vc).trim()});sv.disabled=!0;try{var sent=await (saveSub||GSave)(ch,D.sid);m.remove();sent&&wm("Item adicionado")}catch(x){sv.disabled=!1;wm("Não consegui salvar: "+(x&&x.message||GErr(x)),1)}};act.appendChild(cn);act.appendChild(sv);bx.appendChild(act);document.body.appendChild(m);setTimeout(function(){i1.focus()},50)}
function GLRem(D,tab,hr,lc,vc,rows,saveSub){var m=h("div","gmod"),bx=h("div");m.appendChild(bx);m.onclick=function(ev){ev.target===m&&m.remove()};bx.appendChild(h("h3","","Remover item"));bx.appendChild(h("div","sm","Toque no item que quer tirar da lista."));rows.forEach(function(r,i){var bt=h("button","gtabit"),l=h("span","",Gf(D,r,lc));bt.appendChild(l);bt.appendChild(h("small","",Gm(Gf(D,r,vc))));bt.onclick=async function(){if(!confirm('Remover "'+Gf(D,r,lc)+'" da lista? Os itens de baixo sobem uma linha.'))return;var ch=[],last=rows[rows.length-1];function pu(rr,c,val){val!==Gr(D,rr,c).trim()&&ch.push({tab:tab,r:rr,c:c,val:val,old:Gr(D,rr,c).trim()})}for(var k=i;k<rows.length-1;k++){pu(rows[k],lc,Gr(D,rows[k+1],lc).trim());pu(rows[k],vc,Gr(D,rows[k+1],vc).trim())}pu(last,lc,"");pu(last,vc,"");ch.push({tab:tab,r:hr,c:vc,val:GLTot(hr,vc,rows.length>1?rows[rows.length-2]:hr),old:Gr(D,hr,vc).trim()});try{var sent=await (saveSub||GSave)(ch,D.sid);m.remove();sent&&wm("Item removido")}catch(x){wm("Não consegui salvar: "+(x&&x.message||GErr(x)),1)}};bx.appendChild(bt)});var act=h("div","gact"),cn=h("button","","Fechar");cn.onclick=function(){m.remove()};act.appendChild(cn);bx.appendChild(act);document.body.appendChild(m)}
function GMod(ti,fs,ok){var m=h("div","gmod"),bx=h("div"),ins=[];m.appendChild(bx);m.onclick=function(ev){ev.target===m&&m.remove()};bx.appendChild(h("h3","",ti));fs.forEach(function(f){bx.appendChild(h("label","",f));var i=document.createElement("input");i.type="text";i.autocomplete="off";ins.push(i);bx.appendChild(i)});var act=h("div","gact"),cn=h("button","","Cancelar");cn.onclick=function(){m.remove()};var sv=h("button","pri","Salvar");sv.onclick=async function(){sv.disabled=!0;try{await ok(ins.map(function(i){return i.value.trim()}));m.remove()}catch(x){sv.disabled=!1;wm("Não consegui salvar: "+(x&&x.message||GErr(x)),1)}};act.appendChild(cn);act.appendChild(sv);bx.appendChild(act);document.body.appendChild(m);setTimeout(function(){ins[0].focus()},50)}
function GPick(ti,its,ask,fn){var m=h("div","gmod"),bx=h("div");m.appendChild(bx);m.onclick=function(ev){ev.target===m&&m.remove()};bx.appendChild(h("h3","",ti));bx.appendChild(h("div","sm","Toque no item que quer tirar."));its.forEach(function(it){var bt=h("button","gtabit");bt.appendChild(h("span","",it.t));bt.appendChild(h("small","",it.s||""));bt.onclick=async function(){if(!confirm(ask.replace("%",it.t)))return;try{await fn(it);m.remove()}catch(x){wm("Não consegui salvar: "+(x&&x.message||GErr(x)),1)}};bx.appendChild(bt)});var act=h("div","gact"),cn=h("button","","Fechar");cn.onclick=function(){m.remove()};act.appendChild(cn);bx.appendChild(act);document.body.appendChild(m)}
function GBar(box,D,a,b,hasRm){var bar=h("div","gact gla"),ad=h("button","","＋ Adicionar"),rm=h("button","","− Remover");ad.onclick=a;rm.onclick=b;if(!D.r){ad.disabled=!0;rm.disabled=!0}hasRm||(rm.disabled=!0);bar.appendChild(ad);bar.appendChild(rm);box.appendChild(bar)}
function GRw(D,r,c){return String(Gr(D,r,c)||"").trim()}
function GCatRows(D){var a=[];for(var r=2;r<D.f.length;r++){if(!Gf(D,r,0))break;if(D.r&&!/^[=+]\s*C\d+/i.test(Gr(D,r,1)))break;a.push(r)}return a}
function GCA(box,D,tab){var rows=GCatRows(D),last=rows[rows.length-1];GBar(box,D,function(){var nr=last+1,vz=!0;for(var c=0;c<=6;c++)(Gf(D,nr,c)||GRw(D,nr,c))&&(vz=!1);if(!vz)return void wm("A linha abaixo da última categoria não está vazia. Adicione pela planilha.",1);GMod("Nova categoria",["Nome"],async function(v){if(!GTextSafe(v[0]))throw new Error("Digite um nome em texto simples (sem fórmula).");var n=nr+1,ch=[{tab:tab,r:nr,c:0,val:v[0],old:""},{tab:tab,r:nr,c:1,val:"=C"+n+"+D"+n+"+E"+n+"+G"+n+"+F"+n,old:""}];for(var c=2;c<=6;c++)ch.push({tab:tab,r:nr,c:c,val:"0",old:""});for(c=2;c<=6;c++){var raw=GRw(D,1,c);raw[0]==="="&&ch.push({tab:tab,r:1,c:c,val:raw+"+"+GL(c)+n,old:raw})}var sent=await GSave(ch,D.sid);sent&&wm("Categoria adicionada")})},function(){GPick("Remover categoria",rows.map(function(r){return{t:Gf(D,r,0).trim(),s:Gm(Gf(D,r,1)),r:r}}),'Remover "%" da planilha? A última categoria da lista ocupa o lugar dela. Fórmulas que apontem para essas linhas precisam de conferência.',async function(it){var ch=[];function pu(r,c,val){val!==GRw(D,r,c)&&ch.push({tab:tab,r:r,c:c,val:val,old:GRw(D,r,c)})}[0,2,3,4,5,6].forEach(function(c){it.r!==last&&pu(it.r,c,GRw(D,last,c));pu(last,c,"")});pu(last,1,"");if(!ch.length)throw new Error("nada a mudar");var sent=await GSave(ch,D.sid);sent&&wm("Categoria removida")})},rows.length>1)}
function GRSum(D){for(var r=10;r<=17;r++){var raw=GRw(D,r,8);if(/^=[A-Z]+\d+(\+[A-Z]+\d+)*$/.test(raw))return{r:r,raw:raw}}return null}
function GRA(box,D,tab,rv){GBar(box,D,function(){var sl=null;for(var r=10;r<=17&&!sl;r++)[[8,9],[10,11]].forEach(function(p){!sl&&!Gf(D,r,p[0])&&!Gf(D,r,p[1])&&!GRw(D,r,p[0])&&!GRw(D,r,p[1])&&(sl={r:r,lc:p[0],vc:p[1]})});if(!sl)return void wm("Não há espaço livre no bloco da Reserva. Adicione pela planilha.",1);GMod("Novo item da reserva",["Nome","Valor (pode deixar em branco)"],async function(v){if(!GTextSafe(v[0]))throw new Error("Digite um nome em texto simples (sem fórmula).");var vn=v[1]?Gnum(v[1]):"";if(v[1]&&!vn)throw new Error("Valor inválido, ex.: 500");var ch=[{tab:tab,r:sl.r,c:sl.lc,val:v[0],old:""}];vn&&ch.push({tab:tab,r:sl.r,c:sl.vc,val:vn,old:""});var sm=GRSum(D);sm&&ch.push({tab:tab,r:sm.r,c:8,val:sm.raw+"+"+GL(sl.vc)+(sl.r+1),old:sm.raw});var sent=await GSave(ch,D.sid);sent&&wm(sm?"Item adicionado e somado na reserva":"Item adicionado (a soma da reserva não foi alterada)")})},function(){GPick("Remover item da reserva",rv.map(function(p){return{t:p[0].trim(),s:Gm(Gf(D,p[1],p[2])),r:p[1],vc:p[2]}}),'Remover "%" da reserva? Só apaga nome e valor desse item.',async function(it){var ch=[{tab:tab,r:it.r,c:it.vc-1,val:"",old:GRw(D,it.r,it.vc-1)}];GRw(D,it.r,it.vc)&&ch.push({tab:tab,r:it.r,c:it.vc,val:"",old:GRw(D,it.r,it.vc)});var sm=GRSum(D);if(sm){var cell=GL(it.vc)+(it.r+1),tm=sm.raw.slice(1).split("+"),nt=tm.filter(function(x){return x!==cell});nt.length!==tm.length&&ch.push({tab:tab,r:sm.r,c:8,val:nt.length?"="+nt.join("+"):"=0",old:sm.raw})}var sent=await GSave(ch,D.sid);sent&&wm("Item removido")})},rv.length)}
function GEd(title,fl,saveSub){var D=GS.d[fl[0].tab],m=h("div","gmod"),box=h("div");m.appendChild(box);m.onclick=function(ev){ev.target===m&&m.remove()};box.appendChild(h("h3","",title));var ins=[];fl.forEach(function(f){var ro=!D.r||f.ro;box.appendChild(h("label","",f.lab+(ro?" · calculado pela planilha":"")));var inp=document.createElement("input");inp.type="text";inp.autocomplete="off";inp.autocapitalize="off";inp.value=f.shown!=null?f.shown:/^=?0?$/.test(f.raw.trim())?"":f.raw;inp.disabled=ro;box.appendChild(inp);var pvw=h("div","sm");function pv(){var s=Gsum(inp.value);pvw.textContent=s==null||!/[+*\-\/]/.test(inp.value.replace(/^=/,""))?"":"= "+ue(s)}pv();inp.oninput=pv;box.appendChild(pvw);if(!ro){var row=h("div","gadd"),ad=document.createElement("input");ad.type="text";ad.inputMode="decimal";ad.placeholder="+ somar valor";var bt=h("button","","＋");bt.onclick=function(){var t=Gnum(ad.value);if(!t)return void wm("Digite um valor, ex.: 49,90",1);var cu=inp.value.trim();inp.value=cu?("="===cu.charAt(0)?cu:"="+cu)+"+"+t:"="+t;ad.value="";pv()};row.appendChild(ad);row.appendChild(bt);box.appendChild(row)}ins.push([f,inp,ro])});var act=h("div","gact"),cn=h("button","","Cancelar");cn.onclick=function(){m.remove()};var sv=h("button","pri","Salvar");sv.onclick=async function(){var ch=[],invalid=false;ins.forEach(function(p){if(p[2])return;var t=p[1].value.trim(),o=p[0].raw.trim();if(p[0].pre){t=t.replace(/^=/,"")||"0";if(null==Gsum(t)){invalid=true;return}t=p[0].pre+(/[+\-*\/]/.test(t)?"("+t+")":t);o=p[0].full}if(""===t)t="0";else if("="!==t.charAt(0)){if(/^[\d.,\s]+[+\-*\/][\d.,+\-*\/()\s]*$/.test(t))t="="+t;else if(Gnum(t))t=Gnum(t);else {invalid=true;return}}if(!p[0].pre&&t!==o&&t!==p[0].shown&&t.charAt(0)==="="&&Gsum(t)===null){invalid=true;return}if(t!==o&&t!==p[0].shown&&!(/^=?0?$/.test(o)&&"0"===t))ch.push({tab:p[0].tab,r:p[0].r,c:p[0].c,val:t,old:o})});if(invalid)return void wm("Valor inválido, ex.: 49,90",1);if(!ch.length)return void m.remove();sv.disabled=!0;sv.textContent="Salvando…";try{var rs=await (saveSub||GSave)(ch,D.sid);m.remove();rs&&wm("Salvo na planilha")}catch(x){sv.disabled=!1;sv.textContent="Salvar";wm(String(x&&x.message||x),1)}};act.appendChild(cn);act.appendChild(sv);box.appendChild(act);document.body.appendChild(m);var f0=m.querySelector("input:not(:disabled)");f0&&setTimeout(function(){f0.focus()},50)}
async function GSave(ch,id){
 var key=GEnq(id,ch);
 if(!navigator.onLine){
  wm("Sem conexão: alteração guardada neste aparelho.");if(GID()===id)Re();return false
 }
 await GSync(id);
 var sent=localStorage.getItem(key)===null;
 if(!sent&&!GSQStatus[id])wm("Alteração guardada. Sincronize ao voltar para esta planilha.",1);
 if(GID()===id)Re();
 return sent;
}

function GStep(tab,r,c,dl){
 var D=GS.d[tab];if(!D||!D.sid||!D.r)return;
 var id=D.sid,cur=Ue(Gf(D,r,c)),n=Math.max(0,(isNaN(cur)?0:cur)+dl), val=String(n).replace(".",",");
 var old=Gr(D,r,c).trim();if(old===val)return;
 try{GEnq(id,[{tab:tab,r:r,c:c,val:val,old:old}])}
 catch(e){return void wm(e.message,1)}
 if(navigator.onLine){
  clearTimeout(GSQTimers[id]);
  GSQTimers[id]=setTimeout(function(){delete GSQTimers[id];GSync(id)},800);
 }else wm("Sem conexão: alteração guardada neste aparelho.");
 if(GID()===id)Re();
}

function GINFO(e,t,x){var s=h("div","sh");s.appendChild(h("div","sm",t));if(x)s.appendChild(x);e.appendChild(s);return s}
function GSEG(e){b.salm=NavFinancialMode(b.salm);var s=h("div","gseg");s.setAttribute("role","group");s.setAttribute("aria-label","Finanças");[["sal","Salário"],["gas","Gastos"],["res","Resumo anual"]].forEach(function(p){var x=h("button",b.salm===p[0]?"on":"",p[1]);x.type="button";x.setAttribute("aria-pressed",String(b.salm===p[0]));x.onclick=function(){b.salm=p[0];try{localStorage.setItem("gsm",p[0])}catch(z){}Re()};s.appendChild(x)});e.appendChild(s);if("est"===b.salm)return!1;GV(e);return!0}
function GV(e){if(!GID()||b.gchg){var s=GINFO(e,b.gchg?"Planilhas de gastos salvas neste aparelho. Toque numa para trocar, ou cole o link de outra para adicionar.":"Cole o link da planilha Gastos (do Google Planilhas). Ele fica salvo só neste aparelho.");b.gchg&&GLst(s);var i=document.createElement("input");i.type="text";i.placeholder="https://docs.google.com/spreadsheets/d/…";i.className="gin";s.appendChild(i);var bt=h("button","btn2","Salvar link");bt.onclick=function(){var m=/\/d\/([\w-]{20,})/.exec(i.value)||/^([\w-]{30,})$/.exec(i.value.trim());if(!m)return void wm("Link não reconhecido",1);GLn(m[1],"");GGo(m[1])};s.appendChild(bt);if(b.gchg){var cb=h("button","btn2","Cancelar");cb.onclick=function(){b.gchg=0;Re()};s.appendChild(cb)}return}if(!b.mcp){GPref();GBan(e);GWait();"sal"===b.salm?GVS(e):"res"===b.salm?GVR(e):GVG(e);return void GTroca(e)}GEns();GBan(e);"sal"===b.salm?GVS(e):"res"===b.salm?GVR(e):GVG(e);GTroca(e)}
function GTroca(e){if(e.querySelector(".gcurrent-period"))return;var x=h("button","btn2","Trocar planilha / ano");x.type="button";x.onclick=function(){b.gchg=1;Re()};e.appendChild(x)}
// Falta do orçamento. A coluna U não pertence às despesas N:Q.
function GF2027(title,tab){
 if(title!=="Gastos 2027")return false;
 if(tab==="Gastos Padrão")return true;
 var m=/^Gastos 01\/(0[1-9]|1[0-2]) - (\d\d)\/\1$/.exec(tab);
 return !!m&&+m[2]===new Date(Date.UTC(2027,+m[1],0)).getUTCDate()
}
var GFHead=["Falta · descrição","Falta · valor"],GFRef="=SUM(U2:U21)";
function GFExpr(s){
 if(!s||s.length>256||!/^[0-9(),.+*/ \-]+$/.test(s)||!s.trim()||/\d[,.]\d{3,}/.test(s))return null;
 var n=Gsum(s);
 return n!==null&&Math.abs(n)<=1e10&&Math.abs(n*100-Math.round(n*100))<1e-6?n:null
}
function GFSplit(raw){
 var s=raw.trim().replace(/^=/,""),n=GFExpr(s),parts=[],level=0,start=0,prev="";
 if(n===null)return null;
 for(var i=0;i<s.length;i++){
  var c=s[i];if(c===" ")continue;
  if(c==="(")level++;if(c===")")level--;
  if(!level&&c==="+"&&/[0-9)]/.test(prev)){parts.push(s.slice(start,i).trim());start=i+1}
  prev=c
 }
 parts.push(s.slice(start).trim());
 if(parts.length>20||parts.some(x=>GFExpr(x)===null)||parts.reduce((a,x)=>a+GFExpr(x),0)!==n)return [s];
 return parts
}
function GFRead(d,f){
 var raw=Gr(d,f.r,f.c),linked=raw===GFRef,items=[],sum=0;
 function add(r,name,expr){
  var v=GFExpr(expr);if(v===null)return false;
  items.push({r,name,expr});sum+=Math.round(v*100);return true
 }
 if(!linked){
  for(var r=0;r<=20;r++)for(var c=19;c<=20;c++)if(Gr(d,r,c)||Gf(d,r,c))return null;
  if(!raw.startsWith("=")&&typeof d.r[f.r][f.c]!=="number")return null;
  var p=GFSplit(raw);if(!p||!p.every((s,i)=>add(i+1,"",s)))return null
 }else{
  if(GFHead.some((x,i)=>Gr(d,0,19+i)!==x))return null;
  for(var r=1;r<=20;r++){
   var name=Gr(d,r,19),val=Gr(d,r,20);
   if(!name&&!val&&!Gf(d,r,19)&&!Gf(d,r,20))continue;
   if(name&&(!GFName(name)||typeof d.r[r][19]!=="string")||!val||(!val.startsWith("=")&&typeof d.r[r][20]!=="number")||!add(r,name,val.replace(/^=/,"")))return null
  }
 }
 if(!Number.isFinite(Ue(f.v))||sum!==Math.round(Ue(f.v)*100))return null;
 return {items,linked,sum}
}
function GFName(s){return !/[<>]/.test(s)&&s.length<=100&&s===s.trim()&&/^[\p{L}\p{N}]/u.test(s)&&!/[\x00-\x1f]/.test(s)}
function GFSnapshot(d,f){
 return JSON.stringify([Gr(d,f.r,f.c),...Array.from({length:21},(_,r)=>[Gr(d,r,19),Gr(d,r,20)])])
}
function GFStored(expr){
 var s=expr.replace(/\./g,",");
 return /^-?\d{1,12}(?:,\d{1,2})?$/.test(s)?Gn(Number(s.replace(",","."))):"="+s
}
function GFChanges(d,f,tab,rows,original){
 var out=[];
 function set(r,c,val){var old=Gr(d,r,c);if(old!==val)out.push({tab,r,c,val,old})}
 GFHead.forEach((s,i)=>set(0,19+i,s));
 for(var r=1;r<=20;r++){
  var row=rows.find(x=>x.r===r),old=original.find(x=>x.r===r);
  set(r,19,row?row.name:"");
  set(r,20,row?(old&&old.expr===row.expr&&Gr(d,r,20)?Gr(d,r,20):GFStored(row.expr)):"")
 }
 set(f.r,f.c,GFRef);return out
}
function GFaltaButton(D,tab,f,side){
 var bt=h("button",side?"gcat":"gx-quick");bt.type="button";bt.dataset.falta="1";bt.setAttribute("aria-haspopup","dialog");
 bt.setAttribute("aria-label","Falta: "+Gm(f.v)+". Ver detalhes");
 if(side){var row=h("div","srw");row.append(h("span","","Falta"),h("b","",Gm(f.v)+" ›"));bt.appendChild(row)}
 else{var title=h("span","gx-quick-title");title.append(h("small","","Falta"),h("span","gx-quick-chevron","›"));bt.append(title,h("b","",Gm(f.v)))}
 bt.onclick=()=>GFaltaOpen(D,tab,f,bt);return bt
}
async function GFaltaOpen(D,tab,f,trigger){
 var id=D.sid,rev=GS.rev,busy=false,native=typeof window.__nativeBatchEdit==="function";
 if(!trigger.isConnected||!id||id!==GID()||GS.tab!==tab||document.querySelector(".gmod"))return;
 var permit=null;
 if(!native){try{permit=window.__googleSheetPermit(id,true)}catch(e){return wm(String(e.message||e),1)}}
 function same(){
  try{if(permit)permit(id)}catch(e){return false}
  return (native||!!permit)&&GID()===id&&GS.sid===id&&GS.rev===rev&&GS.tab===tab&&GF2027(GS.title,tab)&&b.page==="sal"&&b.salm==="gas"&&!b.gchg
 }
 function valid(){return same()&&navigator.onLine}
 if(!valid())return wm("Falta exige conexão para conferir a planilha.",1);
 var m=h("div","gmod gcycle-modal gf-modal"),box=h("div","gcycle-sheet gf-sheet"),list=h("div","gf-list"),total=h("b"),msg=h("div","sm","Conferindo planilha…");
 m.setAttribute("role","dialog");m.setAttribute("aria-label","Falta");m.setAttribute("aria-modal","true");
 function quit(){clearInterval(watch);window.removeEventListener("pagehide",quit);m.remove()}
 var watch=setInterval(()=>{
  if(!m.isConnected||!same())return quit();
  if(save&&!busy){
   save.disabled=!navigator.onLine;
   if(!navigator.onLine)msg.textContent="Sem conexão. Rascunho só nesta tela. Reconecte antes de salvar.";
   else if(msg.textContent.startsWith("Sem conexão."))msg.textContent=""
  }
 },100);
 window.addEventListener("pagehide",quit);
 function close(){if(!busy){quit();if(trigger.isConnected)trigger.focus()}}
 function check(){if(!valid()||!m.isConnected)throw Error()}
 function button(label,fn,cls){var el=h("button",cls||"",label);el.type="button";el.onclick=fn;return el}
 var end=h("div","gact"),cancel=button("Cancelar",close);
 end.appendChild(cancel);m.appendChild(box);
 var head=h("div","gcycle-head"),heading=h("div"),closeBtn=button("×",close,"gcycle-close");closeBtn.setAttribute("aria-label","Fechar Falta");
 heading.append(h("h3","","Falta"),h("p","gcycle-hint",tab));head.append(heading,closeBtn);
 var totalCard=h("div","gx-detail-total");totalCard.append(h("small","","Total"),total);
 var body=h("div","gf-body");body.append(list,msg);box.append(head,totalCard,body,end);
 m.onclick=function(e){if(e.target===m)close()};
 m.onkeydown=function(e){if(e.key==="Escape")close()};
 document.body.appendChild(m);cancel.focus();
 var d,model;
 total.textContent=Gm(f.v);
 function mergeExtra(g,extra){
  var clean={};
  for(var k of ["r","f"]){
   if(!Array.isArray(extra[k])||!Array.isArray(g[k])||extra[k].length>21)throw Error();
   clean[k]=g[k].map(row=>row.slice(0,17));
   extra[k].forEach((row,i)=>{
    if(!Array.isArray(row)||row.length>2)throw Error();
    clean[k][i]=clean[k][i]||[];row.forEach((v,j)=>clean[k][i][19+j]=v)
   })
  }
  return clean
 }
 function grid(range){return GC("get_grid",{spreadsheetId:id,range:GRange(tab,range)})}
 async function read(){
  check();
  var [info,g,extra]=await Promise.all([GC("list_sheets",{spreadsheetId:id}),grid(native?"A1:U70":"A1:Q70"),native?null:grid("T1:U21")]);check();
  if(!GF2027(info.title,tab)||GS.title!==info.title||info.titles.filter(t=>t===tab).length!==1)throw Error();
  if(!native)g=mergeExtra(g,extra);
  var found=GFind(g,"falta",6,11);
  if(!g.r||!found||found.r!==f.r||found.c!==f.c||GRecords(id).length)throw Error();
  return g
 }
 try{
  check();
  if(GRecords(id).length)throw Error();
  if(!D.r||native)d=await read();
  else{
   // A fórmula antiga já está no ciclo carregado. Só a lista migrada precisa de T:U.
   d=Gr(D,f.r,f.c)===GFRef?mergeExtra(D,await grid("T1:U21")):D;
   check();
  }
  model=GFRead(d,GFind(d,"falta",6,11))
 }catch(e){quit();return wm("Não foi possível conferir T:U nesta aba. Nenhum dado alterado.",1)}
 total.textContent=Gm(Gf(d,f.r,f.c));
 if(!model){
  list.appendChild(h("p","sm",Gr(d,f.r,f.c)));msg.textContent="Item legado ou intervalo incompatível. Somente leitura.";return
 }
 var rows=model.items,original=rows.map(x=>({...x})),initial=JSON.stringify(rows),baseline=GFSnapshot(d,f);
 body.insertBefore(h("p","sm gf-hint","Edite os itens e salve. Use vírgula nos centavos."),list);
 function preview(){
  var sum=0,ok=true;
  rows.forEach((x,i)=>{var v=GFExpr(x.expr);if(v===null)ok=false;else sum+=Math.round(v*100);list.children[i].querySelector("output").textContent=v===null?"Confira o cálculo":ue(v)});
  total.textContent=ok?ue(sum/100):"Confira o valor"
 }
 function draw(){
  list.textContent="";msg.textContent="";
  rows.forEach(function(x,i){
   var line=h("div","gf-line");
   function field(label,key,max){
    var l=h("label","gf-field gf-"+key,label),a=h("input");a.type="text";a.autocomplete="off";a.value=x[key];a.maxLength=max;
    a.oninput=function(){x[key]=a.value;preview()};l.appendChild(a);line.appendChild(l)
   }
   field("Descrição","name",100);field("Valor ou cálculo","expr",256);
   line.querySelector(".gf-name input").placeholder="Nome do item";
   line.querySelector(".gf-expr").appendChild(h("output"));
   var remove=button("×",function(){if(!busy){rows.splice(i,1);draw()}},"gf-remove");remove.setAttribute("aria-label","Remover");
   line.appendChild(remove);list.appendChild(line)
  });preview()
 }
 var add=button("＋ Adicionar",function(){
  if(busy)return;var r=1;while(rows.some(x=>x.r===r))r++;
  if(r>20){msg.textContent="Limite de 20 itens.";return}
  rows.push({r,name:"",expr:"",added:true});draw();list.lastChild.querySelector("input").focus()
 });
 var save=button("Salvar",async function(){
  if(busy||!m.isConnected)return;
  if(!same())return quit();
  if(!navigator.onLine)return;
  if(JSON.stringify(rows)===initial)return close();
  if(rows.some(x=>GFExpr(x.expr)===null||(!x.name?x.added||!original.some(y=>y.r===x.r&&!y.name):!GFName(x.name)))){
   msg.textContent="Confira a descrição e o cálculo em centavos.";return
  }
  if(tab==="Gastos Padrão"&&!confirm("Salvar no modelo? Os próximos ciclos criados a partir dele poderão herdar estes itens. Os ciclos existentes não mudam."))return;
  if(!model.linked&&!confirm("Criar lista em T1:U21 e substituir Falta por =SUM(U2:U21) neste ciclo?"))return;
  busy=true;box.querySelectorAll("button,input").forEach(a=>a.disabled=true);
  var attempted=false;
  try{
   check();
   var fresh=await read();check();
   if(!GFRead(fresh,GFind(fresh,"falta",6,11))||baseline!==GFSnapshot(fresh,f))throw Error();
   var changes=GFChanges(fresh,f,tab,rows,original);
   if(!changes.length)return quit();
   if(native){attempted=true;await GSave(changes,id)}
   else{
    var routeCheck=()=>{check();permit(id);if(GRecords(id).length)throw Error()};
    routeCheck();attempted=true;
    await GC("batch_update",{spreadsheetId:id,routeCheck,data:changes.map(x=>({range:GRange(tab,GA(x.r,x.c)),values:[[x.c===19&&x.val?"'"+x.val:x.c===20&&x.r>0&&x.val&&!x.val.startsWith("=")?Number(x.val.replace(",",".")):x.val]]}))})
   }
   var got=await read();check();
   var expected={r:fresh.r.map(row=>row.slice()),f:fresh.f};changes.forEach(x=>{expected.r[x.r]=expected.r[x.r]||[];expected.r[x.r][x.c]=x.val});
   if(GFSnapshot(expected,f)!==GFSnapshot(got,f)||!GFRead(got,GFind(got,"falta",6,11)))throw Error();
   quit();if(valid()){wm("Falta confirmada.");GS.stale=1;Re()}
  }catch(e){quit();wm(attempted?"Resultado incerto. Confira a lista e a fila antes de repetir.":"Origem mudou ou acesso indisponível. Reabra Falta.",1)}
 },"pri");
 end.insertBefore(add,cancel);end.appendChild(save);draw()
}

function GSTAT(e,D,tab,tit,L){var box=h("div","sh");box.appendChild(h("h4","",tit));var n=0;L.forEach(function(p){var f=GFind(D,p[0],6,11);if(f){n++;if(p[0]==="falta"&&GF2027(GS.title,tab))box.appendChild(GFaltaButton(D,tab,f,true));else GRow(box,D,tab,p[1],f.r,f.c,p[2]!=="n")}});n&&e.appendChild(box)}
/* Assinaturas: o total delimita a seção; a edição de valor do item segue a própria célula. */
function GSubscriptionSlots(D,hr){
 if(!D||!D.r)return null;
 var formula=GRw(D,hr,9).toUpperCase(),refs=new Set();
 if(!formula||formula.length>4096||!/^[=+]/.test(formula))return null;
 // Aceitar só termos locais de J (sem referência externa, duplicada ou fora de hr+2..70).
 if(formula==="=0")return [];
 var expr=formula.slice(1).trim();
 if(formula[0]==="=")expr=expr.replace(/^\+/,"").trim();
 if(!expr)return null;
 for(var term of expr.split(/\s*\+\s*/)){
  var sum=/^(?:SUM|SOMA)\s*\(([^()]+)\)$/.exec(term);
  for(var item of sum?sum[1].split(/[;,]/):[term]){
   var part=/^\$?J\$?([1-9]\d?)(?:\s*:\s*\$?J\$?([1-9]\d?))?$/.exec(item.trim());
   if(!part||(!sum&&part[2]))return null;
   var first=Number(part[1])-1,last=Number(part[2]||part[1])-1;
   if(first<=hr||last<first||last>=70)return null;
   for(var r=first;r<=last;r++){if(refs.has(r))return null;refs.add(r)}
  }
 }
 // A janela pedida é A1:Q70. Apenas até a primeira linha omitida pela API, já somada, pode ser vaga.
 var end=expr.includes(":")?GSubscriptionEnd(D,hr,true):70;
 return Array.from(refs).filter(function(r){return r<end}).sort(function(a,b){return a-b});
}
function GSubscriptionEnd(D,hr,range){
 var end=range?70:Math.min(D.f.length,70);
 for(var r=hr+1;r<end;r++){
  var label=GNorm(Gf(D,r,8)).replace(/:$/,"");
  var header=/^(?:total|subtotal|total de assinaturas|total assinaturas|assinaturas|falta|reserva programada|gasto total|saldo|restante|previsão gastos|receitas|despesas|investimentos|observações)$/.test(label);
  // Em uma faixa ampla, só um cabeçalho com subtotal próprio das linhas seguintes delimita outro bloco.
  if(range){
   var sub=/^[=+]\s*(?:SUM|SOMA)\s*\(\s*\$?J\$?([1-9]\d?)\s*:\s*\$?J\$?([1-9]\d?)\s*\)$/i.exec(GRw(D,r,9));
   if(header&&sub&&Number(sub[1])===r+2&&Number(sub[2])>=r+2&&Number(sub[2])<=70)return r;
   continue;
  }
  if(header&&!Gf(D,r-1,8))return r;
  if(label&&!Gf(D,r-1,8)&&/^[=+]\s*(?:SUM|SOMA)\s*\([^)]*[A-Z]\$?\d/i.test(GRw(D,r,9)))return r;
 }
 return end;
}
function GSubscriptionRows(D,hr,slots){
 if(slots===undefined)slots=GSubscriptionSlots(D,hr);
 // Formatos não comprovados mantêm leitura com lacunas até o próximo marcador de seção.
 var out=[],end=slots?Math.min(D.f.length,70):GSubscriptionEnd(D,hr);
 for(var r=hr+1;r<end;r++)if((!slots||slots.includes(r))&&Gf(D,r,8))out.push(r);
 return out;
}
function GSubscriptions(box,D,tab,hr){
 var slots=GSubscriptionSlots(D,hr),seq=[],rev=GS.rev,sid=D.sid,formula=GRw(D,hr,9);
 for(var q=hr+1;q<70&&Gf(D,q,8);q++)seq.push(q);
 var outside=slots?seq.filter(function(r){return !slots.includes(r)}):[];
 var rows=GSubscriptionRows(D,hr,slots).concat(outside),removable=[],saving=false;
 // Comparar os dados de origem, inclusive os vizinhos que GLRem desloca.
 function content(grid){
  if(!grid||grid.sid!==sid||!grid.r)return null;
  var cells=[];
  for(var i=hr;i<70;i++)cells.push([Gr(grid,i,8),Gr(grid,i,9),Gf(grid,i,8),Gf(grid,i,9)]);
  return JSON.stringify(cells);
 }
 var initial=content(D),changed="A lista mudou. Reabra as assinaturas.";
 function same(){
  return initial!==null&&GID()===sid&&GS.sid===sid&&GS.tab===tab&&GS.rev===rev&&
   content(GS.d[tab])===initial&&content(D)===initial;
 }
 async function save(ch){
  if(saving||!same())throw new Error(changed);
  saving=true;
  try{return await GSave(ch,sid)}catch(err){saving=false;throw err}
 }
 function vacant(r){
  return r<=D.r.length&&r<=D.f.length&&[8,9].every(function(c){return !Gf(D,r,c)&&Gr(D,r,c)===""});
 }
 // Editar valor do item depende da própria célula, não da fórmula do total.
 function simple(r){
  if(!D.r)return false;
  var value=GRw(D,r,9);
  return GTextSafe(GRw(D,r,8))&&GRw(D,r,8)===Gf(D,r,8)&&
   (value===""?!Gf(D,r,9):/^-?\d+(?:[.,]\d+)?$/.test(value)||(/^=[0-9.,+*/() -]{1,256}$/.test(value)&&Gsum(value)!==null));
 }
 if(slots&&slots.some(function(r){return !Gf(D,r,8)&&(Gf(D,r,9)||GRw(D,r,9))})){
  box.appendChild(h("div","sm","Há valor sem nome na soma de assinaturas."));
 }
 if(outside.length)box.appendChild(h("div","sm","Há itens fora da soma. Confira o total na planilha."));
 GRow(box,D,tab,"Total",hr,9,true,false,save);
 rows.slice().sort(function(a,b){return Gf(D,a,8).localeCompare(Gf(D,b,8),"pt-BR",{sensitivity:"base",numeric:true})||a-b}).forEach(function(r){
  var name=Gf(D,r,8),editable=simple(r);
  GRow(box,D,tab,name,r,9,true,true,save);
  if(editable&&slots&&slots.includes(r))removable.push({t:name,s:Gm(Gf(D,r,9)),r:r,label:GRw(D,r,8),value:GRw(D,r,9)});
 });
 if(!slots||(!slots.length&&outside.length)){box.appendChild(h("div","sm","Intervalo de assinaturas não confirmado. Adicionar e remover indisponíveis."));return}
 var next=hr+1+seq.length;
 if(next<70&&!outside.length&&formula===GLTot(hr,9,next-1)&&seq.every(simple)&&vacant(next)&&next<=D.r.length&&next<=D.f.length){
  GLA(box,D,tab,hr,8,9,seq,save);return
 }
 var free=slots.find(vacant),bar=h("div","gact gla"),add=h("button","","＋ Adicionar"),remove=h("button","","− Remover");
 var extend="",last=slots.length?slots[slots.length-1]:hr;
 // Só ampliar se o fim da soma foi de fato alcançado e a próxima linha está livre.
 next=last+1;
 if(free===undefined&&next<70&&next<=D.f.length&&next<=D.r.length&&vacant(next)&&
    (formula==="=0"||slots.length)&&GSubscriptionEnd(D,hr,true)>next){
  free=next;extend=(formula==="=0"?"=":formula+"+")+"J"+(next+1);
 }
 add.disabled=free===undefined;remove.disabled=!removable.length;
 add.onclick=function(){
  if(free===undefined||!same()||!vacant(free))return wm(changed,1);
  GMod("Adicionar item",["Nome","Valor (pode deixar em branco)"],async function(fields){
   if(!same()||!vacant(free))throw new Error(changed);
   var name=fields[0],value=fields[1]?Gnum(fields[1]):"";
   if(!GTextSafe(name)||/[\x00-\x1f<>]/.test(name))throw new Error("Nome inválido.");
   if(fields[1]&&!value)throw new Error("Valor inválido.");
   var ch=[{tab:tab,r:free,c:8,old:"",val:name}];
   if(value!=="")ch.push({tab:tab,r:free,c:9,old:"",val:value});
   if(extend)ch.push({tab:tab,r:hr,c:9,old:formula,val:extend});
   if(await save(ch))wm("Item adicionado");
  });
 };
 remove.onclick=function(){
  if(!same())return wm(changed,1);
  GPick("Remover item",removable,'Remover "%"? Os outros itens permanecem nas mesmas linhas.',async function(it){
   if(!same()||!simple(it.r)||GRw(D,it.r,8)!==it.label||GRw(D,it.r,9)!==it.value)throw new Error(changed);
   var ch=[{tab:tab,r:it.r,c:8,old:it.label,val:""}];
   if(it.value!=="")ch.push({tab:tab,r:it.r,c:9,old:it.value,val:""});
   if(await save(ch))wm("Item removido");
  });
 };
 bar.appendChild(add);bar.appendChild(remove);box.appendChild(bar);
 if(add.disabled)box.appendChild(h("div","sm","Sem linha livre confirmada na soma de assinaturas."));
}
function GVG(e){var mt=GS.mt||[],tab=GS.tab,D=GS.d[tab],i=mt.findIndex(function(x){return x.t===tab}),cur=mt[i];if(cur)GPeriodNav(e,mt,i,{
 label:function(x){var year=x.e.slice(0,4);return GCycleLabel(x)+(year&&!x.pad&&!x.gen?" "+year:"")},
 cardLabel:GCycleLabel,detail:function(x){return GCycleRange(x)||(x.pad?"Modelo":"")},badge:function(x){return x===mt.cur?"Ciclo atual":""},
 action:"Trocar ciclo de gastos",prev:"Ciclo anterior",next:"Próximo ciclo",dialog:"Escolher ciclo de gastos",close:"Fechar lista de ciclos",
 heading:String(GS.title||"").trim()||"Gastos",hint:"Escolha pelo mês de encerramento do ciclo",empty:"Nenhum ciclo disponível nesta planilha.",
 extra:function(x){return x.pad},reverse:true,pick:function(x){GS.tab=x.t;Re()}
});if(!D)return void GINFO(e,GS.err?"Não deu para ler a planilha: "+GS.err+".":"Lendo a planilha…",GS.err?GRetry():null);GOff(e,D);
var gx=GXMonthly(D),gxBase=gx?GXMonthlyBase(D):null;
var rest=GFind(D,"restante",6,11),sal=GFind(D,"salário do mês",6,11),gt=GFind(D,"gasto total",6,11),dd=GFind(D,"dias restantes",6,11),pd=GFind(D,"restante por dia",6,11)||GFind(D,"valor por dia",6,11),pv=GFind(D,"previsão gastos",6,11);if(rest){var o=h("div","sh g-budget");o.appendChild(h("h4","","Resumo do ciclo"));var hc=h("div","gchips g-budget-grid"),hp=function(l,v){var x=h("div");x.appendChild(h("small","",l));x.appendChild(h("b","",v));hc.appendChild(x)};var xr=h("div");xr.appendChild(h("small","","Restante do mês"));var br=h("b");br.appendChild(GVal(D,tab,rest.r,rest.c,"Restante",!0));xr.appendChild(br);var s2=Gf(D,1,8),sv=s2&&!isNaN(Ue(s2))?s2:sal?sal.v:null;sv!=null&&hp("Salário",Gm(sv));gt&&hp(gx?"Gasto do orçamento":"Gasto",Gm(gt.v));hc.appendChild(xr);var resta=GFind(D,"resta",6,11);resta&&hp("Resta",Gm(resta.v));pv&&hp("Previsão de gastos",Gm(pv.v));dd&&hp("Dias restantes",String(dd.v));[["Extra","extra"],["Extra 2","extra 2"]].forEach(function(p){var f=GFind(D,p[1],6,11);f&&hp(p[0],Gm(f.v))});var fq=GFind(D,"falta",6,11);if(fq&&GF2027(GS.title,tab))hc.appendChild(GFaltaButton(D,tab,fq));else if(fq){var xf=h("div");xf.appendChild(h("small","","Falta"));var bf=h("b");bf.appendChild(GVal(D,tab,fq.r,fq.c,"Falta",!0));xf.appendChild(bf);hc.appendChild(xf)}var ec=GFind(D,"em conta",6,11);if(ec){var xe=h("div");xe.appendChild(h("small","","Em conta"));var be=h("b");be.appendChild(GVal(D,tab,ec.r,ec.c,"Em conta",!0));xe.appendChild(be);hc.appendChild(xe)}if(gx&&!gx.invalid){var eff=GXEffective(gx,gxBase);if(eff!==null)hp("Gasto efetivo",ue(eff));hc.appendChild(GXQuickCard(gx,D,cur,tab))}hc.children.length&&o.appendChild(hc);e.appendChild(o)}
 GCardSection(e,D,cur,tab);
var cats=[],zer=[],mx=0;for(var r=2;r<D.f.length;r++){var nm2=Gf(D,r,0);if(!nm2)break;if(D.r&&!/^[=+]\s*C\d+/i.test(Gr(D,r,1)))break;var tv=Ue(Gf(D,r,1)),ct={r:r,n:nm2,v:isNaN(tv)?0:tv};if(ct.v>0){cats.push(ct);mx=Math.max(mx,ct.v)}else zer.push(ct)}var cs2="";try{cs2=localStorage.getItem("gcs")}catch(z){}var al=cs2==="a";cats.sort(function(a,c){return al?a.n.trim().localeCompare(c.n.trim(),"pt"):c.v-a.v});
function cat(ct){var bt=h("button","gcat"),rw=h("div","srw"),nm3=h("span","",ct.n.trim());rw.appendChild(nm3);rw.appendChild(h("b","",ct.v?ue(ct.v):"–"));bt.appendChild(rw);var pr=[];for(var c=2;c<=6;c++){var x=Ue(Gf(D,ct.r,c));x>0&&GIC(D,c)&&pr.push(Gf(D,0,c)+" "+Gf(D,ct.r,c))}pr.length&&bt.appendChild(h("div","sm",pr.join(" · ")));if(ct.v&&mx){var br=h("div","gbar");br.style.width=Math.max(4,ct.v/mx*100)+"%";br.style.opacity=String(.25+.75*ct.v/mx);bt.appendChild(br)}bt.onclick=function(){var fl=[];for(var c=2;c<=6;c++)Gf(D,0,c)&&GIC(D,c)&&fl.push({lab:Gf(D,0,c),tab:tab,r:ct.r,c:c,raw:Gr(D,ct.r,c),ro:Gcalc(D,ct.r,c)&&D.r});GEd(ct.n.trim()+" · "+(cur?GTL(cur):""),fl)};return bt}
var cb=h("div","sh");var h4c=h("h4","","Gastos por categoria"),sb=h("button","gsb",al?"A–Z ⇅":"R$ ⇅");sb.onclick=function(ev){ev.stopPropagation();try{localStorage.setItem("gcs",al?"v":"a")}catch(z){}Re()};h4c.appendChild(sb);cb.appendChild(h4c);cb.appendChild(h("div","gcategory-hint","Toque em uma categoria para editar"));cats.forEach(function(ct){cb.appendChild(cat(ct))});cats.length||cb.appendChild(h("div","sm","Nenhum gasto neste ciclo."));if(zer.length){var dt=document.createElement("details"),sm=document.createElement("summary");sm.textContent="Sem gasto ("+zer.length+")";sm.className="gsm";dt.appendChild(sm);zer.forEach(function(ct){dt.appendChild(cat(ct))});cb.appendChild(dt)}GCA(cb,D,tab);e.appendChild(cb);GSTAT(e,D,tab,"Salário e contas",[["salário do mês","Salário do mês"],["fixo mensal","Fixo mensal"],["essencial","Essencial"],["gasto total","Gasto total"],["fatura atual","Fatura atual"],["fatura prévia","Fatura prévia"],["compras","Compras"],["pj","PJ"]]);GSTAT(e,D,tab,"Saldo e ajustes",[["trabalho","Trabalho"],["falta","Falta"],["extra","Extra"],["extra 2","Extra 2"],["resta","Resta"]]);GSTAT(e,D,tab,"Planejamento até o fim do ciclo",[["previsão gastos","Previsão gastos"],["dias restantes","Dias restantes","n"],["restante por dia","Restante por dia"],["valor por dia","Valor por dia"],["restante por semana","Restante por semana"]]);
GXExpenseCard(e,D,gx,gxBase,tab);
if(gx){GXReserveCard(e,D,tab)}else{var rv=[];for(var r2=10;r2<=17;r2++)[[8,9],[10,11]].forEach(function(p){var lb=Gf(D,r2,p[0]),vl=Gf(D,r2,p[1]);lb&&!isNaN(Ue(vl))&&isNaN(Ue(lb))&&!/^reserva/i.test(lb)&&rv.push([lb,r2,p[1]])});if(rv.length){var rb=h("div","sh");rb.appendChild(h("h4","","Reserva programada"));rv.forEach(function(p){GRow(rb,D,tab,p[0],p[1],p[2],!0)});GRA(rb,D,tab,rv);e.appendChild(rb)}}
var as=null;for(var r3=30;r3<Math.min(70,D.f.length);r3++)if("assinaturas"===GNorm(Gf(D,r3,8))){as=r3;break}if(as!=null){var ab=h("div","sh");ab.appendChild(h("h4","","Assinaturas"));GSubscriptions(ab,D,tab,as);e.appendChild(ab)}
var fl0=null;for(var r4=20;r4<D.f.length;r4++)if("falta"===GNorm(Gf(D,r4,2))){fl0=r4;break}if(fl0!=null){var fb=h("div","sh");fb.appendChild(h("h4","","Falta pagar da fatura · toque no cartão para abater o já pago"));GRow(fb,D,tab,"Total",fl0,3,!0);var frw=[];for(var q2=fl0+1;q2<D.f.length&&Gf(D,q2,2);q2++){GFat(fb,D,tab,q2);frw.push(q2)}GLA(fb,D,tab,fl0,2,3,frw);e.appendChild(fb)}
GColl(e);e.appendChild(h("div","sm",(GS.busy?"Atualizando… ":"")+"Os totais e fórmulas continuam calculados pela planilha. Campos com sublinhado pontilhado são editáveis.")).style.cssText="font-size:12px;color:var(--mut);padding:2px 4px"}
function GRPeriodKey(label,year){
 var m=/^\s*(\d{1,2})\/(\d{1,2})(?:\/(20\d{2}))?\s*[-–—−]\s*(\d{1,2})\/(\d{1,2})(?:\/(20\d{2}))?\s*$/.exec(label);
 if(!m)return null;
 var a=Number(m[1]),am=Number(m[2]),b=Number(m[4]),bm=Number(m[5]);
 var ye=m[6]?Number(m[6]):year, ya=m[3]?Number(m[3]):ye-(am>bm?1:0);
 if(ye!==year||ya!==ye-(am>bm?1:0)||!am||am>12||!bm||bm>12||
  !a||!b||a>new Date(Date.UTC(ya,am,0)).getUTCDate()||b>new Date(Date.UTC(ye,bm,0)).getUTCDate()||
  (am===bm&&a>b))return null;
 return ya+"-"+d(am)+"-"+d(a)+"/"+ye+"-"+d(bm)+"-"+d(b);
}
function GRPeriodSource(D){
 var ys=String(GS.title||"").match(/\b20\d{2}\b/g)||[];
 if(!D.sid||D.sid!==GID()||GS.sid!==D.sid||!Array.isArray(GS.tabs)||new Set(ys).size!==1)return null;
 var year=Number(ys[0]),list=GMT(GS.tabs,String(year)),present=new Set(),mapped=new Set();
 list.forEach(function(item){if(!item.gen&&!item.pad&&item.s&&item.e){present.add(item.s+"/"+item.e);mapped.add(item.t)}});
 var unrecognized=GS.tabs.some(function(t){return /^Gastos\s+/i.test(t)&&!/padr[aã]o/i.test(t)&&!mapped.has(t)});
 return {year:year,present:present,unrecognized:unrecognized,cached:!!(GS.tabsC||GS.resMetaCached||D.off||D.cc||!navigator.onLine)};
}
function GRPeriodRow(label,value,source){
 var key=source?GRPeriodKey(label,source.year):null;
 if(!key||(!source.present.has(key)&&source.unrecognized))return {
  label:label,value:value!==0&&Number.isFinite(value)?value:null,note:"Aba não verificada"};
 if(!source.present.has(key))return {label:label,value:null,note:"Sem aba criada"};
 return {label:label,value:Number.isFinite(value)?value:null,note:Number.isFinite(value)?"":"Valor não registrado"};
}
function GStripR(items){
 var w=h("div");w.style.cssText="display:flex;gap:6px;align-items:flex-end;margin:4px 0 14px";
 var mx=Math.max(1,...items.map(function(x){return Number.isFinite(x.value)?x.value:0}));
 items.forEach(function(x){
  var c=h("div");c.style.cssText="flex:1 0 62px;text-align:center;font-size:10px;color:var(--fg)";
  c.appendChild(h("div","",x.value===null?x.note:ue(x.value)));
  if(x.value!==null&&x.note)c.appendChild(h("small","",x.note));
  var bar=h("div");bar.style.cssText="margin:2px auto;width:70%;border-radius:4px;background:var(--fg);opacity:.75;height:"+(x.value!==null&&x.value>0?Math.max(2,x.value/mx*44):0)+"px";
  c.appendChild(bar);c.appendChild(h("div","",x.label));w.appendChild(c);
 });
 return w;
}
function GVR(e){
 var D=GS.d["Resumo Gastos"];if(!D)return void GINFO(e,GS.err?"Não deu para ler a planilha: "+GS.err+".":"Lendo a planilha…",GS.err?GRetry():null);GOff(e,D);
 var annual=GXAnnual(D);if(annual&&!annual.invalid&&!GSummaryWhole(D))annual={invalid:true};
 var partialBill=GXBillUnverified(D,annual);
 if(partialBill)GINFO(e,"Fatura prévia não confirmada. Os valores são parciais. Sincronize o Resumo Gastos para conferir.");
 var consolidated=annual&&!annual.invalid,cats=[],gTot=null,gMed=null,items=[],source=GRPeriodSource(D),hasPeriods=false;
 if(consolidated){
  gTot=annual.total;gMed=annual.avg;
  cats=annual.rows.map(function(x){return {n:x.n,tot:x.v,med:x.avg,pct:x.pct===null?"":(x.pct*100).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})+"%",undated:x.undated}});
  items=annual.periods.map(function(x){return GRPeriodRow(x.label,x.value,source)});
  hasPeriods=items.length>0
 }else{
  if(annual&&annual.invalid)GINFO(e,"O consolidado anual não pôde ser confirmado. Os valores abaixo incluem apenas a tabela principal.");
  else if(D.cc||D.off)GINFO(e,"A cópia local não confirma o consolidado anual. Mostrando apenas a tabela principal.");
  else GINFO(e,"Esta leitura não trouxe o consolidado anual. Mostrando apenas a tabela principal.");
  var rows=D.f||[],hIdx=-1;for(var i=0;i<rows.length;i++){if(Gf(D,i,0)==="Categoria"){hIdx=i;break}}
  if(hIdx<0)return void GINFO(e,'Não encontrei a aba "Resumo Gastos" nesse formato.');
  var totC=-1;for(var c=1;c<30;c++)if(/^Total da categoria/i.test(Gf(D,hIdx,c))){totC=c;break}
  if(totC<0)return void GINFO(e,'Não encontrei as colunas de total/média na aba "Resumo Gastos".');
  var avgC=totC+1,pctC=totC+2,pcols=[];for(var c=1;c<totC;c++)Gf(D,hIdx,c)&&pcols.push(c);
  var totRow=-1;for(var r=hIdx+1;r<rows.length;r++){var nm=Gf(D,r,0);if(!nm)continue;if(/^TOTAL GASTO/i.test(nm)){totRow=r;break}var tot=Ue(Gf(D,r,totC)),med=Ue(Gf(D,r,avgC));cats.push({n:nm,tot:isNaN(tot)?0:tot,med:isNaN(med)?0:med,pct:Gf(D,r,pctC)})}
  if(totRow>=0){gTot=GXNumber(D,totRow,totC);gMed=GXNumber(D,totRow,avgC);items=pcols.map(function(c){return GRPeriodRow(Gf(D,hIdx,c),Ue(Gf(D,totRow,c)),source)});hasPeriods=true}
  else GINFO(e,"A tabela principal veio sem a linha de total. A lista pode estar incompleta.");
  // Erro de fórmula ou consolidado recusado: total e média não são confirmados e não aparecem.
  var bad=[],last=totRow<0?rows.length-1:totRow;
  for(var er=hIdx+1;er<=last;er++)for(var ec=1;ec<=totC;ec++)if(GXError(Gf(D,er,ec))){bad.push(Gf(D,er,0)||"linha "+(er+1));break}
  if(bad.length)GINFO(e,"Há erro de fórmula na planilha em: "+bad.join(", ")+". Esses valores não entram na lista.");
  if(bad.length||annual&&annual.invalid)gTot=gMed=null;
 }
 var mode=b.rmode==="med"?"med":"tot";cats.sort(function(x,y){return (y[mode]??y.tot)-(x[mode]??x.tot)});
 var sumBox=h("div","sh"+(consolidated?" g-effective-annual":""));sumBox.style.whiteSpace="normal";sumBox.appendChild(h("h4","","Resumo anual"));
 var hc=h("div","gchips"),hp=function(l,v){var x=h("div");x.appendChild(h("small","",l));x.appendChild(h("b","",v));hc.appendChild(x)};
 if(gTot!==null)hp(partialBill?"Subtotal parcial":"Total gasto",ue(gTot));if(gMed!==null&&!partialBill)hp("Média mensal",ue(gMed));
 sumBox.appendChild(hc);
 if(consolidated&&annual.undated)sumBox.appendChild(h("div","sm",ue(annual.undated)+" sem mês informado, incluídos uma vez no total e na média."));
 if(consolidated)sumBox.appendChild(h("div","sm","Média em "+annual.count+" ciclo"+(annual.count===1?"":"s")+" com dados; períodos podem conter previsões."));
 e.appendChild(sumBox);
 if(hasPeriods){
  var pbox=h("div","sh");pbox.style.whiteSpace="normal";pbox.style.overflowX="auto";pbox.appendChild(h("h4","",partialBill?"Parcial por período":"Total por período"));
  if(source&&source.cached)pbox.appendChild(h("div","sm","Abas conforme a última lista salva."));
  else if(!source)pbox.appendChild(h("div","sm","Não foi possível confirmar quais abas existem para estes períodos."));
  pbox.appendChild(GStripR(items));e.appendChild(pbox)
 }
 var cb=h("div","sh g-annual-categories");cb.style.whiteSpace="normal";var hdr=h("div");hdr.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:8px";
 var ht=h("h4","","Por categoria");ht.style.margin="0";hdr.appendChild(ht);var tg=h("div");tg.style.cssText="display:flex;gap:6px";
 var bT=h("button","gsb","Total"),bM=h("button","gsb","Média");bT.style.marginLeft="0";bM.style.marginLeft="0";bT.style.opacity="tot"===mode?"1":".5";bM.style.opacity="med"===mode?"1":".5";
 bT.setAttribute("aria-pressed",String(mode==="tot"));bM.setAttribute("aria-pressed",String(mode==="med"));bT.onclick=function(){b.rmode="tot";Re()};bM.onclick=function(){b.rmode="med";Re()};tg.appendChild(bT);tg.appendChild(bM);hdr.appendChild(tg);cb.appendChild(hdr);
 var sp=h("div");sp.style.height="6px";cb.appendChild(sp);var cmx=Math.max(1,...cats.map(function(x){return x[mode]??0}));
 cats.forEach(function(ct){
  if(!ct.med&&!ct.tot)return;
  var row=h("div","gcat"),rw=h("div","srw"),value=ct[mode];rw.appendChild(h("span","",ct.n));rw.appendChild(h("b","",value===null?"–":ue(value)));row.appendChild(rw);
  var other="tot"===mode?("Média "+(ct.med===null?"–":ue(ct.med))):("Total "+ue(ct.tot));
  row.appendChild(h("div","sm",other+(ct.pct?" · "+ct.pct+(consolidated?" do total anual":" do gasto médio"):"")));
  if(ct.undated)row.appendChild(h("div","sm",ue(ct.undated)+" sem mês informado (já incluídos)"));
  var br=h("div","gbar");br.style.width=Math.min(100,Math.max(4,(value??0)/cmx*100))+"%";br.style.opacity=String(.25+.75*(value??0)/cmx);row.appendChild(br);cb.appendChild(row)
 });e.appendChild(cb)
}
function GColl(e){if(!document.getElementById("gcss")){var cs=document.createElement("style");cs.id="gcss";cs.textContent=".gh{display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;user-select:none;-webkit-user-select:none}.gch{flex:none;width:30px;height:30px;border-radius:50%;background:var(--chip,#eee);display:grid;place-items:center;font-size:15px;line-height:1}.sh.gcl .gh{margin-bottom:0}";document.head.appendChild(cs)}var st={};try{st=JSON.parse(localStorage.getItem("gcol")||"{}")}catch(z){}[].forEach.call(e.querySelectorAll(":scope > .sh"),function(bx){var hd=bx.firstChild;if(!hd||"H4"!==hd.tagName)return;var key=hd.textContent.split(" · ")[0].trim(),body=h("div","gcb");while(hd.nextSibling)body.appendChild(hd.nextSibling);bx.appendChild(body);hd.classList.add("gh");var ch=h("span","gch","▾");ch.setAttribute("role","button");ch.setAttribute("aria-label","Mostrar ou esconder");hd.appendChild(ch);function ap(){var c=!!st[key];body.style.display=c?"none":"";bx.classList.toggle("gcl",c);ch.textContent=c?"▸":"▾"}ap();hd.onclick=function(){if(st[key])delete st[key];else st[key]=1;try{localStorage.setItem("gcol",JSON.stringify(st))}catch(z){}ap()}})}
function GFat(box,D,tab,r){var raw=Gr(D,r,3),m=/^=([A-Z]+\d+)-(.+)$/.exec(raw||""),x=h("div","srw sub");x.appendChild(h("span","",Gf(D,r,2)));var bb=h("b"),s=h("span","",Gm(Gf(D,r,3)));if(D.r&&m){s.className="ged";s.onclick=function(){GEd(Gf(D,r,2)+" · já pago",[{lab:"Já pago da fatura (abate do total)",tab:tab,r:r,c:3,raw:m[2],pre:"="+m[1]+"-",full:raw}])}}else s.onclick=function(){wm("Calculado pela planilha, não dá para editar aqui")};bb.appendChild(s);x.appendChild(bb);box.appendChild(x)}
function GPref(id){
 id=id||GID();if(!id)return;GSelect(id);
 var sal="sal"===b.salm,res="res"===b.salm;
 if(!GS.tabs){
  var mc=null;try{mc=JSON.parse(localStorage.getItem(GKey2(id,"meta"))||"null")}catch(z){}
  if(mc&&mc.titles){GS.title=mc.title||"";GS.tabs=mc.titles;GS.tabsC=1;GS.mt=GMT(GS.tabs,GS.title);NavPickCycle()}
 }
 var tab=sal?"Salário":res?"Resumo Gastos":GS.tab;
 if(tab&&!GS.d[tab]){
  var cc=GCl(tab,id);if(cc){
   cc.cc=1;GS.d[tab]=cc;
   GQg(id).filter(function(z){return z.tab===tab}).forEach(function(z){GAp(cc,z)})
  }
 }
}
function GTL(x){return x.pad?"Gastos Padrão":x.gen?x.t:x.a+" – "+x.z}
function GSw(d){if("sal"!==b.page)return;if("gas"===b.salm){var mt=GS.mt||[],i=mt.findIndex(function(x){return x.t===GS.tab}),n=i+d;if(i<0||n<0||n>=mt.length)return;GS.tab=mt[n].t;Re()}else if("sal"===b.salm){var o=b.gso||[],j=o.indexOf(b.gsk),m=j+d;if(j<0||m<0||m>=o.length)return;b.gsk=o[m];if(/^20\d{2}-\d{2}$/.test(b.gsk))b.salY=Number(b.gsk.slice(0,4));Re()}}
(function(){var x0=0,y0=0,t0=0,ok=0;document.addEventListener("touchstart",function(ev){var t=ev.touches[0];x0=t.clientX;y0=t.clientY;t0=Date.now();ok=ev.touches.length>1||ev.target.closest&&ev.target.closest(".gtw,.gchips,.chs,.gmod,input")?0:1},{passive:!0});document.addEventListener("touchend",function(ev){if(!ok||"sal"!==b.page||"est"===b.salm||document.querySelector(".gmod"))return;ok=0;var t=ev.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;if(Math.abs(dx)<70||Math.abs(dx)<1.6*Math.abs(dy)||Date.now()-t0>800)return;GSw(dx<0?1:-1)},{passive:!0})})();
