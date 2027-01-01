var GS={tabs:null,tab:null,title:"",d:{},busy:0,err:"",et:"",stale:0,pend:{},pt:0,mt:[]},GPE=["uso pessoal","guardar","cdb","dolar","carro","reserva","btc","fies"];
function GL(i){var s="";for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s}
function GA(r,c){return GL(c)+(r+1)}
function GID(){try{return localStorage.getItem("gid")||""}catch(x){return""}}
function GLs(){try{var a=JSON.parse(localStorage.getItem("gl")||"[]");return Array.isArray(a)?a:[]}catch(z){return[]}}
function GLw(a){try{localStorage.setItem("gl",JSON.stringify(a));GPendingSchedule()}catch(z){}}
function GLn(id,nm){if(!id)return;var a=GLs(),f=a.filter(function(x){return x.id===id})[0];if(f){if(nm&&f.n!==nm&&!f.u){f.n=nm;GLw(a)}}else{a.push({id:id,n:nm||""});GLw(a)}}
function GGo(id){if(id!==GID()){b.salY=null;b.gsk=null}GCh(id);b.gchg=0;Re()}
function GLr(id,cb){var a=GLs(),f=a.filter(function(x){return x.id===id})[0];if(!f)return;var nv=prompt("Nome da planilha:",f.n||"");if(nv===null)return;nv=nv.trim();if(!nv)return;f.n=nv;f.u=1;GLw(a);cb&&cb()}
function GLd(id){GLw(GLs().filter(function(x){return x.id!==id}));try{var q=JSON.parse(localStorage.getItem("fsw")||"null");q&&q.id===id&&localStorage.removeItem("fsw")}catch(z){}}
function GLst(s){var cur=GID();cur&&GLn(cur,GS.title);GLs().forEach(function(it){var nm=it.n||"Planilha …"+it.id.slice(-6),rw=h("div","gsl"),n=h("button","n"+(it.id===cur?" on":""),nm+(it.id===cur?" ✓":"")),x=h("button","x","Excluir");n.onclick=function(){if(it.id===cur){b.gchg=0;Re()}else GGo(it.id)};x.onclick=function(){if(!confirm('Remover "'+nm+'" desta lista? A planilha no Google não é apagada.'))return;var a=GLs().filter(function(z){return z.id!==it.id});GLw(a);if(it.id!==cur)return void Re();if(a.length)return void GGo(a[0].id);GCh("");Re()};var rn=h("button","r","Renomear");rn.onclick=function(){GLr(it.id,function(){Re()})};rw.appendChild(n);rw.appendChild(rn);rw.appendChild(x);s.appendChild(rw)})}
function FXMarker(raw){
 return raw&&Array.isArray(raw.f)&&Array.isArray(raw.r)&&FXHe(raw.f,79,10)==="ESCALA_FIXA_PESSOAL_V1"&&FXHe(raw.r,79,10)==="ESCALA_FIXA_PESSOAL_V1"
}
function FXPersonalId(input){
 var value=String(input||"").trim();
 var link=/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]+)(?:[/?#]|$)/i.exec(value);
 return link?link[1]:/^[A-Za-z0-9_-]{25,90}$/.test(value)?value:""
}
async function FXVincular(id){
 if(!id||id===GID()||GLs().some(function(x){return x.id===id}))throw Error("Escolha uma planilha independente, não uma planilha de Gastos.");
 if(FXSt.read||FXSt.save||FXEdited()||GRecords(FXSel()).length)throw Error("Aguarde a sincronização ou resolva as edições atuais antes de trocar de planilha.");
 var meta=await GC("list_sheets",{spreadsheetId:id});
 if(!meta||!Array.isArray(meta.titles)||!meta.titles.includes("Escala Fixa")||meta.titles.some(function(x){return /^Sal[aá]rio$|^Gastos|^Resumo Gastos/i.test(x)}))
  throw Error("Use a planilha independente da Escala Fixa, sem abas de Gastos ou Salário.");
 var raw=await GC("get_grid",{spreadsheetId:id,range:"'Escala Fixa'!A1:K80"}),parsed=FXParse(raw);
 if(!parsed||!FXMarker(raw))throw Error("Não encontrei o modelo independente nesta planilha.");
 if(FXSt.read||FXSt.save||FXEdited()||GRecords(FXSel()).length||id===GID()||GLs().some(function(x){return x.id===id}))
  throw Error("A Escala Fixa ou a planilha de Gastos mudou durante a verificação. Nenhum vínculo foi alterado.");
 localStorage.setItem("fx-workbook-v2",id);
 clearTimeout(wt);Fc=null;FXSt.id=id;FXSt.title=String(meta.title||"Escala Fixa");FXSt.at="";FXSt.live=false;FXApplyParsed(parsed);
 try{localStorage.setItem(FXCache(id),JSON.stringify({id:id,grid:raw,title:FXSt.title}))}catch(e){}
 Be();P()
}
function FXPick(){
 var cur=FXSel(),ov=h("div","fxo"),bx=h("div","fxp");
 ov.onclick=function(e){if(e.target===ov)ov.remove()};
 bx.appendChild(h("b","","Planilha independente da Escala Fixa"));
 bx.appendChild(h("p","sm",cur?(FXIsConfirmed(cur)?"Vinculada: ":"Arquivo anterior (somente consulta): ")+FXTitle(cur):"Cole o link do Google Sheets da sua Escala Fixa."));
 bx.appendChild(h("p","sm","O vínculo não muda com o ano e não altera a seleção de Gastos/Salário."));
 var input=h("input","");input.type="url";input.placeholder="Link da planilha no Google Sheets";input.setAttribute("aria-label","Link da planilha independente");
 var go=h("button","btn","Verificar e vincular"),msg=h("div","sm"),close=h("button","btn2","Fechar");
 msg.setAttribute("aria-live","polite");close.onclick=function(){ov.remove()};
 go.onclick=async function(){
   var id=FXPersonalId(input.value);
   if(!id){msg.textContent="Cole um link válido do Google Sheets.";return}
   go.disabled=true;msg.textContent="Verificando a planilha…";
   try{await FXVincular(id);ov.remove();wm("Escala Fixa vinculada. Gastos não mudou.")}
   catch(e){msg.textContent=String(e&&e.message||"Não consegui verificar.");go.disabled=false}
 };
 bx.append(input,go,msg,close);ov.appendChild(bx);document.body.appendChild(ov)
}
function GSelect(id){
 if(GS.sid===id)return;
 GS.sid=id;GS.tabs=null;GS.tabsC=0;GS.d={};GS.tab=null;GS.mt=null;GS.title="";
 GS.err="";GS.et="";GS.offw=0;GS.stale=0;GS.busy=0;GS.pf=null;delete GS.manualReadRev;GS.rev=(GS.rev||0)+1;
}
function GCh(id){
 try{
 if(id)localStorage.setItem("gid",id);else localStorage.removeItem("gid");
 GSelect(id)}catch(z){wm("Não consegui trocar de planilha neste aparelho.",1)}
}
function GC(tool,a){
 var p=b.mcp.callTool("Google Sheets",tool,Object.assign({spreadsheetId:GID()},a||{}),{cache:!1}).then(F);
 if(tool==="batch_update")return p;
 var tm;
 return Promise.race([p,new Promise(function(_,j){tm=setTimeout(function(){j(new Error("timeout"))},45000)})])
  .finally(function(){clearTimeout(tm)});
}
function Gf(D,r,c){var x=D.f[r];return x&&null!=x[c]?String(x[c]).trim():""}
function Gn(x){return"number"==typeof x?String(x).replace(".",","):String(x)}
function Gr(D,r,c){var x=D.r&&D.r[r];return x&&null!=x[c]?Gn(x[c]):""}
function Gcalc(D,r,c){if(!D.r)return!0;var x=Gr(D,r,c).replace(/"[^"]*"/g,"");/^\+\s*[A-Za-z]/.test(x)&&(x="="+x);return"="===x.charAt(0)&&(/[A-Za-z]{1,3}\$?\d/.test(x)||/[A-Za-z]{2,}\s*\(/.test(x))}
function Gm(s){var n=Ue(s);return isNaN(n)?s||"–":ue(n)}
function GTextSafe(s){return typeof s==="string"&&s.trim().length>0&&s.trim().length<=140&&!/^[=+@\x27-]/.test(s.trim())}
function Gnum(s){s=String(s==null?"":s).trim().replace(/^R\$\s*/,"");if(/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(s))return s.replace(/\./g,"");if(/^\d+\.\d{1,2}$/.test(s))return s.replace(".",",");return /^\d+(?:,\d{1,2})?$/.test(s)?s:""}
function Gsum(t){
 var s=String(t==null?"":t).trim().replace(/^=/,"").replace(/,/g,".");
 if(!s)return 0;if(s.length>4096||!/[0-9]/.test(s))return null;
 var i=0,depth=0,peek=function(){while(s[i]===" ")i++;return s[i]},take=function(){var v=peek();i++;return v};
 function atom(){if(++depth>80)throw Error();var p=peek(),n;
  if(p==="+"||p==="-"){take();n=atom();if(p==="-")n=-n}
  else if(p==="("){take();n=expr();if(take()!==")")throw Error()}
  else {var m=/^(?:\d+(?:\.\d*)?|\.\d+)/.exec(s.slice(i));if(!m)throw Error();i+=m[0].length;n=Number(m[0])}
  depth--;return n
 }
 function term(){var n=atom(),p;while((p=peek())==="*"||p==="/"){take();var v=atom();n=p==="*"?n*v:n/v}return n}
 function expr(){var n=term(),p;while((p=peek())==="+"||p==="-"){take();var v=term();n=p==="+"?n+v:n-v}return n}
 try{var n=expr();return peek()===undefined&&Number.isFinite(n)?n:null}catch(e){return null}
}
function GErr(x){var m=String(x&&x.message||x||"");return/permiss|403|forbidden/i.test(m)?"sem permissão para essa planilha":/404|not found|parse range/i.test(m)?"aba ou planilha não encontrada":"falha ao ler a planilha"+(m?" ("+m.slice(0,90)+")":"")}
function GKey2(id,key){return "agenda-sheet-v2-"+encodeURIComponent(id)+":"+key}
function GTabCache(tab){return tab==="Salário"?"salary:v613":"tab:"+tab}
var GPreNext=Object.create(null),GConfirmedAt=Object.create(null),GUnsaved=Object.create(null);
function GStored(key,at){GPreNext[key]=at+300000;GConfirmedAt[key]=at;delete GUnsaved[key]}
// Ordem entre abas do navegador: vale a hora em que o pedido saiu, não a da resposta.
function GCopyOrder(key,rec){
 var n=Math.max(Number(localStorage.getItem(key+"#t"))||0,rec&&(rec.s||rec.at)||0);
 return n>Date.now()?0:n // relógio atrasado: não deixa a cópia presa no futuro
}
function GStoreConfirmed(key,f,r,at,start){
 var old;try{old=JSON.parse(localStorage.getItem(key)||"null")}catch(e){}
 if(start&&old&&Array.isArray(old.f)&&GCopyOrder(key,old)>start){GStored(key,at);return "older"}
 if(old&&JSON.stringify(old.f)===JSON.stringify(f)&&JSON.stringify(old.r)===JSON.stringify(r)){
  if(start)try{localStorage.setItem(key+"#t",String(start))}catch(e){} // sem espaço só perde a ordem desta leitura
  GStored(key,at);return
 }
 // Só conta como guardada depois de o aparelho aceitar. Se falhar, a anterior fica inteira e a próxima leitura tenta de novo.
 var raw=JSON.stringify({f:f,r:r,at:at,s:start||at});
 try{localStorage.setItem(key,raw);if(localStorage.getItem(key)!==raw)throw new Error("Cópia não confirmada pelo aparelho.")}
 catch(e){GUnsaved[key]=(GUnsaved[key]||0)+1;delete GPreNext[key];throw e}
 GStored(key,at)
}
function GCs(tab){
 var D=GS.d[tab];if(!D||!D.sid||!D.r)return;
 var known=GUnsaved[GKey2(D.sid,GTabCache(tab))];
 try{
  // Outra aba já guardou uma leitura pedida depois desta: mostrar aquela, não a atrasada.
  if(GStoreConfirmed(GKey2(D.sid,GTabCache(tab)),D.f,D.r,D.at||Date.now(),D.start)==="older"){var c=GCl(tab,D.sid,true);if(c&&c.r)GS.d[tab]=c}
 }
 catch(z){if(!known)wm("Não consegui salvar cópia offline de "+tab+".",1)}
}
// Google direto: conta ainda não confirmada ou recusada nesta planilha. Cópia e fila continuam guardadas, mas não aparecem.
function GDenied(id){return typeof window!=="undefined"&&typeof window.__googleFileDenied==="function"&&window.__googleFileDenied(id)}
// Conta nova ou recusa: fecha o que estiver aberto, tira da memória e pede a leitura de novo.
window.__googleAccountChanged=function(){
 document.querySelectorAll(".gmod").forEach(function(x){x.remove()});
 if(GPendingDetails&&GPendingDetails.open)GPendingDetails.close();
 var id=GID();if(id&&GDenied(id)){GS.sid=null;GSelect(id);GS.stale=1}
 if(b.page==="sal")Re();else if(b.page==="fx")Le()
};
// A Escala Fixa não relê a planilha quando há fila: confirmar a conta à parte, sem enviar nada.
var GChecking=Object.create(null);
function GCheckAccount(id,done){
 if(!id||GChecking[id]||!b.mcp||!navigator.onLine||!window.__googleDirectReady())return;
 GChecking[id]=1;
 GC("list_sheets",{spreadsheetId:id}).then(function(){if(!GDenied(id))done()},function(){}).finally(function(){setTimeout(function(){delete GChecking[id]},30000)})
}
function GCl(tab,id,strict){if(!id||GDenied(id))return null;
 try{var c=JSON.parse(localStorage.getItem(GKey2(id,GTabCache(tab)))||"null");
 if(c&&Array.isArray(c.f))return {sid:id,f:c.f,r:Array.isArray(c.r)?c.r:null,at:c.at};
 if(tab==="Salário"&&!strict){var old=JSON.parse(localStorage.getItem(GKey2(id,"tab:"+tab))||"null");if(old&&Array.isArray(old.f))return {sid:id,f:old.f,r:null,at:0};}
 }catch(z){}return null
}
var GSQSeq=0,GSSync=Object.create(null),GSQStatus=Object.create(null),GSQTimers=Object.create(null);
function GRecords(id){
 if(!id)return [];
 var prefix=GKey2(id,"q:"), keys=Object.keys(localStorage);
 return keys.filter(function(k){return k.indexOf(prefix)===0}).sort().map(function(k){
  var raw=localStorage.getItem(k);
  if(raw===null)return null;
  try{var x=JSON.parse(raw);if(x.sid===id&&Array.isArray(x.cells)&&x.cells.length)return {key:k,item:x}}catch(e){}
  return {key:k,item:null};
 }).filter(Boolean)
}
function GQg(id){
 return GRecords(id===undefined?GID():id).reduce(function(out,r){return r.item?out.concat(r.item.cells):out},[])
}
function GLegacy(){
 try{var raw=localStorage.getItem("agenda-gs-q");if(!raw)return null;
 var q=JSON.parse(raw);return Array.isArray(q)&&q.length===0?null:raw}catch(x){return raw||null}
}

