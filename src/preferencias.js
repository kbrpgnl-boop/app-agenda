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
   if(typeof fs.s==="string"&&/^(?:20\d{2}-(?:0[1-9]|1[0-2])|[a-z]{3}|fix)$/.test(fs.s))b.gsk=fs.s;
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
a.appendChild(h("div","sm","Versão do app: "+APPV));a.appendChild(h("h3","","Conexão da agenda e planilhas"));
var mode=h("div","seg");[["auto","Automático"],["direct","Google direto"]].forEach(function(z){var q=h("button",window.__googleMode()===z[0]?"on":"",z[1]);q.onclick=function(){window.__googleMode(z[0]);e()};mode.appendChild(q)});a.appendChild(mode);
a.appendChild(h("div","sm","Automático usa o acesso do bot quando disponível. No HC, use Google direto para não consultar o Cloudflare."));
a.appendChild(h("h3","","Sincronização"));var t=h("div");t.id="dst",t.textContent=T(),a.appendChild(t);var o=h("button","btn","Sincronizar agora");o.onclick=function(){C("ovd").classList.remove("on"),X()},a.appendChild(o),C("ovd").classList.add("on")},C("msum").onclick=function(){j(b.y,b.m)},C("cal-filter").onchange=function(){calendarFilterChange(this.value)},C("ovd").addEventListener("click",function(e){e.target===this&&this.classList.remove("on")}),C("prev").onclick=function(){G(-1)},C("next").onclick=function(){G(1)},C("tod").onclick=function(){b.page="ag",b.sel=null,b.y=+v.slice(0,4),b.m=+v.slice(5,7)-1,b.ws=x(v),b.wtarget=v,b.wkey=null,P(),Q()},C("addbar").onclick=function(){ne(b.sel||v)},C("ovf").addEventListener("click",function(e){e.target===this&&this.classList.remove("on")}),C("sync").onclick=X,C("ovs").addEventListener("click",function(e){e.target===this&&this.classList.remove("on")}),C("vm").onclick=function(){b.view="m",P()},C("vw").onclick=function(){b.view="w",b.wkey=null,P(),Q()},C("srch").onclick=function(){C("sr").classList.add("on"),C("si").value="",te(),setTimeout(function(){C("si").focus()},50)},C("sc").onclick=function(){C("sr").classList.remove("on")},C("si").addEventListener("input",te),C("grid").addEventListener("click",function(e){var a=e.target.closest?e.target.closest(".dc"):null;a&&a.dataset.d&&q(a.dataset.d)}),C("grid").addEventListener("keydown",function(e){var a=e.target.closest?e.target.closest(".dc"):null;if(a&&a.dataset.d&&(e.key==="Enter"||e.key===" ")){e.preventDefault();q(a.dataset.d)}}),document.addEventListener("keydown",function(e){"Escape"!==e.key?e.target&&("INPUT"===e.target.tagName||"SELECT"===e.target.tagName)||("ArrowLeft"===e.key&&G(-1),"ArrowRight"===e.key&&G(1)):["ovs","ovf","sr","ovd"].forEach(function(e){C(e).classList.remove("on")})}),Ie(C("grid")),window.addEventListener("resize",function(){clearTimeout(Oe),Oe=setTimeout(N,100)}),function(){try{var e=JSON.parse(localStorage.getItem(oe)||"null");if(!(e&&e.ev&&e.ev.length&&e.at>l))return;g.clear(),e.ev.forEach(y),b.cov=e.cov||b.cov;var a=new Date(e.at);b.copyAt=d(a.getDate())+"/"+d(a.getMonth()+1)+" "+d(a.getHours())+":"+d(a.getMinutes())}catch(e){}}(),re(le()),P(),setInterval(function(){document.hidden||!b.mcp||V(!0)},3e5),document.addEventListener("visibilitychange",function(){!document.hidden&&b.mcp&&Date.now()-(b.last||0)>12e4&&V(!0)});document.addEventListener("click",function(){setTimeout(function(){try{window.__sn()}catch(e){}},60)},!0);NavRestore();window.__sn=NavStore;window.__ev=function(dy){return E(dy)};window.__fx=function(){return{ve:ve,fe:fe,z:z,v:v}};window.__ymd={add:u,v:v};window.__chip=function(e){var oo=O(e);if(oo){var pp=oo.text.split(" · "),q=pp[2]||"",pm=/^P\d+/i.exec(q),rm=/(CO|Urg[eê]ncia)/i.exec(q),rl=rm?(/^urg/i.test(rm[1])?"URG":"CO"):"";return{t:(oo.night?"N ":"MT ")+oo.loc+(pm||rl?" "+(pm?pm[0].toUpperCase():"")+(pm&&rl?" ":"")+rl:""),c:S(e),n:oo.night}}return{t:k(e),c:S(e)}};var snl="";function tb(){try{var sk=b.page+b.view+b.fxv+b.y+b.m+b.ws;if(sk!==snl){snl=sk;window.__sn()}}catch(e){}}setInterval(function(){document.hidden||tb()},900);document.addEventListener("click",function(){setTimeout(tb,80)},!0);(function(){
