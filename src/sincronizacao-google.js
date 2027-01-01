(function(){
var CID='449783441126-bsv0p9sm469ii1l5q6uabdfef4hlfesa.apps.googleusercontent.com',SC='https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/spreadsheets';
// links-configuracao.js já leu e retirou o fragmento antes de iniciar qualquer biblioteca externa.
if(!/(^#|&)[kugs]:/.test(location.hash)){var gis=document.createElement("script");gis.src="https://accounts.google.com/gsi/client";gis.async=true;document.head.appendChild(gis)}
var tk=null,tx=0,tc=null,waiters=[],bar=null,authTimer=null,authInFlight=false,authGeneration=0;
var authState="reauth",authMessage="Entre com a mesma conta Google e depois sincronize.",TAB_TOKEN="agenda-google-tab-v2",directDenied=Object.create(null);
function epoch(){try{return localStorage.getItem("agenda-logout-epoch")||""}catch(e){return ""}}
function directReady(){return !!tk&&Number.isFinite(tx)&&Date.now()<tx}
window.__googleDirectReady=directReady;
function clearTab(){try{sessionStorage.removeItem(TAB_TOKEN);sessionStorage.removeItem(TAB_OK)}catch(e){}}
// Cópia e fila no Google direto. Com sessão: só aparecem depois que o Google confirmar esta conta na planilha.
// Sem sessão: uma recusa continua valendo até uma conta com acesso ser confirmada. Não guarda conta nem token.
var DENIED="agenda-google-recusadas-v1",TAB_OK="agenda-google-confirmadas-v1";
function fileList(store,key){try{var x=JSON.parse(store.getItem(key)||"[]");return Array.isArray(x)?x:[]}catch(e){return []}}
function fileMark(store,key,id,on){
 var list=fileList(store,key),has=list.indexOf(id)>=0;if(has===on)return false;
 try{store.setItem(key,JSON.stringify(on?list.concat(id):list.filter(function(x){return x!==id})))}catch(e){}
 return true
}
function markFile(u,denied){
 var m=/^https:\/\/sheets\.googleapis\.com\/v4\/spreadsheets\/([^\/?:]+)/.exec(u);if(!m)return;
 var id=decodeURIComponent(m[1]);
 fileMark(sessionStorage,TAB_OK,id,!denied);fileMark(localStorage,DENIED,id,denied);
 if(fileMark(sessionStorage,DENIED,id,denied)&&denied)privacyChanged()
}
function privacyChanged(){if(typeof window.__googleAccountChanged==="function")window.__googleAccountChanged()}
window.__googleFileDenied=function(id){
 if(googleMode()!=="direct")return false;
 if(directReady())return fileList(sessionStorage,TAB_OK).indexOf(id)<0;
 return fileList(sessionStorage,DENIED).indexOf(id)>=0||fileList(localStorage,DENIED).indexOf(id)>=0
};
function resetDirect(err){authGeneration++;tk=null;tx=0;tc=null;clearTab();directDenied=Object.create(null);authState="reauth";authMessage="Entre com a mesma conta Google e depois sincronize.";finishGoogleAuth(err)}
window.__resetGoogleLocal=function(){resetDirect(new Error("Sessão local encerrada."));};
window.addEventListener("storage",function(e){
 if(e.key===null||e.key==="agenda-logout-epoch"&&e.newValue){resetDirect(new Error("Sessão local encerrada."));if(e.key==="agenda-logout-epoch")location.replace(location.pathname);return}
 if(e.key==="gt"||e.key==="gx")resetDirect(new Error("Sessão Google alterada em outra aba."));
});
// Recarregar a mesma aba preserva sessão até o vencimento; nova aba sem registro não adota gt/gx legado.
try{var saved=JSON.parse(sessionStorage.getItem(TAB_TOKEN)||"null");if(!window.opener&&saved&&typeof saved.token==="string"&&saved.token&&saved.scope===SC&&saved.logout===epoch()&&Number.isFinite(saved.until)&&saved.until>Date.now()&&saved.until<=Date.now()+3480000){tk=saved.token;tx=saved.until;authState="direct";authMessage=""}else clearTab()}catch(e){clearTab()}
function ov(show,msg){
if(!bar){bar=document.createElement('div');bar.id='google-auth';bar.style.cssText='position:fixed;left:0;right:0;bottom:calc(80px + env(safe-area-inset-bottom));z-index:99999;padding:12px 16px;background:#1a73e8;color:#fff;font:600 15px system-ui,sans-serif;text-align:center;display:none;box-shadow:0 -2px 12px rgba(0,0,0,.3)';
var b=document.createElement('button');b.textContent='Entrar com Google';b.style.cssText='margin-left:10px;padding:8px 14px;border:0;border-radius:18px;background:#fff;color:#1a73e8;font:700 14px system-ui,sans-serif';
b.onclick=function(){startGoogleAuth()};
var s=document.createElement('span');s.textContent='Conecte sua conta Google';bar.appendChild(s);bar.appendChild(b);document.body.appendChild(bar)}
bar.firstChild.textContent=msg||'Conecte a mesma conta Google da agenda e das planilhas';bar.style.display=show?'block':'none'}
function validGrant(r){return r&&typeof r.access_token==="string"&&r.access_token.length>0&&typeof r.scope==="string"&&SC.split(" ").every(function(v){return r.scope.split(/\s+/).indexOf(v)>=0})&&Number.isFinite(Number(r.expires_in))&&Number(r.expires_in)>120&&Number(r.expires_in)<=3600}
function blockedAuth(state,msg){resetDirect(new Error(msg));authState=state;authMessage=msg;ov(true,msg)}
function initC(generation,logout){
 if(!window.google||!google.accounts||!google.accounts.oauth2)return false;
 tc=google.accounts.oauth2.initTokenClient({client_id:CID,scope:SC,callback:function(r){
  if(!authInFlight||generation!==authGeneration||logout!==epoch()||googleMode()!=="direct")return;
  if(!validGrant(r)){blockedAuth("permissions","Google não confirmou todas as permissões necessárias (Agenda e Sheets). Sincronização pausada.");return}
  clearTab();directDenied=Object.create(null);
  tk=r.access_token;tx=Date.now()+(Number(r.expires_in)-120)*1000;authState="direct";authMessage="";
  try{if(!window.opener)sessionStorage.setItem(TAB_TOKEN,JSON.stringify({token:tk,until:tx,scope:SC,logout:logout}))}catch(e){}
  finishGoogleAuth();ov(false);privacyChanged();
  // Token só nesta sessão da aba; novo gesto inicia sincronização.
  var sync=document.getElementById("sync");if(sync)sync.title="Google conectado. Toque para sincronizar.";
 },error_callback:function(){if(generation===authGeneration&&authInFlight)blockedAuth("reauth","Login Google não concluído. Tente somente se desejar.")}});return true
}
function finishGoogleAuth(err){if(authTimer!==null)clearTimeout(authTimer);authTimer=null;authInFlight=false;var w=waiters;waiters=[];w.forEach(function(x){err?x.no(err):x.ok()})}
function startGoogleAuth(){
 if(authInFlight||googleMode()!=="direct")return;
 if(authTimer!==null)clearTimeout(authTimer);authTimer=null;
 var generation=++authGeneration,logout=epoch();
 if(!initC(generation,logout)){blockedAuth("reauth","Google indisponível. Tente de novo.");return}
 authInFlight=true;authState="authenticating";authTimer=setTimeout(function(){if(generation===authGeneration)blockedAuth("reauth","Login Google não concluído. Sincronização pausada.")},40000);
 try{tc.requestAccessToken({prompt:"select_account"})}catch(e){blockedAuth("reauth","Login Google não concluído. Sincronização pausada.")}
}
function need(){if(directReady())return Promise.resolve();if(navigator.onLine===false)return Promise.reject(new Error("sem conexão"));if(tk)resetDirect(new Error("Sessão Google vencida."));ov(true,authMessage);return Promise.reject(new Error(authMessage))}
// Modo automático: sessão do bot quando disponível; Google direto quando não estiver.
var pxMemo=null,pxFlight=null,pxServices=Object.create(null);
function googleMode(){return localStorage.getItem("google-mode")==="direct"?"direct":"auto"}
window.__googleMode=function(value){if(value==="auto"||value==="direct"){if(googleMode()!==value)resetDirect(new Error("Modo Google alterado."));localStorage.setItem("google-mode",value);pxMemo=null;pxFlight=null;pxServices=Object.create(null);ov(false);if(window.__vistosModo)window.__vistosModo()}return googleMode()};
// Foto única de chave, servidor e identidade; nunca ler os campos separadamente.
function proxyScope(){return window.__bot_cred.atual()||{key:"",base:"",dev:"",nome:""}}
window.__vistosScope=function(){var s=proxyScope();return validProxy(s)&&s.dev?[s.key,s.base,s.dev]:null};
window.__vistosConectado=function(){return googleMode()==="auto"&&pxMemo&&pxMemo.ok&&sameProxy(pxMemo.scope,proxyScope())&&Date.now()<pxMemo.until};
function validProxy(scope){return scope.key&&/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$|^http:\/\/(127\.0\.0\.1|localhost):8765$/i.test(scope.base)}
function sameProxy(a,b){return a&&b&&a.key===b.key&&a.base===b.base&&a.dev===b.dev}
function pxHeaders(scope){return window.__bot_cred.cabecalhos(scope)}
function rememberProxy(scope,ok){if(!sameProxy(scope,proxyScope()))return;pxMemo={scope:scope,ok:ok,until:Date.now()+(ok?60000:30000)};if(window.__proxyStatus)window.__proxyStatus(ok)}
function serviceName(u){return u.indexOf("https://www.googleapis.com/calendar/")===0?"calendar":u.indexOf("https://sheets.googleapis.com/")===0?"sheets":null}
function serviceMemo(scope,name){var m=pxServices[name];return m&&sameProxy(scope,m.scope)&&Date.now()<m.until?m:null}
function rememberService(scope,name,ok){if(name&&sameProxy(scope,proxyScope())&&googleMode()==="auto")pxServices[name]={scope:scope,ok:ok,until:Date.now()+(ok?60000:30000)}}
window.__googleServiceState=function(name){if(name!=="calendar"&&name!=="sheets")return "unknown";if(navigator.onLine===false)return "offline";if(googleMode()==="direct")return !directReady()?authState==="permissions"||authState==="unauthorized"||authState==="authenticating"?authState:"reauth":directDenied[name]&&Date.now()<directDenied[name]?"permission_denied":"direct";var scope=proxyScope();if(pxMemo&&sameProxy(scope,pxMemo.scope)&&Date.now()<pxMemo.until&&!pxMemo.ok)return "bot_unavailable";var m=serviceMemo(scope,name);return m?m.ok?"bot_ok":"bot_unavailable":"unknown"};
function unavailable(name){return new Error(name==="sheets"?"Bot conectado, mas o Sheets não confirmou acesso. Alterações ficam guardadas; tente novamente em 30 segundos ou escolha Google direto.":"Bot conectado, mas a Agenda não confirmou acesso. Tente novamente em 30 segundos ou escolha Google direto.")}
window.__googleSheetPermit=function(id,explicit){
 if(typeof id!=="string"||!id)throw new Error("Planilha não confirmada.");
 var mode=googleMode(),generation=authGeneration,token=tk,scope=proxyScope(),logout=epoch();
 if(mode==="direct"){
  if(!directReady()){if(tk)resetDirect(new Error("Sessão Google vencida."));ov(true,authMessage);throw new Error(authMessage)}
  if(!explicit||typeof window.confirm!=="function"||!window.confirm("Confirme que está na mesma conta Google e quer enviar as pendências desta planilha."))throw new Error("Google direto: confirme a conta e use Sincronizar agora. As pendências ficam guardadas.");
 }else if(!validProxy(scope))throw new Error("Bot indisponível; escolha o modo Google manualmente.");
 return function(requestId){if(requestId!==undefined&&requestId!==id)throw new Error("Planilha diferente da confirmada.");if(mode!==googleMode()||logout!==epoch()||mode==="direct"&&(!directReady()||generation!==authGeneration||token!==tk)||mode==="auto"&&!sameProxy(scope,proxyScope()))throw new Error("A sessão ou a rota mudou. Nenhuma gravação adicional será enviada.")};
};
async function proxyReady(){
 if(googleMode()==="direct"||navigator.onLine===false)return null;
 var scope=proxyScope();if(!validProxy(scope))return null;
 if(pxMemo&&sameProxy(pxMemo.scope,scope)&&Date.now()<pxMemo.until)return pxMemo.ok?scope:null;
 if(pxFlight&&sameProxy(pxFlight.scope,scope))return pxFlight.promise;
 var ac=new AbortController(),timer=setTimeout(function(){ac.abort()},4000),flight={scope:scope};
 flight.promise=(async function(){
  var ok=false;try{var x=await fetch(scope.base+"/ping",{method:"GET",headers:pxHeaders(scope),signal:ac.signal,cache:"no-store",redirect:"error"});ok=x.ok&&(await x.json()).ok===true}catch(e){}
  finally{clearTimeout(timer)}
  if(pxFlight===flight){pxFlight=null;if(sameProxy(proxyScope(),scope)&&googleMode()==="auto")rememberProxy(scope,ok)}
  return ok&&sameProxy(proxyScope(),scope)&&googleMode()==="auto"?scope:null;
 })();pxFlight=flight;return flight.promise;
}
function proxyUrl(u,base){
 if(u.indexOf("https://www.googleapis.com/calendar/")===0)return base+"/calendar/"+u.slice("https://www.googleapis.com/calendar/".length);
 if(u.indexOf("https://sheets.googleapis.com/")===0)return base+"/sheets/"+u.slice("https://sheets.googleapis.com/".length);
 return null;
}
var MUDOU="A conexão do bot mudou durante a operação. Sincronize de novo.";
async function gf(u,o){
 o=Object.assign({},o||{});
 var mt=o.method||"GET",read=mt==="GET",name=serviceName(u),permit=o.routeCheck;delete o.routeCheck;
 if(!read&&name==="sheets"&&typeof permit!=="function")throw new Error("Confirme a rota e a planilha antes de gravar.");if(permit)permit();
 // Repete só o que ainda não foi enviado, ou leituras: uma gravação enviada nunca é refeita.
 for(var volta=0;volta<3;volta++){
  if(o.signal&&o.signal.aborted)throw new Error("Operação cancelada");
  var auto=googleMode()==="auto",antes=auto?proxyScope():null,scope=await proxyReady(),p=scope&&proxyUrl(u,scope.base);
  if(auto&&(!sameProxy(antes,proxyScope())||googleMode()!=="auto"))throw new Error(MUDOU);
  if(!p){if(!auto&&googleMode()==="direct"){if(permit)permit();return gfd(u,o,permit)}throw new Error("Bot indisponível para Google. Sincronização pausada; escolha Google direto manualmente se necessário.")}
  var blocked=serviceMemo(scope,name);if(blocked&&!blocked.ok)throw unavailable(name)
  if(o.signal&&o.signal.aborted)throw new Error("Operação cancelada");
  var ac=null,tm=null,x=null;
  if(!o.signal){ac=new AbortController();tm=setTimeout(ac.abort.bind(ac),read?8000:20000)}
  try{
   if(permit)permit();x=await fetch(p,{method:mt,body:o.body,headers:pxHeaders(scope),signal:o.signal||ac.signal,cache:"no-store",redirect:"error"});
   if(x.ok){
    var result=x.status===204?null:await x.json();
    if(googleMode()!=="auto"||!sameProxy(scope,proxyScope()))throw new Error(MUDOU);if(permit)permit();
    rememberService(scope,name,true);window.__via="bot";if(!waiters.length)ov(false);return result
   }
   var msg="";try{msg=(await x.json()).error.message}catch(e){}
   if(googleMode()!=="auto"||!sameProxy(scope,proxyScope()))throw new Error(MUDOU);
   if(mt==="DELETE"&&(x.status===404||x.status===410))return null;
   // 401 da chave e caminho recusado são anteriores à gravação.
   if(x.status===401||x.status===403||x.status>=500){rememberService(scope,name,false);if(!read)throw new Error("Não foi possível confirmar a gravação. Confira antes de tentar novamente.");throw unavailable(name)}
   throw new Error(msg||"HTTP "+x.status);
  }catch(e){
   if(googleMode()!=="auto"||!sameProxy(scope,proxyScope()))throw new Error(MUDOU);
   if(read&&(!x||x.ok)){rememberService(scope,name,false);throw unavailable(name)}
   if(!read&&!x){rememberService(scope,name,false);throw new Error("Não foi possível confirmar a gravação. Confira antes de tentar novamente.")}
   throw e;
  }finally{if(tm)clearTimeout(tm)}
 }
 throw new Error(MUDOU)
}
// O Google direto nunca usa o túnel. Não reenviar uma escrita de resultado incerto.

async function gfd(u,o,permit){o=Object.assign({},o||{});window.__via="google";await need();if(googleMode()!=="direct"||!directReady())throw new Error("Sessão Google não confirmada");o.redirect="error";o.headers=Object.assign({},o.headers||{},{"Authorization":"Bearer "+tk,"Content-Type":"application/json"});
 var service=serviceName(u);if(service&&directDenied[service]&&Date.now()<directDenied[service])throw new Error("Google negou acesso (403). Revise as permissões desta planilha e aguarde 30 segundos.");
 var sentToken=tk,sentGeneration=authGeneration,logout=epoch();function sameDirect(){return googleMode()==="direct"&&sentToken===tk&&sentGeneration===authGeneration&&directReady()&&logout===epoch()}
 var ac,tm;if(!o.signal){ac=new AbortController();o.signal=ac.signal;tm=setTimeout(function(){ac.abort()},20000)}
 try{
  if(permit)permit();if(o.signal&&o.signal.aborted)throw new Error("Operação cancelada");
  var x=await fetch(u,o);if(!sameDirect())throw new Error("A sessão Google mudou durante a operação. Confira antes de tentar novamente.");
  if(x.status===401){blockedAuth("unauthorized","Google recusou a sessão (401). Sincronização pausada; entre novamente apenas se desejar.");throw new Error(authMessage)}
  if(x.status===403){if(service==="sheets")markFile(u,true);if(service)directDenied[service]=Date.now()+30000;throw new Error("Google negou acesso (403). Confira as permissões da conta e da planilha.")}
  if(!x.ok){if(o.method==="DELETE"&&(x.status===404||x.status===410))return null;throw new Error("Google HTTP "+x.status)}
  var result=x.status===204?null:await x.json();if(!sameDirect())throw new Error("A sessão Google mudou durante a operação. Confira antes de tentar novamente.");if(permit)permit();if(service==="sheets")markFile(u,false);if(service)delete directDenied[service];authState="direct";return result
 }finally{if(tm)clearTimeout(tm)}
}
var CB='https://www.googleapis.com/calendar/v3/calendars/';
function cu(id,extra){return CB+encodeURIComponent(id||'primary')+'/events'+(extra||'')}
function qs(o){var p=new URLSearchParams();Object.keys(o).forEach(function(k){if(o[k]!==undefined&&o[k]!==null)p.set(k,o[k])});return p.toString()}
// Short-lived coalescing only: no cached responses, tokens or data written to disk.
var readFlights=new Map(), calendarRevision=0, sheetsRevision=0;
function sourceScope(){
 var p=proxyScope();
 return [googleMode(),p.key,p.base,p.dev,authGeneration,tx,epoch()];
}
// Only expose comparison functions, not the auth tuple, outside the connector.
var lastCalendarScope=null;
window.__calendarSourceStillCurrent=function(){return lastCalendarScope!==null&&lastCalendarScope===JSON.stringify([calendarRevision,sourceScope()])};
window.__markCalendarSource=function(){lastCalendarScope=JSON.stringify([calendarRevision,sourceScope()])};
function sharedRead(kind,revision,key,request){
 var scope=sourceScope(), scoped=JSON.stringify([kind,revision,scope,key]);
 var prior=readFlights.get(scoped);
 if(prior)return prior;
 var promise=Promise.resolve().then(request).finally(function(){
  if(readFlights.get(scoped)===promise)readFlights.delete(scoped)
 });
 readFlights.set(scoped,promise);return promise;
}
async function gfs(u,o){
 if(o&&((o.method||"GET")!=="GET"||o.signal))return gf(u,o);
 return sharedRead("sheets",sheetsRevision,u,function(){return gf(u,o)});
}
async function api(srv,tool,a){a=a||{};
if(tool==='list_events'){var o={timeMin:a.startTime+'-03:00',timeMax:a.endTime+'-03:00',singleEvents:true,orderBy:'startTime',maxResults:250,showDeleted:false};if(a.pageToken)o.pageToken=a.pageToken;
var r=await gf(cu(a.calendarId)+'?'+qs(o));return{events:r.items||[],nextPageToken:r.nextPageToken||null}}
if(tool==='create_event'||tool==='update_event'){var res={};
if(a.summary!=null)res.summary=a.summary;if(a.description!=null)res.description=a.description;if(a.location!=null)res.location=a.location;if(a.colorId!=null)res.colorId=a.colorId||null;
var upd=tool==='update_event';if(!upd&&a.clientId!=null){if(!/^[0-9a-v]{32}$/.test(a.clientId))throw Error('ID de evento inválido');res.id=a.clientId;}
if(a.startTime){if(a.allDay){res.start={date:a.startTime.slice(0,10)};res.end={date:a.endTime.slice(0,10)};if(upd){res.start.dateTime=null;res.end.dateTime=null}}
else{res.start={dateTime:a.startTime+'-03:00',timeZone:'America/Sao_Paulo'};res.end={dateTime:a.endTime+'-03:00',timeZone:'America/Sao_Paulo'};if(upd){res.start.date=null;res.end.date=null}}}
if(a.overrideReminders)res.reminders={useDefault:false,overrides:a.overrideReminders};
if(upd){var p=await gf(cu('primary','/'+encodeURIComponent(a.eventId)),{method:'PATCH',body:JSON.stringify(res)});if(!p||p.id!==a.eventId)throw Error('Gravação sem confirmação do Google; confira antes de repetir.');return{id:p.id}}
var e=await gf(cu('primary'),{method:'POST',body:JSON.stringify(res)});if(!e||typeof e.id!=='string'||!e.id||res.id&&e.id!==res.id)throw Error('Gravação sem confirmação do Google; confira antes de repetir.');return{id:e.id}}
if(tool==='bulk')return sharedRead("calendar",calendarRevision,[a.startTime,a.endTime],async function(){
 var out={};
 var cs=[['m','primary'],['f','pt-br.brazilian#holiday@group.v.calendar.google.com']];
 await Promise.all(cs.map(async function(c){
  var items=[],tok=null,n=0,seen=new Set();
  do{
   var o={timeMin:a.startTime+'-03:00',timeMax:a.endTime+'-03:00',singleEvents:true,orderBy:'startTime',maxResults:2500,showDeleted:false,fields:'nextPageToken,items(id,status,summary,description,location,colorId,htmlLink,start,end,iCalUID,updated)'};
   if(tok)o.pageToken=tok;
   var r=await gf(cu(c[1])+'?'+qs(o));
   if(!r||typeof r!=="object"||Array.isArray(r)||
      ("items" in r&&!Array.isArray(r.items))||
      ("nextPageToken" in r&&(typeof r.nextPageToken!=="string"||!r.nextPageToken)))
    throw new Error("Resposta incompleta do Google Agenda.");
   items=items.concat(r.items||[]);tok=r.nextPageToken;n++;
   if(tok&&(n>=10||seen.has(tok)))throw new Error("A lista do Google Agenda não terminou; mantive a cópia salva.");
   if(tok)seen.add(tok);
  }while(tok);
  out[c[0]]=items;
 }));
 return out;
});
if(tool==='delete_event'){await gf(cu('primary','/'+encodeURIComponent(a.eventId)),{method:'DELETE'});return{ok:true}}
if(tool==='get_values'){var m=/^'([^'!]+)'!A1:([A-Z])(\d+)$/.exec(a.range);if(!m)throw new Error('intervalo inválido');
var sid=a.spreadsheetId||(localStorage.getItem('fid')||localStorage.getItem('gid')||localStorage.getItem('sid'));if(!sid)throw new Error('planilha não configurada');
var r=await gf('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(sid)+'/values/'+encodeURIComponent(a.range)+'?valueRenderOption=FORMATTED_VALUE');
var cols=m[2].charCodeAt(0)-64;var vals=(r.values||[]).map(function(row){row=row.slice(0,cols);while(row.length<cols)row.push('');return row});return{values:vals}}
if(tool==='list_sheets'){var sl=a.spreadsheetId;if(!sl)throw new Error('planilha não configurada');var rl=await gfs('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(sl)+'?fields=properties.title,sheets.properties.title');return{title:(rl.properties||{}).title||'',titles:(rl.sheets||[]).map(function(x){return x.properties.title})}}
if(tool==='get_grid'){var sg=a.spreadsheetId;if(!sg)throw new Error('planilha não configurada');var ug='https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(sg)+'/values/'+encodeURIComponent(a.range)+'?';var rr=await gfs(ug+'valueRenderOption=FORMULA');if(a.only==='r')return{r:rr.values||[]};var rf=await gfs(ug+'valueRenderOption=FORMATTED_VALUE');return{f:rf.values||[],r:rr.values||[]}}
if(tool==='batch_update'){var sb=a.spreadsheetId;if(!sb)throw new Error('planilha não configurada');return sheetsBatch(sb,a.data||[],a.routeCheck)}
if(tool==='update_values'){var sid2=a.spreadsheetId||(localStorage.getItem('fid')||localStorage.getItem('gid')||localStorage.getItem('sid'));if(!sid2)throw new Error('planilha não configurada');await gf('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(sid2)+'/values/'+encodeURIComponent(a.range)+'?valueInputOption=USER_ENTERED',{method:'PUT',body:JSON.stringify({values:a.values}),routeCheck:typeof a.routeCheck==='function'?function(){a.routeCheck(sid2)}:null});return{ok:true}}throw new Error('ferramenta desconhecida: '+tool)}
async function sheetsBatch(id,data,routeCheck){
 if(!data.length)return {ok:true};
 var u='https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(id)+'/values:batchUpdate';
 var ac=new AbortController(), cancel, aborted=new Promise(function(_,fail){cancel=fail});
 var timer=setTimeout(function(){ac.abort();cancel(new Error('timeout'))},55000);
 var o={once:true,method:'POST',body:JSON.stringify({valueInputOption:'USER_ENTERED',data:data}),signal:ac.signal,routeCheck:typeof routeCheck==="function"?function(){routeCheck(id)}:null};
 try{
  var r=await Promise.race([gf(u,o),aborted]);
  if(!r||r.spreadsheetId!==id||!Array.isArray(r.responses)||r.responses.length!==data.length)
   throw new Error('Gravação sem confirmação do Google; confira e sincronize novamente.');
  return {ok:true};
 }finally{clearTimeout(timer)}
}
function checkedCall(srv,tool,a){
 var calendarWrite=/^(create|update|delete)_event$/.test(tool), sheetWrite=/^(batch_update|update_values)$/.test(tool);
 if(calendarWrite)calendarRevision++;
 if(sheetWrite)sheetsRevision++;
 if(!calendarWrite&&!sheetWrite)return readCall(srv,tool,a);
 return api(srv,tool,a).finally(function(){
  if(calendarWrite)calendarRevision++;
  if(sheetWrite)sheetsRevision++;
 });
}
// Uma leitura pode ter várias páginas: não devolver metade de cada servidor.
function readCall(srv,tool,a,again){
 function id(){var p=proxyScope();return googleMode()==="direct"?"":JSON.stringify([p.key,p.base,p.dev])}
 var antes=id();
 return api(srv,tool,a).then(function(r){
  if(id()===antes)return r;
  if(!again)return readCall(srv,tool,a,true);
  throw new Error("A conexão do bot mudou durante a operação. Sincronize de novo.")
 })
}
window.claude={use:function(){return Promise.resolve({callTool:function(e,o,n){return checkedCall(e,o,n||{}).then(function(r){return{payload:r}},function(e){return Promise.reject({code:'tool_error',message:String(e&&e.message||e)})})}})}};
if('serviceWorker' in navigator)window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
})()