(function(){
var CID='449783441126-bsv0p9sm469ii1l5q6uabdfef4hlfesa.apps.googleusercontent.com',SC='https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/spreadsheets';
// links-configuracao.js já leu e retirou o fragmento antes de iniciar qualquer biblioteca externa.
if(!/(^#|&)[kugsva]:/.test(location.hash)){var gis=document.createElement("script");gis.src="https://accounts.google.com/gsi/client";gis.async=true;document.head.appendChild(gis)}
var tk=null,tx=0,tc=null,waiters=[],bar=null,authTimer=null,authInFlight=false;
window.__resetGoogleLocal=function(){tk=null;tx=0;finishGoogleAuth(new Error("Sessão local encerrada."));};
window.addEventListener("storage",function(e){if(e.key==="gt"&&!e.newValue||e.key===null){tk=null;tx=0;}if(e.key==="agenda-logout-epoch"&&e.newValue){tk=null;tx=0;location.replace(location.pathname)}});
try{tk=localStorage.getItem('gt');tx=+localStorage.getItem('gx')||0;}catch(e){}
function ov(show,msg){
if(!bar){bar=document.createElement('div');bar.id='google-auth';bar.style.cssText='position:fixed;left:0;right:0;bottom:calc(80px + env(safe-area-inset-bottom));z-index:99999;padding:12px 16px;background:#1a73e8;color:#fff;font:600 15px system-ui,sans-serif;text-align:center;display:none;box-shadow:0 -2px 12px rgba(0,0,0,.3)';
var b=document.createElement('button');b.textContent='Entrar com Google';b.style.cssText='margin-left:10px;padding:8px 14px;border:0;border-radius:18px;background:#fff;color:#1a73e8;font:700 14px system-ui,sans-serif';
b.onclick=function(){startGoogleAuth()};
var s=document.createElement('span');s.textContent='Conecte sua conta Google';bar.appendChild(s);bar.appendChild(b);document.body.appendChild(bar)}
bar.firstChild.textContent=msg||'Conecte a mesma conta Google da agenda e das planilhas';bar.style.display=show?'block':'none'}
function initC(){if(tc)return true;if(!window.google||!google.accounts||!google.accounts.oauth2)return false;
tc=google.accounts.oauth2.initTokenClient({client_id:CID,scope:SC,callback:function(r){
if(r&&r.access_token){tk=r.access_token;tx=Date.now()+(r.expires_in-120)*1000;try{localStorage.setItem('gt',tk);localStorage.setItem('gx',String(tx))}catch(e){}ov(false);var hadWaiters=waiters.length;finishGoogleAuth();if(!hadWaiters){var sync=document.getElementById("sync");if(sync&&sync.onclick)sync.onclick()}}else{finishGoogleAuth(new Error('Login Google não concluído'));ov(true)}},
error_callback:function(){finishGoogleAuth(new Error('Login Google não concluído'));ov(true)}});return true}
function finishGoogleAuth(err){if(authTimer!==null)clearTimeout(authTimer);authTimer=null;authInFlight=false;var w=waiters;waiters=[];w.forEach(function(x){err?x.no(err):x.ok()})}
function startGoogleAuth(){
 if(authInFlight)return;
 if(authTimer!==null)clearTimeout(authTimer);authTimer=null;
 if(!initC()){finishGoogleAuth(new Error('Google indisponível'));ov(true,'Sem conexão com o Google. Tente de novo.');return}
 authInFlight=true;authTimer=setTimeout(function(){finishGoogleAuth(new Error('Login Google não concluído'));ov(true)},40000);
 try{tc.requestAccessToken({prompt:''})}catch(e){finishGoogleAuth(new Error('Login Google não concluído'));ov(true)}
}
function need(){return new Promise(function(ok,no){
 if(tk&&Date.now()<tx)return ok();
 if(navigator.onLine===false)return no(new Error('sem conexão'));
 waiters.push({ok:ok,no:no});ov(true);
 // No popup automático fora de um gesto. A cópia local continua disponível.
 if(authTimer===null)authTimer=setTimeout(function(){finishGoogleAuth(new Error('Entre com Google para sincronizar'));ov(true)},35000);
})}
// Modo automático: sessão do bot quando disponível; Google direto quando não estiver.
var pxMemo=null,pxFlight=null;
function googleMode(){return localStorage.getItem("google-mode")==="direct"?"direct":"auto"}
window.__googleMode=function(value){if(value==="auto"||value==="direct"){localStorage.setItem("google-mode",value);pxMemo=null;pxFlight=null;if(window.__vistosModo)window.__vistosModo()}return googleMode()};
// Foto única de chave, servidor e identidade; nunca ler os campos separadamente.
function proxyScope(){return window.__bot_cred.atual()||{key:"",base:"",dev:"",nome:""}}
window.__vistosScope=function(){var s=proxyScope();return validProxy(s)&&s.dev?[s.key,s.base,s.dev]:null};
window.__vistosConectado=function(){return googleMode()==="auto"&&pxMemo&&pxMemo.ok&&sameProxy(pxMemo.scope,proxyScope())&&Date.now()<pxMemo.until};
function validProxy(scope){return scope.key&&/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$|^http:\/\/(127\.0\.0\.1|localhost):8765$/i.test(scope.base)}
function sameProxy(a,b){return a&&b&&a.key===b.key&&a.base===b.base&&a.dev===b.dev}
function pxHeaders(scope){return window.__bot_cred.cabecalhos(scope)}
function rememberProxy(scope,ok){if(!sameProxy(scope,proxyScope()))return;pxMemo={scope:scope,ok:ok,until:Date.now()+(ok?60000:300000)};if(window.__proxyStatus)window.__proxyStatus(ok)}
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
 var mt=o.method||"GET",read=mt==="GET";
 // Repete só o que ainda não foi enviado, ou leituras: uma gravação enviada nunca é refeita.
 for(var volta=0;volta<3;volta++){
  if(o.signal&&o.signal.aborted)throw new Error("Operação cancelada");
  var auto=googleMode()==="auto",antes=auto?proxyScope():null,scope=await proxyReady(),p=scope&&proxyUrl(u,scope.base);
  if(auto&&googleMode()==="auto"&&!sameProxy(antes,proxyScope()))continue;
  if(!p)return gfd(u,o);
  if(o.signal&&o.signal.aborted)throw new Error("Operação cancelada");
  var ac=null,tm=null,x=null;
  if(!o.signal){ac=new AbortController();tm=setTimeout(ac.abort.bind(ac),read?8000:20000)}
  try{
   x=await fetch(p,{method:mt,body:o.body,headers:pxHeaders(scope),signal:o.signal||ac.signal,cache:"no-store",redirect:"error"});
   if(x.ok){
    var result=x.status===204?null:await x.json();
    if(read&&!sameProxy(scope,proxyScope()))continue;   // resposta do servidor anterior
    window.__via="bot";ov(false);return result
   }
   var msg="";try{msg=(await x.json()).error.message}catch(e){}
   if(read&&!sameProxy(scope,proxyScope()))continue;
   if(mt==="DELETE"&&(x.status===404||x.status===410))return null;
   // 401 da chave e caminho recusado são anteriores à gravação.
   if(x.status===401||x.status===403&&msg==="caminho não permitido"){if(x.status===401)rememberProxy(scope,false);return gfd(u,o)}
   if(read&&(x.status>=500||x.status===403)){rememberProxy(scope,false);return gfd(u,o)}
   throw new Error(msg||"HTTP "+x.status);
  }catch(e){
   if(read&&!sameProxy(scope,proxyScope()))continue;
   if(read&&(!x||x.ok)){rememberProxy(scope,false);return gfd(u,o)}
   if(!read&&!x){rememberProxy(scope,false);throw new Error("Não foi possível confirmar a gravação. Confira antes de tentar novamente.")}
   throw e;
  }finally{if(tm)clearTimeout(tm)}
 }
 throw new Error(MUDOU)
}
// O Google direto nunca usa o túnel. Não reenviar uma escrita de resultado incerto.

async function gfd(u,o,r){o=Object.assign({},o||{});window.__via='google';await need();o.redirect='error';o.headers=Object.assign({},o.headers||{}, {'Authorization':'Bearer '+tk,'Content-Type':'application/json'});
var ac,tm;if(!o.signal){ac=new AbortController();o.signal=ac.signal;tm=setTimeout(function(){ac.abort()},20000)}
try{var x=await fetch(u,o);if(x.status===401&&!r){tk=null;tx=0;if(ac)delete o.signal;return gfd(u,o,1)}
if(!x.ok){if(o.method==='DELETE'&&(x.status===404||x.status===410))return null;var t='';try{t=(await x.json()).error.message}catch(e){}throw new Error(t||('HTTP '+x.status))}
return x.status===204?null:await x.json()}finally{if(tm)clearTimeout(tm)}}
var CB='https://www.googleapis.com/calendar/v3/calendars/';
function cu(id,extra){return CB+encodeURIComponent(id||'primary')+'/events'+(extra||'')}
function qs(o){var p=new URLSearchParams();Object.keys(o).forEach(function(k){if(o[k]!==undefined&&o[k]!==null)p.set(k,o[k])});return p.toString()}
// Short-lived coalescing only: no cached responses, tokens or data written to disk.
var readFlights=new Map(), calendarRevision=0, sheetsRevision=0;
function sourceScope(){
 var p=proxyScope();
 return [googleMode(),p.key,p.base,p.dev,tk,localStorage.getItem("gt"),tx];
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
if(tool==='batch_update'){var sb=a.spreadsheetId;if(!sb)throw new Error('planilha não configurada');return sheetsBatch(sb,a.data||[])}
if(tool==='update_values'){var sid2=a.spreadsheetId||(localStorage.getItem('fid')||localStorage.getItem('gid')||localStorage.getItem('sid'));if(!sid2)throw new Error('planilha não configurada');await gf('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(sid2)+'/values/'+encodeURIComponent(a.range)+'?valueInputOption=USER_ENTERED',{method:'PUT',body:JSON.stringify({values:a.values})});return{ok:true}}throw new Error('ferramenta desconhecida: '+tool)}
async function sheetsBatch(id,data){
 if(!data.length)return {ok:true};
 var u='https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(id)+'/values:batchUpdate';
 var ac=new AbortController(), cancel, aborted=new Promise(function(_,fail){cancel=fail});
 var timer=setTimeout(function(){ac.abort();cancel(new Error('timeout'))},55000);
 var o={once:true,method:'POST',body:JSON.stringify({valueInputOption:'USER_ENTERED',data:data}),signal:ac.signal};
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