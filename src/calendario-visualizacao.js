// Filtro de exibição em memória, não afeta E(), a fonte de dados ou totais.
var calendarFilter="all";
function calendarPreview(day){
 var events=E(day);
 if(calendarFilter==="all")return events;
 return events.filter(function(ev){return Boolean(O(ev))===(calendarFilter==="shift")});
}
function calendarFilterChange(value){
 calendarFilter=value==="shift"||value==="other"?value:"all";
 P();
}
function calendarTools(summary){
 vistosBusca();
 var wrap=C("cal-tools"), select=C("cal-filter"), button=C("msum");
 wrap.hidden=false;
 select.value=calendarFilter;
 select.parentElement.dataset.active=String(calendarFilter!=="all");
 var label=GN(summary.tot)+" plantões · "+GN(summary.nd)+" diurnos · "+GN(summary.nn)+" noturnos";
 button.setAttribute("aria-label",label+". Abrir resumo");
 button.title=label+(vistosTexto()?" · Última conferência: "+vistosTexto().replace(/^Vistos: /,""):"");
 button.textContent=GN(summary.tot)+" plantões · "+GN(summary.nd)+" ☀︎";
 button.appendChild(h("span","cal-summary-word"," diurnos"));
 button.appendChild(document.createTextNode(" · "+GN(summary.nn)+" ☾"));
 button.appendChild(h("span","cal-summary-word"," noturnos"));
 button.appendChild(document.createTextNode(" ›"));
}
function calendarDayFilterNote(root){
 if(calendarFilter!=="all")root.appendChild(h("p","cal-filter-day","Lista completa do dia. O filtro vale só na visualização do calendário."));
}
// Ajusta só as prévias do mês, sem alterar os títulos usados nos detalhes.
var vistosDados=null,vistosAte=0,vistosScope=null,vistosCache=null,vistosFlight=null;
var vistosEventos=new WeakMap(),vistosDetalhes=[];
function vistosHash(data){
 if(!window.crypto||!window.crypto.subtle)return Promise.resolve(null);
 return window.crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(data))).then(function(b){
  return Array.from(new Uint8Array(b),function(x){return x.toString(16).padStart(2,"0")}).join("")
 }).catch(function(){return null})
}
function vistosValido(d){
 var agora=Date.now()/1000;
 return d&&Number.isInteger(d.quando)&&Number.isInteger(d.expira)&&d.quando<=agora+300&&d.expira>agora&&d.expira===d.quando+100800&&d.itens&&typeof d.itens==="object"&&!Array.isArray(d.itens)
}
function vistosBusca(){
 if(!window.__vistosScope)return;
 var scope=window.__vistosScope();
 if(!scope)return;
 var id=JSON.stringify(scope);
 if(vistosScope!==id){
  if(vistosFlight)vistosFlight.abort();
  vistosScope=id;vistosDados=null;vistosAte=0;vistosCache=null;
  vistosHash(scope).then(function(hash){
   if(vistosScope!==id||!hash)return;
   vistosCache=hash;
   try{
    var saved=JSON.parse(localStorage.getItem("agenda-vistos-v2"));
    if(saved&&saved.scope===hash&&vistosValido(saved.data)&&!vistosDados){vistosDados=saved.data;P();vistosAtualizarDetalhes()}
    else if(saved&&saved.scope===hash&&!vistosValido(saved.data))localStorage.removeItem("agenda-vistos-v2")
   }catch(e){}
  })
 }
 if(window.__googleMode()!=="auto"||!navigator.onLine||!window.__vistosAPI||!window.__vistosConectado()||vistosFlight||Date.now()<vistosAte)return;
 var ac=new AbortController();vistosFlight=ac;vistosAte=Date.now()+300000;
 var timer=setTimeout(function(){ac.abort()},5000);
 window.__vistosAPI(ac.signal).then(function(data){
  if(ac.signal.aborted||vistosScope!==id||window.__googleMode()!=="auto"||JSON.stringify(window.__vistosScope())!==id)return;
  vistosDados=vistosValido(data)?data:null;
  vistosHash(scope).then(function(hash){
   if(!hash||vistosScope!==id||JSON.stringify(window.__vistosScope())!==id)return;
   try{
    if(vistosDados)localStorage.setItem("agenda-vistos-v2",JSON.stringify({scope:hash,data:vistosDados}));
    else{var saved=JSON.parse(localStorage.getItem("agenda-vistos-v2"));if(saved&&saved.scope===hash)localStorage.removeItem("agenda-vistos-v2")}
   }catch(e){}
  });
  P();vistosAtualizarDetalhes()
 }).catch(function(){}).finally(function(){clearTimeout(timer);if(vistosFlight===ac)vistosFlight=null})
}
window.__vistosModo=function(){if(vistosFlight)vistosFlight.abort();vistosAte=0};
function vistosTexto(){
 if(!vistosValido(vistosDados)||JSON.stringify(window.__vistosScope())!==vistosScope)return "";
 return "Vistos: "+new Date(vistosDados.quando*1000).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})
}
function vistoStatus(ev,day,shift){
 if(!vistosTexto()||ev.d!==day||ev.k!=="m"||!ev.vi||E(day).filter(function(x){return x.vi&&JSON.stringify(x.vi)===JSON.stringify(ev.vi)}).length!==1)return null;
 var value=vistosEventos.get(ev);
 if(value===undefined){
  vistosEventos.set(ev,null);
  vistosHash(ev.vi).then(function(hash){
   if(hash){vistosEventos.set(ev,hash);if(vistosValido(vistosDados)&&vistosDados.itens[hash])vistosDesenho()}
  });
 }
 var verdict=value&&vistosDados.itens[value];
 return verdict==="ambos"||verdict==="escala"||verdict==="diverge"?verdict:null
}
var vistosFrame=false;
function vistosDesenho(){if(vistosFrame)return;vistosFrame=true;requestAnimationFrame(function(){vistosFrame=false;if(b.page==="ag")vistosAtualizarDetalhes()})}
function vistosMarcaTempo(){
 // Remove a faixa antiga; a data fica no título do resumo e os sinais nos plantões.
 var stamp=C("vistos-hora");
 if(stamp)stamp.remove()
}
function vistosSinal(ev){
 var shift=O(ev),estado=shift?vistoStatus(ev,ev.d,shift):null;
 return estado==="ambos"?"✓✓ Planilha e Sinapse conferidos":estado==="escala"?"✓ Planilha conferida":estado==="diverge"?"⚠ Divergência na conferência":"";
}
function vistosAtualizarDetalhes(){
 if(!vistosDetalhes.length)return;
 var overlay=C("ovs");
 if(!overlay||!overlay.classList.contains("on"))return;
 vistosDetalhes.forEach(function(item){
  var atual=E(item.ev.d).find(function(x){return x.id===item.ev.id});
  var texto=atual===item.ev?vistosSinal(item.ev):"";
  item.node.textContent=texto?(item.ev.x?" · ":"")+texto:"";
  item.node.hidden=!texto;
 })
}
function vistosObservacao(ev,card){
 if(!O(ev))return;
 var obs=card.querySelector(".ds");
 if(!obs){obs=h("div","ds");card.appendChild(obs)}
 var node=h("span","obs-visto","");
 node.hidden=true;obs.appendChild(node);
 vistosDetalhes.push({ev:ev,node:node});
}
function MChip(ev,day){
 vistosBusca();
 var shift=O(ev),full=k(ev),chip;
 if(shift){
  var details=shift.text.split(" · ")[2]||"",raw=ev.x||"";
  var code=/(?:^|[^A-Za-z0-9])P\s?(\d{1,3})(?![A-Za-z0-9])/i.exec(details)||/(?:^|[^A-Za-z0-9])P\s?(\d{1,3})(?![A-Za-z0-9])/i.exec(raw);
  var flag=/\b(CO|URG(?:[eê]ncia)?)\b/i.exec(details)||/\b(CO|URG(?:[eê]ncia)?)\b/i.exec(raw);
  var designation=flag?(/^urg/i.test(flag[1])?"URG":"CO"):"";
  var saturday=c(day).getUTCDay()===6;
  var period=shift.night?(shift.half?"N½":"N"):shift.half?"½":"MT";
  var preferred=saturday?(designation?shift.loc+" "+designation:(shift.night?"N ":"")+shift.loc):period+" "+shift.loc+(code?" P"+code[1]:designation?" "+designation:"");
  chip=h("div","month-chip month-shift"+(shift.night?" month-night":""));
  chip.appendChild(h("span","month-shift-text",preferred));
  chip.dataset.monthWide=preferred
 }else chip=h("div","month-chip month-event",full.replace(/\s+/g," ").trim());
 chip.style.background=S(ev);
 chip.title=full;
 return chip
}
function fitMonthShift(chip){
 var label=chip.firstElementChild;
 if(!label||!chip.dataset.monthWide)return;
 label.style.fontSize="";
 label.style.letterSpacing="";
 label.style.transform="";
 label.textContent=chip.dataset.monthWide;
 var room=chip.clientWidth-2; // 1px de padding em cada lado
 if(room<=0||label.getBoundingClientRect().width<=room)return;
 // Mantém todos os termos; adapta somente a tipografia da prévia.
 label.textContent=label.textContent.replace(/ /g," ");
 label.style.letterSpacing="-.23px";
 var width=label.getBoundingClientRect().width;
 if(width<=room)return;
 var font=parseFloat(getComputedStyle(label).fontSize);
 var smaller=Math.max(9.5,Math.floor(font*room/width*10)/10);
 if(smaller<font)label.style.fontSize=smaller+"px";
 width=label.getBoundingClientRect().width;
 if(width>room)label.style.transform="scaleX("+((room-.25)/width)+")"
}
function N(){
 var grid=C("grid"),days=[];
 grid.classList.remove("month-roomy");
 grid.querySelectorAll(".dc").forEach(function(cell){
  var list=cell.querySelector(".cl"),date=cell.querySelector(".num");
  if(!list||!date)return;
  var old=date.querySelector(".more");if(old)old.remove();
  date.classList.remove("has-more");
  var chips=Array.from(list.children);
  chips.forEach(function(chip){chip.style.display="";chip.classList.remove("month-wrap")});
  days.push({cell:cell,date:date,chips:chips})
 });
 if(!days.length)return;
 function fits(day){
  var bottom=day.cell.getBoundingClientRect().bottom,count=0;
  while(count<day.chips.length&&day.chips[count].getBoundingClientRect().bottom<=bottom)count++;
  return count
 }
 // Amplia o mês inteiro somente se não esconder nenhum evento adicional.
 var compact=days.map(fits);
 if(days.every(function(day){return day.cell.getBoundingClientRect().height>=69})){
  grid.classList.add("month-roomy");
  if(days.some(function(day,i){return fits(day)<compact[i]}))grid.classList.remove("month-roomy")
 }
 days.forEach(function(day){
  if(!day.cell.getBoundingClientRect().height)return;
  var count=fits(day);
  // Use apenas o espaço restante: a segunda linha nunca toma o lugar de outro evento.
  for(var j=0;j<count;j++){
   var entry=day.chips[j];
   if(!entry.classList.contains("month-event")||entry.scrollWidth<=entry.clientWidth+1)continue;
   entry.classList.add("month-wrap");
   if(fits(day)<count)entry.classList.remove("month-wrap")
  }
  day.chips.forEach(function(chip,i){
   if(i>=count){chip.style.display="none";return}
   if(chip.dataset.monthWide)fitMonthShift(chip)
  });
  if(count===day.chips.length)return;
  var more=h("span","more","+"+(day.chips.length-count));
  more.title="Toque no dia para ver todos os eventos";
  more.setAttribute("aria-hidden","true");
  day.date.classList.add("has-more");
  day.date.appendChild(more)
 })
}
function A(a){var t=c(a);return n[t.getUTCDay()]+", "+t.getUTCDate()+" de "+e[t.getUTCMonth()]}function U(e){return"string"==typeof e&&0===e.indexOf("https://")?e:""}function H(e,a,n){var t=h(n?"div":"button","er"),o=h("i");o.style.background=S(e),t.appendChild(o);var i=h("div");return i.appendChild(h("div","tm",(a?A(e.d)+" · ":"")+function(e){return e.h?e.h+(e.he?" – "+e.he:""):"Dia inteiro"}(e))),i.appendChild(h("div","tt",e.t)),e.x&&i.appendChild(h("div","ds",e.x)),t.appendChild(i),t}function q(e){b.sel=e;vistosDetalhes=[];vistosBusca();var a=C("sheet");a.textContent="",a.appendChild(h("h2","",A(e)));calendarDayFilterNote(a);var n=E(e);n.length||a.appendChild(h("div","empty","Nenhum evento")),n.forEach(function(e){var n=H(e,!1,!0);n.style.cursor="default";var t=n.lastChild;vistosObservacao(e,t);if(e.l){var o=U(e.l);if(o){var i=h("a","",o);i.href=o,i.target="_blank",i.rel="noopener",i.style.display="block",i.style.wordBreak="break-all",t.appendChild(i)}else t.appendChild(h("div","ds",e.l))}if(t.appendChild(h("div","src","f"===e.k?"Feriados no Brasil":"Meus eventos")),b.mcp&&"m"===e.k&&e.rid&&0!==String(e.rid).indexOf("ical_")&&(!e.e||e.e===u(e.d,1))){var r=h("button","eb","Editar");r.onclick=function(){C("ovs").classList.remove("on"),ne(e.d,e)},t.appendChild(r)}var l=U(e.u);if(l){var d=h("a","","Abrir no Google Agenda");d.href=l,d.target="_blank",d.rel="noopener",t.appendChild(d)}a.appendChild(n)});var t=h("button","btn2","+ Adicionar neste dia");t.onclick=function(){C("ovs").classList.remove("on"),ne(e)},a.appendChild(t),L(),C("ovs").classList.add("on"),vistosAtualizarDetalhes()}function P(){FXV();if(window.__sn)window.__sn();C("cal-tools").hidden="ag"!==b.page;vistosMarcaTempo();if(C("app").className="ag"===b.page?("m"===b.view?"mmcal":""):"pgx pg"+b.page,function(){L();var a=C("mt");if("fx"===b.page)a.textContent="Escala fixa";else if("sal"===b.page)a.textContent="Salário";else if(a.textContent=e[b.m],b.y!==+v.slice(0,4)){var n=h("small","",String(b.y));a.appendChild(n)}C("todn").textContent=String(+v.slice(8)),D()}(),"fx"!==b.page)if("sal"!==b.page){var a=b.view;C("wd").style.display="m"===a?"":"none";calendarTools(I()),C("grid").style.display="m"===a?"flex":"none",C("week").style.display="w"===a?"flex":"none",C("vm").classList.toggle("on","m"===a),C("vw").classList.toggle("on","w"===a),"w"===a?function(){var a=C("week");a.textContent="";for(var t=[],o=s(new Date(Date.UTC(b.y,b.m+1,0))),i=s(new Date(Date.UTC(b.y,b.m,1))),r=x(i);r<=o;r=u(r,1))t.push(r);a.appendChild((l=I(),d=h("div","wst"),[[l.tot,"plantões"],[l.nd,"☀︎ diurnos"],[l.nn,"☾ noturnos"],[l.free,"dias livres"],[l.best,"seguidos"]].forEach(function(a,n){var t=h(0===n?"button":"div",0===n?"sbtn":"");t.appendChild(h("b","",GN(a[0]))),t.appendChild(h("span","",a[1]+(0===n?" ›":""))),0===n&&(t.type="button",t.setAttribute("aria-label","Abrir salário de "+e[b.m]),t.onclick=function(){j(b.y,b.m)}),d.appendChild(t)}),d));var l,d;var f={};Te().forEach(function(e){"extra"!==e.t&&(f[e.d]=1)});var m=h("div","wrow whd");m.appendChild(h("div","wg",""));var y=h("div","wcard");y.appendChild(h("span","","")),y.appendChild(h("span","wl","☀︎ Dia")),y.appendChild(h("span","wl","☾ Noite")),m.appendChild(y),a.appendChild(m);var k=h("div","sbody");t.forEach(function(a,t){var o=c(a).getUTCDay(),i=[],r=[];calendarPreview(a).forEach(function(e){var a=O(e);(a&&a.night?r:i).push(e)}),1===+a.slice(8)&&t>0&&k.appendChild(function(a){var n=a.slice(0,7),t=0,o=0;g.forEach(function(e){if(e.d.slice(0,7)===n){var a=O(e);a&&(a.night?o+=a.w:t+=a.w)}});var i=h("div","wmr");i.appendChild(h("span","",e[+a.slice(5,7)-1]+" "+a.slice(0,4)));var r=h("button","mb",GN(t+o)+" plantões · "+GN(t)+" ☀︎ · "+GN(o)+" ☾ ›");return r.type="button",r.onclick=function(e){e.stopPropagation(),j(+a.slice(0,4),+a.slice(5,7)-1)},i.appendChild(r),i}(a));var l=h("div","wrow"+(a<v?" past":""));l.dataset.d=a,l.appendChild(h("div","wg",0===o?String(p(a)):""));var d=h("div","wcard"+(0===o?" su":"")+(6===o?" sa":"")+(a===v?" now":""));d.style.setProperty("--edge",B[z(a)][0]);var s=h("div","wdt"+(0===o?" su":"")+(a===v?" td":"")+(f[a]?" dv":""));s.appendChild(h("span","wdw",n[o])),s.appendChild(h("b","",String(+a.slice(8)))),d.appendChild(s);var u=h("div","wcol1"),C=h("div","wcol1");i.forEach(function(e){u.appendChild(R(e))}),r.forEach(function(e){C.appendChild(R(e))}),d.appendChild(u),d.appendChild(C),l.appendChild(d),l.onclick=function(){q(a)},k.appendChild(l)}),a.appendChild(k),Ie(k),k.addEventListener("scroll",function(){b.wscroll=k.scrollTop});var S=b.y+"-"+b.m,w=+v.slice(0,4)+"-"+(+v.slice(5,7)-1),T=b.wtarget||(S===w?v:i),L=b.wkey===S&&!b.wtarget&&null!=b.wscroll;b.wtarget=null,b.wkey=S,requestAnimationFrame(function(){if(L)k.scrollTop=b.wscroll;else{var e=k.querySelector('[data-d="'+T+'"]');e&&(k.scrollTop+=e.getBoundingClientRect().top-k.getBoundingClientRect().top),b.wscroll=k.scrollTop}})}():function(){
 var month=w(b.y,b.m),grid=C("grid");
 grid.textContent="";
 for(var day=month.start;day<=month.end;){
  var row=h("div","wk");
  row.appendChild(h("div","wn",String(z(day)+1)));
  for(var col=0;col<7;col++){
   var outer=day<month.first||day>month.last,events=calendarPreview(day);
   var cell=h("div","dc"+(col===0?" su":"")+(col===6?" sa":"")+(outer?" out":"")+(day===v?" now":""));
   cell.dataset.d=day;
   cell.setAttribute("role","button");cell.tabIndex=0;
   cell.setAttribute("aria-label",A(day)+" de "+day.slice(0,4)+" · "+events.length+(events.length===1?" evento":" eventos")+(calendarFilter==="all"?" · ver detalhes":" na prévia · ver todos nos detalhes"));
   var date=h("div","num"+(col===0?" su":"")+(day===v?" td":""));
   var dayLabel=h("span","mdate");
   dayLabel.appendChild(h("b","",String(+day.slice(8))));
   date.appendChild(dayLabel);
   cell.appendChild(date);
   var list=h("div","cl");
   events.forEach(function(ev){list.appendChild(MChip(ev,day))});
   cell.appendChild(list);row.appendChild(cell);day=u(day,1)
  }
  grid.appendChild(row)
 }
 requestAnimationFrame(N);setTimeout(N,400);setTimeout(N,1500)
}()}else Re();else Le()}b.ws=x(v),b.wscroll=null;window.addEventListener("resize",function(){setTimeout(N,100)});document.fonts&&document.fonts.ready&&document.fonts.ready.then(function(){N()});var _={"hc campus":"HC","sc sert":"SC",bp:"BP",ue:"UE"},B=[["#cce0fa","#1a1a1a"],["#9ec2ed","#1a1a1a"],["#73a6e0","#ffffff"],["#4780c7","#ffffff"]];function O(e){if("m"!==e.k)return null;var a=/^(HC Campus|SC SERT|BP|UE)(\s+noturno)?(?:\s*[-–]\s*(Tarde|Manh[ãa]|Meio))?$/i.exec(e.t.trim());if(!a)return null;var hw=a[3]?.5:1;/dobrad/i.test(e.x||"")&&(hw*=2);var n=_[a[1].toLowerCase()],t=e.x.trim();if(a[2]||e.h&&e.he&&e.ed&&e.ed>e.d&&e.h>="18:00"&&e.he<="09:00"){var o="";if(t){var i=t.split(/\s+/);o=i[0]+(i.length>1?" ("+i.slice(1).join(" ")+")":"")}return{loc:n,night:!0,w:hw,half:!!a[3],text:"☾ N · "+n+(o?" · "+o:"")}}var r=["☀︎ MT",n],l=/^(P\d+)\s*(.*)$/i.exec(t);if(l){var d=l[1].toUpperCase(),c=l[2].trim().split(/\s+/)[0]||"";/^(CO|Urgência)$/i.test(c)&&(d+=" ("+c+")"),r.push(d)}return{loc:n,night:!1,w:hw,half:!!a[3],text:r.join(" · ")}}function z(e){return(Math.floor(Math.round((c(e)-c("2026-11-22"))/864e5)/7)%4+4)%4}function R(e){var a=h("div","wchip",k(e)+(e.h&&!O(e)?" "+e.h:""));return a.style.background=S(e),a}function I(){for(var e=b.y,a=b.m,n=new Date(Date.UTC(e,a+1,0)).getUTCDate(),t=0,o=0,i=0,r=0,l=0,c=0,s=0,u=1;u<=n;u++){var p=e+"-"+d(a+1)+"-"+d(u),f=0;E(p).forEach(function(e){var a=O(e);a&&(f++,t+=a.w,a.night?s+=a.w:c+=a.w,p>v&&(l+=a.w))}),f?(o++,++i>r&&(r=i)):i=0}return{tot:t,free:n-o,best:r,after:l,nd:c,nn:s}}var M=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];function j(e,a){b.salk=M[a],b.gsk=M[a],b.salY=e,b.salm="sal",b.gchg=0,b.page="sal",P()}function G(e){if("ag"===b.page){if("w"===b.view){var a=new Date(Date.UTC(b.y,b.m+e,1));b.y=a.getUTCFullYear(),b.m=a.getUTCMonth();var n=b.y===+v.slice(0,4)&&b.m===+v.slice(5,7)-1;return b.ws=x(n?v:s(new Date(Date.UTC(b.y,b.m,1)))),P(),void Q()}var t=new Date(Date.UTC(b.y,b.m+e,1));b.y=t.getUTCFullYear(),b.m=t.getUTCMonth(),P(),Q()}}function F(e){var a=e&&e.payload;if("string"==typeof a)try{a=JSON.parse(a)}catch(e){a=null}if(!a&&e&&e.content)for(var n=0;n<e.content.length;n++){var t=e.content[n];if(t&&"text"===t.type)try{a=JSON.parse(t.text);break}catch(e){}}return a||{}}