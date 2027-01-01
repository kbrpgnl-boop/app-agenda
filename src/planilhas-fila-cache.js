// Resumo de leitura da fila local: não enfileira nem sincroniza alterações.
var GPendingKey=/^agenda-sheet-v2-([^:]+):q:.+$/;
var GPendingMounts=[], GPendingDetails=null, GPendingTimer=null, GPendingLast=null;
function GPendingState() {
 var sheets=new Map(), named=new Map(), legacy=0, legacyUnknown=false;
 try {
  var list=GLs();
  if(Array.isArray(list))list.forEach(function(x){
   if(x&&typeof x.id==="string"&&typeof x.n==="string"&&x.n.trim())named.set(x.id,x.n.trim());
  });
  Object.keys(localStorage).forEach(function(key){
   var m=GPendingKey.exec(key),id;
   if(!m)return;
   try{id=decodeURIComponent(m[1])}catch(e){return}
   var raw=localStorage.getItem(key);
   if(raw===null)return;
   if(!sheets.has(id))sheets.set(id,{id:id,label:"",count:0,invalid:0});
   var group=sheets.get(id);
   group.count++;
   try{
    var item=JSON.parse(raw);
    if(!item||item.sid!==id||!Array.isArray(item.cells)||!item.cells.length)group.invalid++;
   }catch(e){group.invalid++}
  });
  var old=GLegacy();
  if(old){
   try{var parsed=JSON.parse(old);if(Array.isArray(parsed))legacy=parsed.length;else legacyUnknown=true}
   catch(e){legacyUnknown=true}
  }
 }catch(e){}
 var groups=Array.from(sheets.values());
 groups.forEach(function(g){
  var name=named.get(g.id);
  if(!name){
   try{var m=JSON.parse(localStorage.getItem(GKey2(g.id,"meta"))||"null");
    if(m&&typeof m.title==="string")name=m.title.trim();
   }catch(e){}
  }
  g.label=name||("Planilha …"+g.id.slice(-6));
 });
 groups.sort(function(a,b){return a.label.localeCompare(b.label,"pt-BR")||a.id.localeCompare(b.id)});
 return {groups:groups,total:groups.reduce(function(n,g){return n+g.count},0),
  legacy:legacy,legacyUnknown:legacyUnknown};
}
function GPendingWords(s){
 if(s.total){
  var caption=s.total===1?"1 operação pendente no Sheets":s.total+" operações pendentes no Sheets";
  return s.legacy||s.legacyUnknown?caption+" + fila antiga":caption;
 }
 return s.legacy||s.legacyUnknown?"Pendências antigas do Sheets":"";
}
function GPendingPaint(m,s){
 var words=GPendingWords(s);
 m.row.hidden=!words;
 if(m.label.textContent!==words)m.label.textContent=words;
}
function GPendingRepaint(){
 GPendingTimer=null;
 var s=GPendingState(), words=GPendingWords(s);
 GPendingMounts.forEach(function(m){GPendingPaint(m,s)});
 var live=document.getElementById("gpending-live");
 if(live&&GPendingLast!==null&&GPendingLast!==words)
  live.textContent=words||"Não há mais alterações pendentes no Sheets.";
 GPendingLast=words;
 if(GPendingDetails&&GPendingDetails.open)GPendingFill(GPendingDetails.body,s);
}
function GPendingSchedule(){
 if(GPendingTimer===null)GPendingTimer=setTimeout(GPendingRepaint,90);
}
function GPendingMount(row){
 if(!row)return;
 var button=h("button","gpending-chip"), inner=h("span"), label=h("span");
 button.type="button";button.setAttribute("aria-haspopup","dialog");
 var ns="http://www.w3.org/2000/svg", icon=document.createElementNS(ns,"svg"), path=document.createElementNS(ns,"path");
 icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("aria-hidden","true");
 path.setAttribute("d","M5 3h14v18H5zM8 8h8M8 12h8M8 16h5");
 path.setAttribute("fill","none");path.setAttribute("stroke","currentColor");path.setAttribute("stroke-width","1.8");
 path.setAttribute("stroke-linecap","round");path.setAttribute("stroke-linejoin","round");icon.appendChild(path);
 inner.appendChild(icon);inner.appendChild(label);button.appendChild(inner);
 button.onclick=function(){GPendingOpen(button)};
 row.appendChild(button);
 var m={row:row,label:label};
 GPendingMounts.push(m);GPendingPaint(m,GPendingState());
}
function GPendingFill(body,s){
 body.textContent="";
 if(!s.total&&!s.legacy&&!s.legacyUnknown){
  body.appendChild(h("p","","Não há alterações pendentes neste aparelho."));
  return;
 }
 if(s.groups.length){
  var ul=h("ul");
  s.groups.forEach(function(g){
   var str=g.label+" · "+g.count+(g.count===1?" operação":" operações");
   if(g.invalid)str+=" ("+g.invalid+(g.invalid===1?" registro ilegível)":" registros ilegíveis)");
   ul.appendChild(h("li","",str));
  });
  body.appendChild(ul);
  body.appendChild(h("p","","Para conferir ou sincronizar, abra Salário e selecione a planilha correspondente; edições da Escala Fixa ficam na própria aba Escala Fixa."));
 }
 if(s.legacy||s.legacyUnknown){
  var old=s.legacyUnknown?"Há registros antigos":s.legacy===1?"1 alteração antiga":s.legacy+" alterações antigas";
  body.appendChild(h("p","",old+" sem planilha identificada. Não serão enviadas automaticamente. A opção de baixar esses registros fica em Salário."));
 }
}
function GPendingOpen(trigger){
 if(!GPendingDetails){
  var dialog=h("dialog","gpending-dialog"),title=h("h2","","Pendências do Sheets"),body=h("div"),close=h("button","","Fechar");
  dialog.id="gpending-dialog";title.id="gpending-title";dialog.setAttribute("aria-labelledby",title.id);
  close.type="button";close.autofocus=true;close.onclick=function(){dialog.close()};
  dialog.appendChild(title);dialog.appendChild(body);dialog.appendChild(close);
  dialog.addEventListener("close",function(){
   var t=dialog.trigger;
   if(t&&t.isConnected&&!t.parentNode.hidden){t.focus();return}
   var bot=document.getElementById("botp");
   var fallback=bot&&bot.classList.contains("on")&&bot.querySelector(".bh button")||document.getElementById("sync");
   if(fallback)fallback.focus();
  });
  dialog.body=body;document.body.appendChild(dialog);GPendingDetails=dialog;
 }
 var d=GPendingDetails;
 if(d.open)return;
 d.trigger=trigger;GPendingFill(d.body,GPendingState());d.showModal();
}
GPendingMount(document.getElementById("gpending-main"));
GPendingLast=GPendingWords(GPendingState());
window.addEventListener("storage",function(e){
 if(e.key===null||e.key==="gl"||e.key==="agenda-gs-q"||GPendingKey.test(e.key)||
  /^agenda-sheet-v2-[^:]+:meta$/.test(e.key))GPendingSchedule();
});
document.addEventListener("visibilitychange",function(){if(!document.hidden)GPendingSchedule()});
function GNet(x){return!navigator.onLine||/failed to fetch|networkerror|load failed|network request|timeout|abort/i.test(String(x&&x.message||x))}
function GDisp(val){if("="!==String(val).charAt(0))return val;var s=Gsum(val);return null==s?val:String(Math.round(100*s)/100).replace(".",",")}
function GAp(D,z){if(!D||!D.r)return;D.r[z.r]=D.r[z.r]||[];D.f[z.r]=D.f[z.r]||[];D.r[z.r][z.c]=z.val;D.f[z.r][z.c]=GDisp(z.val)}
function GRange(tab,cell){return "'"+tab.replace(/'/g,"''")+"'!"+cell}
function GCell(v){return v==null?"":Gn(v).trim()}
function GEnq(id,ch,meta){
 if(!id||!ch.length)throw new Error("Planilha de origem não identificada.");
 var cells=ch.map(function(c){
  if(typeof c.tab!=="string"||!c.tab||!Number.isSafeInteger(c.r)||c.r<0||
     !Number.isSafeInteger(c.c)||c.c<0||c.old==null||typeof c.val!=="string")
   throw new Error("Alteração sem célula ou valor de origem.");
  return {tab:c.tab,r:c.r,c:c.c,val:c.val,old:GCell(c.old)};
 });
 var suffix=typeof crypto!=="undefined"&&crypto.randomUUID?crypto.randomUUID():
  Math.random().toString(36).slice(2);
 var key=GKey2(id,"q:"+String(Date.now()).padStart(14,"0")+":"+String(++GSQSeq).padStart(12,"0")+":"+suffix);
 try{localStorage.setItem(key,JSON.stringify({sid:id,cells:cells,attempted:false,meta:meta||null}));GPendingSchedule()}
 catch(e){throw new Error("Não consegui guardar a alteração neste aparelho. Ela não foi enviada.")}
 if(GS.sid===id&&GID()===id){
  cells.forEach(function(c){GAp(GS.d[c.tab],c)});
 }
 return key;
}
async function GWrite(id,rec,permit){
 if(typeof permit!=="function")throw new Error("Confirme a sessão e a planilha.");permit();
 var item=rec.item;
 if(!item)throw new Error("Há um registro de fila ilegível. Nenhuma alteração desse registro foi enviada.");
 if(item.meta&&item.meta.kind==="fixa"){if(!FXIsConfirmed(id))throw Error("Confirme a planilha independente da Escala Fixa para retomar.");var raw=await GC("get_grid",{spreadsheetId:id,range:"'Escala Fixa'!A1:K80"}),p=FXParse(raw);permit();if(!FXMarker(raw)||!p||JSON.stringify(p.loc)!==JSON.stringify(item.meta.layout))throw Error("Layout da Escala Fixa mudou; edição continua guardada.");}
 var cells=item.cells.map(function(c){
  if(!c||typeof c.tab!=="string"||!c.tab||!Number.isSafeInteger(c.r)||c.r<0||
     !Number.isSafeInteger(c.c)||c.c<0||typeof c.old!=="string"||typeof c.val!=="string")
   throw new Error("Registro antigo ou danificado. Revise a fila antes de sincronizar.");
  return {range:GRange(c.tab,GA(c.r,c.c)),old:c.old,val:c.val};
 });
 var vals=[];
 for(var p=0;p<cells.length;p+=8){
  var group=cells.slice(p,p+8);
  var part=await Promise.all(group.map(async function(c){
   permit();var o=await GC("get_grid",{spreadsheetId:id,range:c.range,only:"r"});permit();
   if(!o||!Array.isArray(o.r))throw new Error("Leitura da planilha sem confirmação.");
   return o.r[0]&&o.r[0][0];
  }));
  vals=vals.concat(part);
 }
 var rest=[],already=0;
 for(var i=0;i<cells.length;i++){
  var c=cells[i], raw=vals[i], cur=GCell(raw), target=GCell(c.val);
  var numericTarget=typeof raw==="number"&&/^-?\d+(?:[,.]\d+)?$/.test(target)&&
   Number(target.replace(",","."))===raw;
  if(cur===target||numericTarget){if(cur!==c.old)already++;continue}
  if(cur!==c.old)throw new Error("Conflito em "+c.range+": a planilha mudou. A edição continua guardada.");
  rest.push({range:c.range,values:[[c.val]]});
 }
 permit();if(!rest.length)return;
 if(item.attempted)throw new Error("Envio anterior sem confirmação. Valores precisam de revisão antes de novo envio; edição continua guardada.");
 if(localStorage.getItem(rec.key)===null)return;
 item.attempted=true;
 localStorage.setItem(rec.key,JSON.stringify(item));
 permit();await GC("batch_update",{spreadsheetId:id,data:rest,routeCheck:permit});permit();
}
function GSLock(id,fn){
 var message="Este navegador não oferece trava segura; fila mantida. Use um navegador compatível para sincronizar.";
 var entered=false;
 try{
  if(!navigator.locks||typeof navigator.locks.request!=="function")return Promise.reject(new Error(message));
  return Promise.resolve(navigator.locks.request("agenda-sheet-sync-v2-"+id,{ifAvailable:true},function(lock){
   entered=true;if(!lock)throw new Error("Outra aba está sincronizando. Pendências guardadas; tente mais tarde.");return fn();
  })).catch(function(e){if(!entered)throw new Error(message);throw e});
 }catch(e){return Promise.reject(new Error(message))}
}
function GSync(id,explicit){
 if(id===undefined)id=GID();
 if(!id||!navigator.onLine||!b.mcp)return Promise.resolve();
 if(GSSync[id])return GSSync[id];
 if(!GRecords(id).length)return Promise.resolve();
 var done=0;
 var p=Promise.resolve().then(function(){
  return GSLock(id,async function(){
   if(typeof window.__googleSheetPermit!=="function")throw new Error("Não foi possível confirmar a rota da planilha.");
   var route=window.__googleSheetPermit(id,explicit===true),permit=function(requestId){route(requestId);if(id!==GID()&&id!==FXSel())throw new Error("A planilha selecionada mudou. Pendências guardadas.")};
   // Releia a fila após cada confirmação. Só remova o registro confirmado.
   while(navigator.onLine&&done<50){
    var r=GRecords(id)[0];if(!r)break;
    permit();await GWrite(id,r,permit);permit();
    localStorage.removeItem(r.key);done++;GPendingSchedule();
   }
   delete GSQStatus[id];
  })
 }).catch(function(x){
  GSQStatus[id]=GNet(x)?"Sem confirmação do envio. As alterações continuam guardadas.":
   "Alterações ainda guardadas. "+String(x&&x.message||x).slice(0,200);
  if(id===GID())wm(GSQStatus[id],1);
 }).finally(function(){
  delete GSSync[id];
  if(id===GID()&&GS.sid===id){
   if(done)GS.stale=1;
   if("sal"===b.page)Re();
  }
 });
 GSSync[id]=p;return p;
}
function GRetrySync(){
 var id=GID();if(!navigator.onLine)return;
 if(id)GSync(id);var fx=FXSel();if(fx&&fx!==id)GSync(fx).then(function(){if(!GRecords(fx).length)Be()});if(!id)return;
 if(GS.sid===id&&"sal"===b.page&&Object.values(GS.d).some(function(d){return d.off})){
  GS.stale=1;Re();
 }
}
window.addEventListener("online",function(){
 GRetrySync();
 if(b.page==="sal"){
  GS.stale=1;GS.err="";GS.et="";GS.offw=0;
  Re()
 }else if(b.page==="fx")Le();
});
// Atualiza apenas o estado visual do botão; a fila continua guardada até o aceite.
window.addEventListener("offline",function(){if(b.page==="fx")Le()});
document.addEventListener("visibilitychange",function(){if(!document.hidden)GRetrySync()});
// Só troca a cópia conferida do Resumo por outra também conferida.
var GSummaryHeld=Object.create(null);
function GSummaryGuard(id,tab,o){
 if(tab!=="Resumo Gastos")return;
 if(GSummaryWhole(o,true)||!GSummaryWhole(GCl(tab,id,true),true)){delete GSummaryHeld[id];return}
 GSummaryHeld[id]=1;var e=new Error("O Resumo anual veio incompleto ou com erro.");e.partial=true;throw e
}
var GReads=Object.create(null), GRetryAt=Object.create(null);
function GTabRange(tab){return tab==="Salário"?"A1:L613":tab==="Resumo Gastos"?"A1:T100":"A1:Q70"}
function GPull(id,tab,rng){
 var key=GKey2(id,"read:"+tab+":"+rng);
 var start=Date.now();
 if(!GReads[key])GReads[key]=GC("get_grid",{spreadsheetId:id,range:GRange(tab,rng)}).catch(function(err){
  var legacy=rng==="A1:T100"?"A1:T40":rng==="A1:Q70"?"A1:L70":null;
  if(!legacy||!/exceeds grid limits|grid limits|limites da grade/i.test(String(err&&err.message||"")))throw err;
  return GC("get_grid",{spreadsheetId:id,range:GRange(tab,legacy)})
 }).then(function(o){
  if(!o||!Array.isArray(o.f)||!Array.isArray(o.r))throw new Error("Leitura da planilha sem confirmação.");
  o.start=start;GSummaryGuard(id,tab,o);
  return o;
 }).finally(function(){delete GReads[key]});
 return GReads[key];
}
function GPre(id){
 if(!id||!navigator.onLine||!b.mcp||GS.pf===id)return;
 var rev=GS.rev, cur=GS.tab, tabs=GS.tabs||[];
 var list=[cur,"Salário","Resumo Gastos"].filter(function(t,i,a){return t&&a.indexOf(t)===i&&tabs.indexOf(t)>=0});
 if(!list.length)return;
 GS.pf=id;
 (async function(){for(var k=0;k<list.length;k++){
  var t=list[k],key=GKey2(id,GTabCache(t));
  if(GID()!==id||GS.sid!==id||GS.rev!==rev||!navigator.onLine)return;
  if(GPreNext[key]>Date.now())continue;
  var old=GCl(t,id,true);if(old&&old.at&&Date.now()-old.at<300000)continue;
  var start=Date.now();GPreNext[key]=start+120000;
  try{
   var o=await GPull(id,t,GTabRange(t));
   // Persistir somente os dados confirmados e nunca substituir uma cópia mais recente.
   if(GID()===id&&GS.sid===id&&GS.rev===rev){
    GStoreConfirmed(key,o.f,o.r,Date.now(),o.start);
    if((b.salm==="sal"?"Salário":b.salm==="res"?"Resumo Gastos":GS.tab)===t&&b.page==="sal"&&!GS.d[t]){
     GPref(id);Re()
    }
   }
  }catch(z){ // Uma aba indisponível não impede guardar as demais.
   if(GUnsaved[key]===1&&b.page==="sal"&&!document.querySelector(".gmod"))Re()
  }
 }})().finally(function(){if(GS.pf===id&&GS.rev===rev)GS.pf=null});
}
function GQueueView(id){
 if(GDenied(id))return;
 var m=h("div","gmod"),bx=h("div"),list=GRecords(id);
 m.appendChild(bx);m.onclick=function(e){if(e.target===m)m.remove()};
 bx.appendChild(h("h3","","Alterações guardadas neste aparelho"));
 list.forEach(function(r){
  var label=r.item?r.item.cells.map(function(c){
   return c.tab+" "+GA(c.r,c.c)+": "+(c.old||"(vazio)")+" → "+(c.val||"(vazio)");
  }).join(" · "):"Registro ilegível";
  bx.appendChild(h("p","sm",label));
  var del=h("button","btn2","Retirar da fila sem enviar");
  del.onclick=async function(){
   if(!confirm("Retirar estas alterações do aparelho sem enviá-las para o Sheets?"))return;
   if(GSSync[id])return void wm("Aguarde terminar a sincronização antes de retirar alterações.",1);
   await GSLock(id,function(){localStorage.removeItem(r.key);GPendingSchedule()});
   delete GSQStatus[id];
   if(GID()===id){GS.stale=1;GS.d={};Re()}else if(FXSel()===id){FXSt.live=false;Be();if(b.page==="fx")Le()}
   m.remove();
  };
  bx.appendChild(del);
 });
 var close=h("button","btn2","Fechar");close.onclick=function(){m.remove()};bx.appendChild(close);
 document.body.appendChild(m);
}
function GBan(e){
 var id=GID(), list=GRecords(id), old=GLegacy();
 if(id&&Object.keys(GUnsaved).some(function(k){return k.indexOf(GKey2(id,""))===0}))GINFO(e,"A cópia mais nova não foi guardada neste aparelho, provavelmente por falta de espaço. Sem internet, pode aparecer uma versão anterior. O app tenta de novo a cada leitura; as edições na fila não são afetadas.");
 var state=typeof window.__googleServiceState==="function"?window.__googleServiceState("sheets"):"unknown";
 var summary=GS.d["Resumo Gastos"];
 if(!GS.busy&&summary&&(summary.off||GS.resMetaCached)&&GResumeReadOK(id,GS.rev))GSummaryRetry(e,id);
 else if(state==="bot_unavailable")GINFO(e,"O bot não confirmou acesso ao Sheets. Tente de novo em 30 segundos ou escolha Google direto nas configurações.");
 if(["reauth","permissions","unauthorized","permission_denied","authenticating"].includes(state))GINFO(e,"Google direto: sessão ou permissões precisam de revisão. A fila continua guardada. Entre com a mesma conta e confirme Sincronizar agora.");
 if(old&&!GDenied(id)){
  var exp=h("button","btn2","Baixar pendências antigas");
  exp.onclick=function(){
   var u=URL.createObjectURL(new Blob([old],{type:"application/json"})),a=h("a");
   a.href=u;a.download="edicoes-antigas-sem-planilha.json";e.appendChild(a);a.click();a.remove();
   setTimeout(function(){URL.revokeObjectURL(u)},3000);
  };
  GINFO(e,"Há edições antigas sem identificação da planilha. Continuam guardadas e não serão enviadas automaticamente.",exp);
 }
 if(!list.length)return;
 if(GDenied(id))return void GINFO(e,"Há "+list.length+" operação(ões) guardadas para esta planilha. Continuam neste aparelho e aparecem depois que o Google confirmar uma conta com acesso.");
 var s=GINFO(e,GSQStatus[id]||("Há "+list.length+" operação(ões) aguardando esta planilha."));
 var see=h("button","btn2","Ver alterações");see.onclick=function(){GQueueView(id)};s.appendChild(see);
 if(navigator.onLine){var bt=h("button","btn2","Sincronizar agora");bt.onclick=function(){GSync(id,true)};s.appendChild(bt)}
}
function GOff(e,D){
 if(D===GS.d["Resumo Gastos"]&&GSummaryHeld[D.sid])GINFO(e,"O Resumo na planilha está incompleto ou com erro. Mostrando a última cópia conferida"+(D.at?", de "+new Date(D.at).toLocaleDateString("pt-BR"):"")+".");
 if(D.off||!navigator.onLine){GINFO(e,D.r?"Cópia salva. Alterações ficam neste aparelho até a sincronização.":"Cópia salva (somente leitura).");return}
 if(D.cc)GINFO(e,"Mostrando a última cópia salva. O app atualiza em segundo plano.")
}
// Mostra mês de encerramento sem alterar a definição do ciclo da planilha.
var GMonthNames=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
