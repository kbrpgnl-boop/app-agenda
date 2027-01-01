function GCycleLabel(x){
 if(!x||x.gen||x.pad||!/^20\d{2}-(0[1-9]|1[0-2])-\d{2}$/.test(x.e||""))return x?GTL(x):"";
 return GMonthNames[Number(x.e.slice(5,7))-1]
}
function GCycleRange(x){
 if(!x||x.gen||x.pad)return "";
 var a=x.a,z=x.z;
 if(x.s&&x.e&&x.s.slice(0,4)!==x.e.slice(0,4))a+="/"+x.s.slice(2,4);
 return a+" – "+z
}
function GPeriodNav(e,list,i,opt){
 var cur=list[i];if(!cur)return;
 var nv=h("div","gnav"),pb=h("button","","‹"),nb=h("button","","›"),tt=h("button","gtt gcurrent-period");
 pb.type=nb.type=tt.type="button";
 pb.disabled=i<=0;nb.disabled=i>=list.length-1;
 function move(index,which){if(!list[index])return;opt.pick(list[index]);var active=e.querySelector(which);if(active&&active.disabled)active=e.querySelector(".gcurrent-period");if(active)active.focus({preventScroll:true})}
 pb.setAttribute("aria-label",opt.prev);pb.className="gperiod-prev";pb.onclick=function(){move(i-1,".gperiod-prev")};
 nb.setAttribute("aria-label",opt.next);nb.className="gperiod-next";nb.onclick=function(){move(i+1,".gperiod-next")};
 var title=opt.label(cur),detail=opt.detail(cur),badge=opt.badge(cur);
 tt.setAttribute("aria-label",opt.action+": "+title+(detail?", "+detail:"")+(badge?", "+badge:""));tt.setAttribute("aria-haspopup","dialog");
 tt.appendChild(h("b","",title+" ▾"));tt.appendChild(h("small","",detail));
 if(badge)tt.appendChild(h("span","gcurrent-badge",badge));
 tt.onclick=function(){GPeriodDialog(list,opt,cur,e)};
 nv.appendChild(pb);nv.appendChild(tt);nv.appendChild(nb);e.appendChild(nv)
}
function GPeriodDialog(list,opt,cur,e){
 var m=h("div","gmod gcycle-modal"),bx=h("div","gcycle-sheet");m.appendChild(bx);
 m.setAttribute("role","presentation");bx.setAttribute("role","dialog");bx.setAttribute("aria-modal","true");bx.setAttribute("aria-label",opt.dialog);
 var prev=document.activeElement,close=h("button","gcycle-close","×"),head=h("div","gcycle-head"),title=h("div");
 function focus(n){if(n&&n.isConnected)n.focus({preventScroll:true})}
 function dismiss(){m.remove();focus(prev)}
 function pick(x){m.remove();opt.pick(x);focus(e.querySelector(".gcurrent-period"))}
 m.onclick=function(ev){if(ev.target===m)dismiss()};
 bx.onkeydown=function(ev){
  if(ev.key==="Escape"){ev.preventDefault();dismiss()}
  if(ev.key==="Tab"){
   var buttons=Array.from(bx.querySelectorAll("button:not(:disabled)")),first=buttons[0],last=buttons[buttons.length-1];
   if(ev.shiftKey&&document.activeElement===first){ev.preventDefault();focus(last)}
   if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();focus(first)}
  }
 };
 title.appendChild(h("h3","",opt.heading));title.appendChild(h("p","gcycle-hint",opt.hint));
 close.type="button";close.setAttribute("aria-label",opt.close);close.onclick=dismiss;head.appendChild(title);head.appendChild(close);bx.appendChild(head);
 var grid=h("div","gcycle-grid"),items=list.filter(function(x){return !opt.extra(x)});
 if(opt.reverse)items.reverse();
 items.forEach(function(x){
  var selected=x===cur,badge=opt.badge(x),label=opt.cardLabel?opt.cardLabel(x):opt.label(x),r=opt.detail(x);
  var bt=h("button","gcycle-card"+(selected?" on":"")+(badge==="Ciclo atual"?" current":"")),top=h("div","gcycle-top");
  bt.type="button";bt.setAttribute("aria-pressed",String(selected));
  bt.setAttribute("aria-label",label+(r?", "+r:"")+(badge?", "+badge:""));
  top.appendChild(h("strong","",label));top.appendChild(h("span","gcycle-check",selected?"✓":""));
  bt.appendChild(top);if(r)bt.appendChild(h("small","gcycle-range",r));
  if(badge)bt.appendChild(h("span","gcycle-badge",badge==="Ciclo atual"?"Atual":badge));
  bt.onclick=function(){pick(x)};grid.appendChild(bt);
 });
 if(!grid.children.length)grid.appendChild(h("p","gcycle-hint",opt.empty));
 bx.appendChild(grid);
 var footer=h("div","gcycle-footer");
 list.filter(opt.extra).forEach(function(x){var selected=x===cur,bt=h("button","gcycle-option"+(selected?" on":""),(selected?"✓ ":"")+opt.label(x));bt.type="button";bt.setAttribute("aria-pressed",String(selected));bt.onclick=function(){pick(x)};footer.appendChild(bt)});
 var change=h("button","gcycle-option gcycle-change","Trocar planilha / ano");change.type="button";change.onclick=function(){m.remove();b.gchg=1;Re();focus(e.querySelector(".gin"))};footer.appendChild(change);bx.appendChild(footer);
 document.body.appendChild(m);focus(close)
}
async function GLoadTab(tab,rng,id,rev){
 try{
  if(!navigator.onLine)throw new Error("offline");
  var o=await GPull(id,tab,rng);
  if(GID()!==id||GS.rev!==rev)return;
  var D={sid:id,f:o.f,r:o.r,at:Date.now(),start:o.start};
  delete GRetryAt[GKey2(id,"retry:"+tab)];
  GS.d[tab]=D;GCs(tab);D=GS.d[tab];
  GQg(id).filter(function(z){return z.tab===tab}).forEach(function(z){GAp(D,z)});
  return D;
 }catch(x){
  if(GID()!==id||GS.rev!==rev)return;
  GRetryAt[GKey2(id,"retry:"+tab)]=Date.now()+45000;
  var c=GCl(tab,id);if(!c)throw x;
  c.off=1;c.cc=1;GS.d[tab]=c;
  GQg(id).filter(function(z){return z.tab===tab}).forEach(function(z){GAp(c,z)});
  if(!GS.offw){GS.offw=1;wm((x&&x.partial?"Resumo incompleto na planilha":"Sem conexão com a planilha")+": mostrando a cópia salva"+(c.r?", edições ficam no aparelho":""),1)}
  return c;
 }
}
function GMT(tabs,title){var Y=+((title||"").match(/20\d\d/)||[v.slice(0,4)])[0],o=[],pad=null,MS={jan:1,fev:2,mar:3,abr:4,mai:5,jun:6,jul:7,ago:8,set:9,out:10,nov:11,dez:12};function mn(w){return MS[String(w).toLowerCase().slice(0,3)]||0}tabs.forEach(function(t){var tt=String(t).trim(),m=/^Gastos\s+(\d\d)\/(\d\d)\s*-\s*(\d\d)\/(\d\d)$/.exec(tt),a1,a2,z1,z2;if(m){a1=+m[1];a2=+m[2];z1=+m[3];z2=+m[4]}else{m=/^Gastos\s+(\d{1,2})\s*(?:de\s+)?([a-zçã]+)\s*(?:-|–|a)\s*(\d{1,2})\s*(?:de\s+)?([a-zçã]+)/i.exec(tt);if(m&&mn(m[2])&&mn(m[4])){a1=+m[1];a2=mn(m[2]);z1=+m[3];z2=mn(m[4])}else{/padr[aã]o/i.test(tt)&&!pad&&(pad=t);return}}o.push({t:t,a:d(a1)+"/"+d(a2),z:d(z1)+"/"+d(z2),s:(a2<=z2?Y:Y-1)+"-"+d(a2)+"-"+d(a1),e:Y+"-"+d(z2)+"-"+d(z1)})});o.length||tabs.forEach(function(t){/^(sal[aá]rio|investimento|resumo|tabela)/i.test(String(t).trim())||o.push({t:t,a:t,z:"",s:"",e:"",gen:1})});o.sort(function(a,c){return a.e<c.e?-1:a.e>c.e?1:0});var cur=null;o.forEach(function(x){x.s<=v&&v<=x.e&&(cur=x)});cur||o.forEach(function(x){x.s<=v&&(cur=x)});o.cur=cur||o[o.length-1]||null;pad&&o.push({t:pad,a:"Gastos",z:"Padrão",s:"",e:"",pad:1});return o}
// Recupera somente a leitura, por um gesto explícito de sincronização.
// Uma falha anterior ao login não deve deixar a aba financeira bloqueada até recarregar.
function GManualReadRefresh(){
 var id=GID();if(!id||GS.sid!==id||!navigator.onLine)return;
 if(GS.busy){GS.manualReadRev=GS.rev;return}
 if(!GS.err&&GS.tabs&&!GS.tabsC&&!Object.values(GS.d).some(function(d){return d.off}))return;
 GS.err="";GS.et="";GS.stale=1;GS.offw=0;
 if(b.page==="sal")Re();
}
// Leitura explícita pelo modo Automático já selecionado na V52.
function GResumeReadOK(id,rev){
 return b.page==="sal"&&b.salm==="res"&&!b.gchg&&b.mcp&&navigator.onLine&&
  GS.sid===id&&GID()===id&&GS.rev===rev&&window.__googleMode?.()==="auto"
}
function GSummaryRetry(e,id){
 var rev=GS.rev,btn=h("button","btn2","Atualizar resumo");
 btn.type="button";btn.dataset.retrySummary="1";
 var msg=GINFO(e,"",btn).firstChild;
 function waiting(){return window.__googleServiceState("sheets")==="bot_unavailable"}
 function show(){
  if(!btn.isConnected)return;
  btn.disabled=waiting();
  msg.textContent=btn.disabled?"O bot não confirmou a leitura da planilha. Aguarde até 30 segundos.":"A lista ou o resumo está em cópia salva. Atualize só a leitura, sem enviar edições.";
  if(btn.disabled)setTimeout(show,1000)
 }
 btn.onclick=function(){
  if(!btn.isConnected||GS.busy||!GResumeReadOK(id,rev))return;
  if(waiting())return show();
  btn.disabled=true;msg.textContent="Atualizando lista e resumo…";
  GS.stale=1;GEns(true)
 };
 show()
}
async function GEns(summaryOnly){
 var id=GID();if(!id)return;
 GSelect(id);GPref(id);if(GS.busy)return;
 var rev=GS.rev, sal="sal"===b.salm,res="res"===b.salm,tab=sal?"Salário":res?"Resumo Gastos":GS.tab;
 var resMetaDue=res&&(summaryOnly||GS.resMetaSid!==id||!GS.resMetaAt||Date.now()-GS.resMetaAt>=300000);
 if(!resMetaDue&&GS.tabs&&!GS.tabsC&&tab&&GS.d[tab]&&!GS.d[tab].cc&&!GS.stale&&Date.now()-GS.d[tab].at<300000)return;
 if(!navigator.onLine){
  if(!GS.d[tab])GS.err="sem conexão e sem cópia salva para esta aba";
  return;
 }
 if(GRetryAt[GKey2(id,"retry:"+tab)]>Date.now()&&!GS.stale)return;
 if(GS.err&&!GS.stale&&GS.et===(GS.tabs?(sal?"S":res?"R":"G")+tab:"L"))return;
 GS.busy=1;GS.err="";GS.stale=0; // cada pedido de releitura vale uma tentativa, mesmo que a lista de abas falhe
 try{
  if(!GS.tabs||GS.tabsC||resMetaDue){
   var o,cachedMeta=false;
   try{if(!navigator.onLine)throw new Error("sem conexão");o=await GC("list_sheets",{spreadsheetId:id});
    if(!o||!Array.isArray(o.titles))throw new Error("Lista de abas sem confirmação.");
    try{localStorage.setItem(GKey2(id,"meta"),JSON.stringify(o))}catch(z){}
   }catch(x){if(GDenied(id))throw x;cachedMeta=true;try{o=JSON.parse(localStorage.getItem(GKey2(id,"meta"))||"null")}catch(z){}
    if(!o||!Array.isArray(o.titles))throw x
   }
   if(GID()!==id||GS.rev!==rev)return;
   GS.title=o.title||"";GS.tabs=o.titles||[];GS.tabsC=0;GS.resMetaSid=id;GS.resMetaAt=Date.now();GS.resMetaCached=cachedMeta;GLn(id,GS.title);

   GS.mt=GMT(GS.tabs,GS.title);NavPickCycle();
  }
  tab=sal?"Salário":res?"Resumo Gastos":GS.tab;
  if(tab){
   if(summaryOnly&&!GResumeReadOK(id,rev))return;
   if(!summaryOnly&&GRecords(id).length&&!GSQStatus[id])await GSync(id);
   if(GID()!==id||GS.rev!==rev)return;
   GS.stale=0;
   await GLoadTab(tab,GTabRange(tab),id,rev);
   if(!summaryOnly&&GID()===id&&GS.rev===rev)GPre(id);
  }else{
   GS.err="nenhuma aba de gastos encontrada (abas: "+(GS.tabs||[]).slice(0,8).join(", ")+")";
   GS.et=(sal?"S":res?"R":"G")+tab;
  }
 }catch(x){
  if(GID()===id&&GS.rev===rev){if(GDenied(id)){GS.d={};GS.tabs=null;GS.mt=null;GS.title=""}GS.err=GErr(x);GS.et=GS.tabs?(sal?"S":res?"R":"G")+tab:"L"}
 }finally{
  if(GS.rev===rev){
   GS.busy=0;
   if(GS.manualReadRev===rev){delete GS.manualReadRev;GManualReadRefresh()}
   if("sal"===b.page)Re();
  }
 }
}
