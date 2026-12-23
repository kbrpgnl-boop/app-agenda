window.__vistosAPI=function(signal){return window.__vistosConectado()&&API===window.__vistosScope()[1]?api("/app/vistos-escala",{cache:"no-store",signal:signal}):Promise.resolve(null)};
var API=(window.__bot_cred.atual()||{}).base||window.__bot_cred.LOCAL,P=null,tab="c";
// Foto única das credenciais. Esta aba só fala com o servidor com que foi aberta.
function botCred(){
 var c=window.__bot_cred.atual();
 if(!c||c.base!==API)throw botMudou();
 return c
}
// enviado=false: a requisição nem saiu.
function botMudou(enviado){var e=new Error(window.__bot_cred.MUDOU);e.code="conexao_mudou";e.enviado=!!enviado;return e}
function botVale(c){return window.__bot_cred.vale(c)}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
var CP={"/app/pendencias":1,"/app/novidades":1,"/app/aparelhos":1,"/app/hoje":1},BI={},BST=null,FG=-1,BSP={c:"/app/pendencias",n:"/app/novidades",a:"/app/aparelhos",h:"/app/hoje"};
function bhh(ts){var d=new Date(ts),n=new Date(),t=("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2);return d.toDateString()===n.toDateString()?t:("0"+d.getDate()).slice(-2)+"/"+("0"+(d.getMonth()+1)).slice(-2)+" "+t}
function bst(){if(!BST||!BST.isConnected)return;var i=BI[BSP[tab]];BST.textContent=i?(i.c?"Salvo às ":"Atualizado às ")+bhh(i.ts)+(i.c?" · toque em ↻ para atualizar":""):"Sem cópia salva · toque em ↻"}
function bcg(p){try{return JSON.parse(localStorage.getItem("bc_"+p)||"null")}catch(e){return null}}
function bcx(){try{Object.keys(localStorage).filter(function(k){return 0===k.indexOf("bc_")}).forEach(function(k){localStorage.removeItem(k)})}catch(e){}}
async function api(p,o){var c=botCred();if(!c.key)throw new Error("Abra o link com a chave que o bot mandou no Telegram.");var mt=(o&&o.method)||"GET",cc=mt==="GET"&&CP[p],sv=cc?bcg(p):null;if(sv&&p==="/app/hoje"&&new Date(sv.ts).toDateString()!==new Date().toDateString())sv=null;if(sv&&!(o&&o.force)&&FG!==XT){BI[p]={ts:sv.ts,c:1};bst();return sv.j}var r,j={},ac=o&&o.signal?null:new AbortController(),timer,signal=o&&o.signal||ac.signal;
if(ac)timer=setTimeout(function(){ac.abort()},45000);
try{r=await fetch(API+p,{method:(o&&o.method)||"GET",body:o&&o.body,signal:signal,cache:(o&&o.cache)||"default",headers:window.__bot_cred.cabecalhos(c),redirect:"error"});try{j=await r.json()}catch(e){if(r.ok)throw e}}catch(e){if(mt==="GET"&&!botVale(c))throw botMudou(true);if(sv&&!(o&&o.strict)){BI[p]={ts:sv.ts,c:1};bst();try{wm("Sem conexão com o bot: mostrando a cópia salva",1)}catch(z){}return sv.j}throw new Error("O bot não respondeu (Termux ligado?)")}finally{if(timer)clearTimeout(timer)}
 // Resposta do servidor ou da identidade anterior: não mostra nem repovoa as cópias. Um envio já feito mantém o resultado.
 var vale=botVale(c);if(mt==="GET"&&!vale)throw botMudou(true);
 if(!r.ok){var err=new Error((j.error&&j.error.message)||("HTTP "+r.status));err.code=j.error&&j.error.code;err.status=r.status;throw err}if("GET"!==mt){if(vale&&p!=="/app/textos-cache")bcx()}else if(cc){var ts=Date.now();try{localStorage.setItem("bc_"+p,JSON.stringify({ts:ts,j:j}))}catch(e){}BI[p]={ts:ts,c:0};bst()}return j}
var JOB_ID=/^[0-9a-f]{32}$/;
function jobRecord(group){
 try{var j=JSON.parse(localStorage.getItem("bot-job-"+group)||"null");
 return j&&JOB_ID.test(j.id)&&/^(conferir|aplicar|fixa)$/.test(j.kind)?j:null}catch(e){return null}
}
function saveJob(group,j){localStorage.setItem("bot-job-"+group,JSON.stringify(j))}
function markJob(group,j,estado){
 if((jobRecord(group)||{}).id===j.id){
  try{saveJob(group,Object.assign({},j,{estado:estado}))}catch(e){}
 }
}
async function jobRequest(path,opts){
 var ac=new AbortController(),timer=setTimeout(function(){ac.abort()},15000);
 try{return await api(path,Object.assign({signal:ac.signal,cache:"no-store"},opts||{}))}
 finally{clearTimeout(timer)}
}
async function GHolRequest(key){
 if(!/^20\d{2}-(0[1-9]|1[0-2])$/.test(key))throw new Error("Competência inválida");
 var ac=new AbortController(),timer=setTimeout(function(){ac.abort()},115000);
 try{return await api("/app/holerite-comparacao?competencia="+encodeURIComponent(key),{signal:ac.signal,cache:"no-store"})}
 finally{clearTimeout(timer)}
}
// Holerite pertence ao bot. Não consulta nem altera a planilha de Salário.
// Apresentação do relatório do bot, sem recalcular tarifas ou alterar dados.
function holMoney(text){
 var m=/^R\$\s*((?:[0-9]{1,3}(?:\.[0-9]{3})+|[0-9]+),[0-9]{2})$/.exec(String(text).trim());
 if(!m)return null;var n=Number(m[1].replace(/\./g,"").replace(",",""));
 return Number.isSafeInteger(n)?n:null
}
function holFmt(c){return Number.isSafeInteger(c)?new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(c/100):"Não informado"}
function holQuantity(s){
 var t=String(s).trim();if(!/^\d+(?:[.,]\d{1,3})?$/.test(t))return null;
 var a=t.replace(",",".").split("."),v=Number(a[0])*1000+Number((a[1]||"").padEnd(3,"0"));
 return Number.isSafeInteger(v)?v:null
}
function holQFmt(v){return Number.isSafeInteger(v)?new Intl.NumberFormat("pt-BR",{maximumFractionDigits:3}).format(v/1000):"—"}
function holParts(lines){
 var r={agenda:[],sinapse:[],total:null,conta:null,inss:null,prev:null,valor:[],other:[],partial:false,alert:false};
 function add(rows,a,line){
  var same=rows.find(function(x){return x.nome===a.nome});
  if(same){same.ambiguous=true;r.partial=true;r.other.push("Linhas repetidas para "+a.nome+"; conferir relatório original.");if(!a.ok)r.alert=true;return}
  rows.push(a);if(!a.ok)r.alert=true
 }
 lines.forEach(function(l){if(typeof l!=="string")return;
  var m=/^([^:]+): holerite ([0-9.,]+) · agenda ([0-9.,]+)\s+(✓|⚠ DIFERENTE)(?:\s|$)/.exec(l);
  if(m&&holQuantity(m[2])!==null&&holQuantity(m[3])!==null){
   var a={nome:m[1].trim(),h:holQuantity(m[2]),a:holQuantity(m[3]),ok:m[4]==="✓"&&holQuantity(m[2])===holQuantity(m[3])};
   if(a.nome==="Total (hospitais da agenda)"){if(r.total){r.total.ambiguous=true;r.partial=true}else r.total=a;if(!a.ok)r.alert=true}else add(r.agenda,a,l);return
  }
  m=/^([^:]+): Sinapse ([0-9.,]+) · holerite ([0-9.,]+)\s+(✓|⚠)(?:\s|\(|$)/.exec(l);
  if(m&&holQuantity(m[2])!==null&&holQuantity(m[3])!==null){
   add(r.sinapse,{nome:m[1].trim(),h:holQuantity(m[3]),a:holQuantity(m[2]),ok:m[4]==="✓"&&holQuantity(m[2])===holQuantity(m[3])},l);
   if(m[4]==="⚠"&&l.indexOf("(")>=0)r.other.push(l);return
  }
  if(/^[^:]+: (?:Sinapse|holerite) /.test(l)){r.partial=true;if(/⚠|DIFERENTE/.test(l))r.alert=true;r.other.push(l);return}
  if(l.indexOf("Conta do holerite:")===0){r.conta={ok:l.includes("✓"),texto:l};return}
  if(l.indexOf("INSS do pró-labore")===0){r.inss={ok:l.includes("✓"),texto:l};return}
  m=/^([^:]+): valor no holerite (R\$\s*[0-9.]+,[0-9]{2}) · (?:previsto pela agenda (R\$\s*[0-9.]+,[0-9]{2})|previsão não calculada)/.exec(l);
  if(m){r.valor.push({nome:m[1].trim(),h:holMoney(m[2]),a:m[3]?holMoney(m[3]):null,texto:l});return}
  m=/^([^:]+) pela agenda:.*=\s*(R\$\s*[0-9.]+,[0-9]{2})\s*·\s*holerite\s*(R\$\s*[0-9.]+,[0-9]{2})/.exec(l);
  if(m){r.valor.push({nome:m[1].trim(),a:holMoney(m[2]),h:holMoney(m[3]),texto:l});return}
  m=/^Pela agenda, o bruto seria (R\$\s*[0-9.]+,[0-9]{2}) e o líquido (R\$\s*[0-9.]+,[0-9]{2})/.exec(l);
  if(m){r.prev={bruto:holMoney(m[1]),liquido:holMoney(m[2])};return}
  if(l.indexOf("Valores finais batem com a agenda:")===0){r.prev={igual:true};return}
  if(/⚠|não conferida|não foram comparados|não tem plantões|não calculad[oa]|indisponível|Sem tarifa|sem escala publicada/.test(l))r.other.push(l);
  if(/⚠|DIFERENTE/.test(l))r.alert=true;
  if(/não foram comparados|não tem plantões|indisponível|sem escala publicada|fora da agenda/i.test(l))r.partial=true
 });return r
}
function holCoverage(r){
 var rows=r.sinapse.slice(),compared=rows.filter(function(x){return !x.ambiguous}),uncovered=[];
 r.agenda.forEach(function(a){
  if(!rows.some(function(s){return s.nome===a.nome&&!s.ambiguous})){
   uncovered.push(a.nome);
   if(!rows.some(function(s){return s.nome===a.nome}))rows.push({nome:a.nome,h:a.ambiguous?null:a.h,a:null,ok:null})
  }
 });
 var mismatch=compared.some(function(x){var a=r.agenda.find(function(y){return y.nome===x.nome});return !a||a.ambiguous||a.h!==x.h});
 var h=compared.reduce(function(n,x){return n+x.h},0),a=compared.reduce(function(n,x){return n+x.a},0);
 var all=r.total&&!r.total.ambiguous?r.total.h:null, known=r.agenda.reduce(function(n,x){return n+x.h},0);
 var complete=!!(compared.length&&r.agenda.length&&all!==null&&all===known&&r.total.a===r.agenda.reduce(function(n,x){return n+x.a},0)&&h===all&&!uncovered.length&&!mismatch&&!r.partial&&!rows.some(function(x){return x.ambiguous}));
 var sum=compared.length?{h:h,a:a,ok:h===a&&compared.every(function(x){return x.ok})}:null;
 return {rows:rows,sum:sum,all:all,complete:complete,uncovered:uncovered}
}
function holRender(out,d){
 var conf=d.conferencia,has=conf&&Array.isArray(conf.linhas)&&["igual","divergencias","incompleta"].includes(conf.estado);
 var r=holParts(has?conf.linhas:[]),cover=holCoverage(r);
 var values=r.agenda.map(function(a){
  var found=r.valor.filter(function(v){return v.nome===a.nome});
  return found.length===1?found[0]:{nome:a.nome,a:null,h:null}
 });
 r.valor.forEach(function(v){if(!values.some(function(x){return x.nome===v.nome}))values.push(v)});
 var moneyComplete=values.length>0&&values.every(function(v){return Number.isSafeInteger(v.h)&&Number.isSafeInteger(v.a)});
 var complete=has&&conf.completa===true&&cover.complete&&moneyComplete;
 var differ=has&&(conf.estado==="divergencias"||r.alert||r.conta&&r.conta.ok===false||r.inss&&r.inss.ok===false||r.prev&&!r.prev.igual&&((Number.isSafeInteger(r.prev.bruto)&&Number.isSafeInteger(d.bruto_centavos)&&r.prev.bruto!==d.bruto_centavos)||(Number.isSafeInteger(r.prev.liquido)&&Number.isSafeInteger(d.liquido_centavos)&&r.prev.liquido!==d.liquido_centavos))||values.some(function(v){return Number.isSafeInteger(v.h)&&Number.isSafeInteger(v.a)&&v.h!==v.a}));
 function hd(parent,t){parent.appendChild(el("h4","hol-title",t))}
 function badge(parent,t,ok){parent.appendChild(el("strong",ok===true?"hol-good":ok===false?"hol-bad":"hol-neutral",t))}
 function pair(parent,l,v){var row=el("div","hol-pair");row.appendChild(el("span",null,l));row.appendChild(el("strong",null,v));parent.appendChild(row)}
 function box(title){var x=el("section","hol-box");hd(x,title);out.appendChild(x);return x}
 function monetaryDiff(parent,h,a){if(!Number.isSafeInteger(h)||!Number.isSafeInteger(a)){badge(parent,"Diferença não calculada",null);return}
  var delta=h-a;badge(parent,delta===0?"✓ Valor igual":holFmt(Math.abs(delta))+(delta>0?" acima do previsto":" abaixo do previsto"),delta===0);
 }
 var headline=el("div","hol-head");
 badge(headline,differ?"⚠ Diferenças detectadas":complete&&conf.estado==="igual"?"✓ Sem divergências nos itens conferidos":"Conferência incompleta",differ?false:complete&&conf.estado==="igual"?true:null);
 if(!complete)headline.appendChild(el("div","hol-muted","Alguns itens não puderam ser conferidos."));out.appendChild(headline);
 var dinheiro=box("1. Valores do holerite");
 pair(dinheiro,"Bruto",holFmt(d.bruto_centavos));pair(dinheiro,"Líquido",holFmt(d.liquido_centavos));
 if(r.conta)badge(dinheiro,r.conta.ok?"✓ A conta do holerite fecha":"⚠ A conta do holerite não fecha",r.conta.ok);
 else badge(dinheiro,"Conta do holerite não conferida",null);
 if(r.inss)badge(dinheiro,r.inss.ok?"✓ INSS: cálculo confere":"⚠ INSS do pró-labore divergente",r.inss.ok);
 if(!has){dinheiro.appendChild(el("div","hol-muted","A comparação automática não retornou. Apenas os valores do documento estão disponíveis."));return}
 var valores=box("2. Valores x Agenda");valores.appendChild(el("div","hol-muted","Previsão do bot x documento. A diferença não prova erro de pagamento."));
 values.forEach(function(v){var x=el("div","hol-check");hd(x,v.nome);pair(x,"Previsto pela agenda",Number.isSafeInteger(v.a)?holFmt(v.a):"Não calculado");pair(x,"Holerite",holFmt(v.h));monetaryDiff(x,v.h,v.a);valores.appendChild(x)});
 if(!moneyComplete)badge(valores,"Há valores por instituição sem comparação.",null);
 if(r.prev){
  var t=el("div","hol-check");hd(t,"Total bruto (informado pelo bot)");
  var expected=r.prev.igual?d.bruto_centavos:r.prev.bruto;
  pair(t,"Previsto pela agenda",holFmt(expected));pair(t,"Holerite",holFmt(d.bruto_centavos));if(!moneyComplete&&Number.isSafeInteger(expected)&&expected===d.bruto_centavos)badge(t,"Total informado igual · detalhamento incompleto",null);else monetaryDiff(t,d.bruto_centavos,expected);valores.appendChild(t);
  if(!r.prev.igual){var net=el("div","hol-check");hd(net,"Líquido estimado (mesmos descontos)");pair(net,"Previsto",holFmt(r.prev.liquido));pair(net,"Holerite",holFmt(d.liquido_centavos));monetaryDiff(net,d.liquido_centavos,r.prev.liquido);valores.appendChild(net)}
 }else badge(valores,"Total previsto não comparado",null);
 function table(title,rows,other,total,coverage){
  var x=box(title),isSinapse=other==="Sinapse";
  if(isSinapse){
   x.appendChild(el("div","hol-muted","Escalas publicadas; HC UE e instituições sem linha própria não são conferidas separadamente pelo Sinapse."));
   if(!coverage.complete){
    badge(x,"Cobertura parcial do Sinapse",null);
    if(coverage.sum&&coverage.all!==null)x.appendChild(el("div","hol-muted",holQFmt(coverage.sum.h)+" de "+holQFmt(coverage.all)+" plantões do holerite comparados."));
   }
  }
  var diff=rows.some(function(a){return a.ok===false});
  if(diff)badge(x,"⚠ Diferença por instituição"+(total&&total.h===total.a?" (total igual)":""),false);
  else if(total&&!total.ambiguous)badge(x,total.ok?(isSinapse&&!coverage.complete?"Total comparado igual":"✓ Quantidade total igual"):"⚠ Quantidade total diferente",total.ok?(isSinapse&&!coverage.complete?null:true):false);
  if(!rows.length){badge(x,"Sem dados para comparação",null);return}
  var data=rows.map(function(a){return[a.nome,holQFmt(a.h),holQFmt(a.a),a.ambiguous||a.ok===null?"Não conferido":a.ok?"✓":"⚠"]});
  if(total&&!total.ambiguous)data.push([isSinapse?"Total comparado":"Total",holQFmt(total.h),holQFmt(total.a),total.ok?(isSinapse&&!coverage.complete?"Igual":"✓"):"⚠"]);
  var grid=el("div","hol-table");
  [["Instituição","Holerite",other,"Status"]].concat(data).forEach(function(row,i){var wrap=el("div",i===0?"hol-tr hol-th":"hol-tr");row.forEach(function(t,j){var cell=el("span",j===3&&i>0?(t==="✓"?"hol-good":t==="⚠"?"hol-bad":"hol-neutral"):null,t);wrap.appendChild(cell)});grid.appendChild(wrap)});x.appendChild(grid)
 }
 table("3. Plantões x Agenda",r.agenda,"Agenda",r.total,null);
 table("4. Plantões x Sinapse",cover.rows,"Sinapse",cover.sum,cover);
 if(r.other.length){var more=box("Atenção");r.other.forEach(function(t){more.appendChild(el("div","hol-muted",t))})}
 var details=el("details","hol-details"),caption=el("summary",null,"Ver relatório original");
 details.appendChild(caption);conf.linhas.forEach(function(l){if(typeof l==="string")details.appendChild(el("div",null,l))});out.appendChild(details)
}
var HOL_CACHE="agenda-holerite-v1:",HOL_MAX=36,HOL_LIMIT=24000;
function holKey(s){return typeof s==="string"&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(s)}
function holClearHistory(){try{Object.keys(localStorage).filter(function(k){return k.startsWith(HOL_CACHE)}).forEach(function(k){localStorage.removeItem(k)})}catch(e){}}
function holScopeValid(s){
 try{return s&&botVale(s.c)&&localStorage.getItem("agenda-logout-epoch")===s.epoch}catch(e){return false}
}
async function holScope(){
 try{
  var c=botCred(),epoch=localStorage.getItem("agenda-logout-epoch");
  if(!c.key||!c.dev||!window.crypto||!crypto.subtle||!window.TextEncoder||!window.TextDecoder)return null;
  var raw=new TextEncoder().encode(JSON.stringify(["agenda-holerite-v1",c.key,c.base,c.dev,epoch]));
  var ownerHash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("scope:"+new TextDecoder().decode(raw))),owner=Array.from(new Uint8Array(ownerHash),function(x){return x.toString(16).padStart(2,"0")}).join("");
  var secretHash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("encryption:"+new TextDecoder().decode(raw)));
  var key=await crypto.subtle.importKey("raw",secretHash,{name:"AES-GCM"},false,["encrypt","decrypt"]),s={c:c,epoch:epoch,owner:owner,key:key};
  if(!holScopeValid(s))return null;
  var before=localStorage.getItem(HOL_CACHE+"owner");
  if(before&&before!==owner)holClearHistory();
  localStorage.setItem(HOL_CACHE+"owner",owner);
  return s
 }catch(e){return null}
}
function holBytes(a){var chunks=[];for(var i=0;i<a.length;i+=8192)chunks.push(String.fromCharCode.apply(null,a.subarray(i,i+8192)));return btoa(chunks.join(""))}
function holDecode(s){return Uint8Array.from(atob(s),function(x){return x.charCodeAt(0)})}
function holCachePayload(d,key){
 if(!d||!holKey(key)||d.competencia!==key||d.escopo!=="cooperativa_sinapse"||!["ok","parcial"].includes(d.estado))return null;
 var c=d.conferencia;
 if(!c||!["igual","incompleta","divergencias"].includes(c.estado)||!Array.isArray(c.linhas)||!c.linhas.length||c.linhas.length>150)return null;
 var prefixes=/^(?:HC Campus:|HC UE:|Sertãozinho:|BP:|HERP:|UNAERP:|Unaerp:|📋 Escala do Sinapse|🎄 Feriados com pagamento em dobro|Sertãozinho pela agenda:|Total \(hospitais da agenda\):|Bruto dos turnos no holerite:|Conta do holerite:|INSS do pró-labore|Pela agenda, o bruto seria|Valores finais batem com a agenda:|Valores finais \(bruto\/líquido\)|Sem tarifa conhecida para:|💰 Valor do plantão no período:|\(A agenda não tem plantões|\(Sinapse sem escala publicada|Sinapse indisponível para a conferência\.|Há itens do holerite fora da agenda; não foram comparados\.)/;
 var lines=c.linhas.filter(function(t){return typeof t==="string"&&t.length<=800&&prefixes.test(t)&&!/[<>]|https?:\/\/|authToken|Bearer|senha|password/i.test(t)});
 if(!lines.length)return null;
 var p={competencia:key,escopo:d.escopo,estado:d.estado,bruto_centavos:Number.isSafeInteger(d.bruto_centavos)?d.bruto_centavos:null,liquido_centavos:Number.isSafeInteger(d.liquido_centavos)?d.liquido_centavos:null,
  conferencia:{estado:lines.length===c.linhas.length||c.estado==="divergencias"?c.estado:"incompleta",completa:c.completa===true&&lines.length===c.linhas.length,linhas:lines}};
 return JSON.stringify(p).length<=HOL_LIMIT?p:null
}
async function holCacheRead(s,k){
 if(!holScopeValid(s)||!holKey(k))return null;
 try{
  var x=JSON.parse(localStorage.getItem(HOL_CACHE+k)||"null");
  if(!x||x.owner!==s.owner||typeof x.ct!=="string"||x.ct.length>HOL_LIMIT*3||typeof x.iv!=="string")return null;
  var iv=holDecode(x.iv);if(iv.length!==12)return null;
  var p=await crypto.subtle.decrypt({name:"AES-GCM",iv:iv,additionalData:new TextEncoder().encode(s.owner+":"+k)},s.key,holDecode(x.ct));
  var v=JSON.parse(new TextDecoder().decode(p)),d=holCachePayload(v.data,k);
  if(!holScopeValid(s)||!d||!Number.isSafeInteger(v.recebido)||v.recebido<=0||v.recebido>Date.now()+300000)return null;
  return {data:d,recebido:v.recebido}
 }catch(e){return null}
}
async function holCacheWrite(s,k,d,received){
 var p=holCachePayload(d,k);
 if(!p||!holScopeValid(s))return false;
 try{
  var iv=crypto.getRandomValues(new Uint8Array(12)),raw=new TextEncoder().encode(JSON.stringify({data:p,recebido:received}));
  var ct=await crypto.subtle.encrypt({name:"AES-GCM",iv:iv,additionalData:new TextEncoder().encode(s.owner+":"+k)},s.key,raw);
  if(!holScopeValid(s)||localStorage.getItem(HOL_CACHE+"owner")!==s.owner)return false;
  localStorage.setItem(HOL_CACHE+k,JSON.stringify({owner:s.owner,iv:holBytes(iv),ct:holBytes(new Uint8Array(ct)),recebido:received}));
  var entries=Object.keys(localStorage).filter(function(x){return x.startsWith(HOL_CACHE)&&holKey(x.slice(HOL_CACHE.length))}).map(function(x){try{return {k:x,t:JSON.parse(localStorage.getItem(x)).recebido||0}}catch(e){return {k:x,t:0}}}).sort(function(a,b){return b.t-a.t});
  entries.slice(HOL_MAX).forEach(function(x){localStorage.removeItem(x.k)});
  return true
 }catch(e){return false}
}
function holDate(t){return new Intl.DateTimeFormat("pt-BR",{dateStyle:"short",timeStyle:"short",timeZone:"America/Sao_Paulo"}).format(new Date(t))}
function holDenied(e){return e&&(e.status===401||e.status===403||e.code==="aparelho_nao_autorizado")}
async function holSavedAuthorized(s){
 if(!holScopeValid(s))return false;
 if(navigator.onLine===false)return null; // prova histórica: revogação remota não verificável offline
 try{
  var j=await api("/app/aparelhos",{force:1,strict:1,cache:"no-store"});
  if(!holScopeValid(s))return false;
  if(!j||!Array.isArray(j.itens)||!j.itens.some(function(x){return x&&x.eu===true&&x.id===s.c.dev&&x.bloqueado===false})){holClearHistory();return false}
  return true
 }catch(e){if(!holScopeValid(s))return false;if(holDenied(e)){holClearHistory();return false}return null}
}
function botHolerite(bd){
 var card=el("section","bc"),title=el("strong",null,"Consultar holerite no Sinapse"),note=el("div","bm","O bot compara automaticamente o documento com a Agenda e o Sinapse. Nenhuma planilha é alterada. O histórico fica somente neste aparelho.");
 var label=el("label",null,"Competência "),month=el("input"),out=el("div","hol-output"),btn=el("button","bx","Consultar"),status=el("div","bm");
 month.type="month";month.value=new Date().getFullYear()+"-"+String(new Date().getMonth()+1).padStart(2,"0");
 month.setAttribute("aria-label","Competência do holerite");out.setAttribute("role","status");status.setAttribute("aria-live","polite");
 label.appendChild(month);card.appendChild(title);card.appendChild(note);card.appendChild(label);card.appendChild(btn);card.appendChild(status);card.appendChild(out);bd.appendChild(card);
 var seq=0,saved=null,scope=null,displayCred=null;
 function onCredChange(e){
  if(!card.isConnected){window.removeEventListener("storage",onCredChange);return}
  if((scope||displayCred)&&(e.key===null||["bk","bu","dv","agenda-logout-epoch"].includes(e.key))&&(scope&&!holScopeValid(scope)||displayCred&&!botVale(displayCred))){seq++;saved=null;scope=null;displayCred=null;out.textContent="";btn.disabled=false;status.textContent="A conexão mudou. Abra o painel novamente."}
 }
 window.addEventListener("storage",onCredChange);
 function active(my,c){return my===seq&&card.isConnected&&(!c||botVale(c))}
 function render(d,received,old){
  displayCred=botCred();out.textContent="";
  out.appendChild(el("div","hol-muted",(old?"Cópia neste aparelho · ":"")+"Consulta ao bot recebida em "+holDate(received)+" (São Paulo). Data/hora da fonte não informada; não é a data do pagamento."));
  holRender(out,d)
 }
 async function change(restore){
  var my=++seq;btn.disabled=true;saved=null;displayCred=null;out.textContent="";status.textContent="";
  var s=await holScope();if(!active(my,s&&s.c))return;scope=s;
  if(!s){btn.disabled=false;status.textContent="Histórico local indisponível neste aparelho.";return}
  if(restore){
   var last=localStorage.getItem(HOL_CACHE+"last");
   if(holKey(last))month.value=last
  }
  var k=month.value;if(!holKey(k)){btn.disabled=false;return}
  localStorage.setItem(HOL_CACHE+"last",k);
  var v=await holCacheRead(s,k);if(!active(my,s.c))return;
  if(!v){btn.disabled=false;status.textContent="Nenhuma conferência salva para esta competência.";return}
  btn.disabled=true;status.textContent="Verificando se este aparelho ainda está autorizado…";
  var auth=await holSavedAuthorized(s);
  if(!active(my,s.c))return;
  btn.disabled=false;
  if(auth===false){status.textContent="Histórico não exibido: autorização do aparelho não confirmada.";return}
  saved=v;render(v.data,v.recebido,true);
  status.textContent=auth===true?"Conferência anterior salva. Consulte novamente para atualizar.":"Cópia anteriormente autorizada. Não foi possível confirmar autorização remota agora; consulte ao voltar a conexão."
 }
 month.onchange=function(){change(false).catch(function(){if(card.isConnected){btn.disabled=false;status.textContent="Histórico local indisponível."}})};
 btn.onclick=async function(){
  var k=month.value,my=++seq,c;
  if(!holKey(k)){status.textContent="Selecione mês e ano válidos.";return}
  try{c=botCred()}catch(e){status.textContent="Conexão do bot indisponível.";return}
  btn.disabled=true;status.textContent="Conferindo holerite, Agenda e Sinapse…";
  try{
   var d=await GHolRequest(k),received=Date.now();
   if(!active(my,c))return;
   if(!d||d.competencia!==k||d.escopo!=="cooperativa_sinapse"||!["ok","parcial","indisponivel"].includes(d.estado)){
    status.textContent="Não consegui validar a nova consulta. "+(saved?"A conferência anterior permanece salva.":"");return
   }
   if(d.estado==="indisponivel"){
    status.textContent=(d.motivo==="nao_encontrado"?"Holerite não encontrado para esta competência.":"Holerite indisponível; não equivale a R$ 0.")+(saved?" A conferência anterior permanece salva.":"");return
   }
   var payload=holCachePayload(d,k),parts=payload&&holParts(payload.conferencia.linhas);
   if(saved&&(!payload||!parts.sinapse.length&&holParts(saved.data.conferencia.linhas).sinapse.length)){
    status.textContent="A nova consulta não trouxe a conferência completa. Mantida a versão anterior salva.";return
   }
   render(d,received,false);
   if(!payload){status.textContent="A consulta não trouxe conferência válida para guardar.";return}
   var s=await holScope();if(!active(my,c))return;scope=s;
   var ok=s&&await holCacheWrite(s,k,payload,received);if(!active(my,c))return;
   if(ok){
    saved={data:payload,recebido:received};
    try{localStorage.setItem(HOL_CACHE+"last",k)}catch(e){}
    status.textContent="Conferência salva neste aparelho."
   }else status.textContent="Conferência exibida, mas não foi possível salvá-la neste aparelho."+(saved?" A cópia anterior permanece salva.":"")
  }catch(e){if(active(my,c)){
   if(holDenied(e)){holClearHistory();saved=null;out.textContent="";status.textContent="Aparelho não autorizado. Histórico local removido."}
   else if(e.code==="conexao_mudou"){saved=null;out.textContent="";status.textContent="A conexão mudou. Abra o painel novamente."}
   else status.textContent="Sem conexão com o bot."+(saved?" A conferência anterior permanece salva.":"")
  }}finally{if(active(my,c))btn.disabled=false}
 };
 change(true).catch(function(){if(card.isConnected){btn.disabled=false;status.textContent="Histórico local indisponível."}});
}
async function beginJob(group,kind,body){
 if((jobRecord(group)||{}).estado==="rodando")throw new Error("Já há uma tarefa a acompanhar neste painel.");
 var c=botCred(),cap=await jobRequest("/app/job?cap=1");
 if(!cap||cap.job_protocol!==1)throw new Error("Atualize o servidor do bot antes de iniciar esta tarefa.");
 if((jobRecord(group)||{}).estado==="rodando")throw new Error("Já há uma tarefa a acompanhar neste painel.");
 if(!botVale(c))throw botMudou();
 var id=Array.from(crypto.getRandomValues(new Uint8Array(16)),function(x){return x.toString(16).padStart(2,"0")}).join("");
 var j={id:id,kind:kind,estado:"rodando",startedAt:Date.now()};
 try{saveJob(group,j)}catch(e){throw new Error("Não consegui guardar o código da tarefa. Nada foi enviado.")}
 try{
  var r=await jobRequest("/app/"+kind+"?id="+id,{method:"POST",body:body});
  if(!r||r.id!==id)return j;
 }catch(e){
  // Só liberar quando o servidor confirmou explicitamente que não iniciou.
  if(/^(job_busy|job_conflict|job_invalid)$/.test(e.code||"")||e.code==="conexao_mudou"&&!e.enviado){
   if((jobRecord(group)||{}).id===id)localStorage.removeItem("bot-job-"+group);
   throw e
  }
  // Timeout, queda de rede ou resposta intermediária: só consultar pelo ID.
 }
 return j
}
function bindJob(group,st,btn,done){
 var seq=0,resultado="",box=el("div");
 box.setAttribute("role","status");
 function button(label,fn){var b=el("button","bx",label);b.onclick=fn;box.appendChild(b)}
 function stop(j,msg){
  markJob(group,j,"incerto");
  st.textContent=msg;
  box.textContent="";
  btn.disabled=true;
  button("Consultar novamente",watch);
  button("Descartar acompanhamento",function(){
   if(!confirm("A tarefa pode ter sido executada. Confira o resultado antes de reenviar. Descartar só o acompanhamento?"))return;
   if((jobRecord(group)||{}).id!==j.id)return;
   try{localStorage.removeItem("bot-job-"+group)}catch(e){st.textContent="Não consegui limpar o acompanhamento.";return}
   seq++;box.textContent="";btn.disabled=false;st.textContent="Acompanhamento descartado. Nenhuma tarefa foi reenviada."
  })
 }
 function watch(){
  var my=++seq,j=jobRecord(group);box.textContent="";
  if(!j)return;
  btn.disabled=true;
  st.textContent="Consultando a tarefa do bot…";
  (async function poll(){
   if(my!==seq||!st.isConnected||!P||!P.classList.contains("on"))return;
   if((jobRecord(group)||{}).id!==j.id){watch();return}
   if(document.hidden){setTimeout(poll,5000);return}
   try{
    var r=await jobRequest("/app/job?id="+j.id);
    if(my!==seq||!st.isConnected||!P.classList.contains("on"))return;
    if((jobRecord(group)||{}).id!==j.id){watch();return}
    if(!r||r.id!==j.id||r.nome!==j.kind||!/^(rodando|ok|erro)$/.test(r.estado)){
     stop(j,"O servidor não reconheceu essa tarefa. Nada foi reenviado.");return
    }
    if(r.estado==="rodando"){
     box.textContent="";
     st.textContent="Tarefa em andamento…";
     setTimeout(poll,2500);return
    }
    markJob(group,j,"finalizado");
    st.textContent=r.msg||(r.estado==="ok"?"Tarefa concluída.":"A tarefa falhou.");
    btn.disabled=false;
    box.textContent="";
    if(resultado!==j.id){
     resultado=j.id;
     try{done(r)}catch(e){st.textContent="A tarefa terminou, mas não foi possível mostrar o resultado."}
    }
   }catch(e){
    if(my!==seq||!st.isConnected||!P.classList.contains("on"))return;
    if((jobRecord(group)||{}).id!==j.id){watch();return}
    if(e.code==="job_unknown"){
     if(j.estado==="finalizado"){if((jobRecord(group)||{}).id===j.id)localStorage.removeItem("bot-job-"+group);btn.disabled=false;st.textContent="O servidor não guardou o resultado anterior. Você pode iniciar nova consulta.";return}
     stop(j,"O servidor não encontrou o resultado. A tarefa pode ter sido executada. Nada foi reenviado.");return
    }
    st.textContent="Sem confirmação do bot. Vou tentar consultar de novo, sem reenviar.";
    box.textContent="";
    button("Consultar agora",watch);
    setTimeout(poll,15000)
   }
  })()
 }
 async function run(kind,body){
  var old=jobRecord(group);
  if(old&&/^(rodando|incerto)$/.test(old.estado)){watch();return}
  btn.disabled=true;
  st.textContent="Enviando a tarefa…";
  try{await beginJob(group,kind,body);watch()}
  catch(e){st.textContent=e.message;btn.disabled=false}
 }
 st.after(box);watch();
 return run
}
var css=document.createElement("style");css.textContent="#botp{position:fixed;top:0;left:0;right:0;bottom:0;z-index:90;background:var(--bg,#fff);color:var(--fg,#111);display:none;flex-direction:column}#botp.on{display:flex}#botp .bh{display:flex;align-items:center;gap:9px;padding:5px 12px 5px;font-weight:700;font-size:18px}#botp .bh button{width:44px;height:44px;border-radius:50%;border:0;background:var(--chip,#eee);color:inherit;font-size:20px;line-height:1;display:grid;place-items:center;padding:0}#botp .bt{flex:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:2px 12px 6px}#botp .bt:has(button[data-t=\"h\"]:not([style*=\"none\"])){grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;padding-inline:8px}#botp .bt:has(button[data-t=\"h\"]:not([style*=\"none\"])) button{padding:1px}.bt .bi{display:grid;place-items:center;width:15px;height:15px;flex:none}.bt .bi svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#botp .bt::-webkit-scrollbar{display:none}#botp .bt button{box-sizing:border-box;min-width:0;min-height:44px;padding:3px 2px;border-radius:10px;border:0;background:var(--chip,#eee);color:inherit;font:600 11px/1.2 system-ui;white-space:normal;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}#botp .bt button span:last-child{min-width:0;max-width:100%;overflow-wrap:anywhere}#botp .bt button.on{background:var(--fg,#111);color:var(--bg,#fff)}#botp .bb{flex:1;overflow:auto;padding:4px 16px 90px}#botp .mw{position:absolute;left:0;right:0;bottom:0;max-height:80%;overflow:auto;background:var(--bg,#fff);color:var(--fg,#111);border-radius:22px 22px 0 0;box-shadow:0 -8px 28px rgba(0,0,0,.28);padding:14px 14px 18px;z-index:8}#botp .mwh{display:flex;align-items:center;justify-content:space-between;font-weight:700;font-size:16px;margin:0 2px 8px}#botp .mwh button{width:34px;height:34px;border-radius:50%;border:0;background:var(--chip,#eee);color:inherit;font-size:16px}#botp .mwr{display:flex;gap:8px;align-items:flex-start;padding:7px 6px;border-top:1px solid var(--line,#e3e3e3)}#botp .mwr.on{background:var(--chip,#f1f3f4);border-radius:12px;border-top-color:transparent}#botp .mwd{flex:none;width:42px;text-align:center;font-size:11px;color:var(--mut,#666)}#botp .mwd b{display:block;font-size:17px;color:var(--fg,#111);line-height:1.1}#botp .mwc{flex:1;display:flex;flex-wrap:wrap;gap:4px;min-height:30px;align-items:center}#botp .mwc i{font-style:normal;font-size:12px;font-weight:700;color:#fff;border-radius:7px;padding:4px 8px}#botp .mwc i.vg{background:transparent!important;color:inherit;border:2px dashed currentColor}#botp .mwc em{font-style:normal;color:var(--mut,#888);font-size:12px}#botp .mwr.ex{opacity:.55}#botp .sw{font-size:11px;opacity:.55;font-weight:400}#botp .fxd{text-align:left;font-weight:800;font-size:15px;margin:14px 0 6px}#botp .fxr{text-align:left;cursor:pointer;display:flex;align-items:center;gap:10px;background:var(--chip,#eee);border-radius:14px;padding:10px 12px;margin-bottom:6px}#botp .fxs{display:flex;gap:4px;min-width:60px}#botp .fxp{font-size:11px;padding:2px 6px;border-radius:8px;background:rgba(0,0,0,.08);opacity:.8}#botp .fxt{flex:1;display:flex;flex-direction:column}#botp .fxt span{font-size:12px;opacity:.6}#botp .fxn{text-align:right;display:flex;flex-direction:column}#botp .fxn span{font-size:11px;opacity:.6}#botp .vgw{font-size:12px;font-weight:700;opacity:.55;margin:10px 0 4px;letter-spacing:.5px;text-transform:uppercase;text-align:left}#botp .fxl{display:flex;gap:6px;align-items:baseline;flex-wrap:wrap}#botp .fxl span{font-size:13px;opacity:.75}#botp .fxe{font-size:11px;color:#b45309;opacity:1!important}#botp .mctg{border:0;background:rgba(0,0,0,.08);border-radius:10px;padding:6px 12px;font-size:13px;margin:0 0 8px;color:inherit}#botp .mcal{margin:2px 0 10px}#botp .mch{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}#botp .mch b{font-size:15px;text-transform:capitalize}#botp .mch button{border:0;background:var(--chip,#eee);border-radius:10px;width:36px;height:32px;font-size:18px}#botp .mcg{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}#botp .mcg i{font-style:normal;text-align:center;font-size:11px;color:var(--mut,#777)}#botp .mcd{text-align:center;padding:9px 0;border-radius:10px;font-size:13px}#botp .mcd.o{background:var(--chip,#eee)}#botp .mcd.v{background:#16a34a;color:#fff;font-weight:800}#botp .mcd.t{outline:2px solid currentColor;outline-offset:-2px}#botp .fxb{display:flex;flex-wrap:wrap;align-items:center;gap:8px;background:#16a34a;color:#fff;border-radius:14px;padding:10px 14px;margin:4px 0 10px;font-size:15px}#botp .fxb b{background:#fff;color:#16a34a;border-radius:8px;padding:2px 8px;font-size:12px;letter-spacing:.5px}#botp .fxb span{font-weight:700;text-transform:capitalize}#botp .fxb i{font-style:normal;opacity:.9;margin-left:auto}#botp .fxm{display:grid;grid-template-columns:44px repeat(7,1fr);gap:4px;align-items:center;margin:4px 0 8px}#botp .fxm b{text-align:center;font-size:12px;color:var(--mut,#777);padding:4px 0;border-radius:8px}#botp .fxm b.on{background:#16a34a;color:#fff}#botp .fxm i{font-style:normal;font-size:11px;color:var(--mut,#777);white-space:nowrap}#botp .fxm i.on{color:#16a34a;font-weight:800}#botp .fxm span{text-align:center;font-size:11px;padding:6px 0;border-radius:8px;background:var(--chip,#eee);color:var(--mut,#999);min-height:28px;box-sizing:border-box}#botp .fxm span.fd{opacity:.4}#botp .fxm span.vg{background:#16a34a!important;color:#fff!important;font-weight:800;font-size:12px;opacity:1;box-shadow:0 0 0 3px rgba(22,163,74,.35)}#botp .fxm span.vg.oc{background:#f59e0b!important;box-shadow:0 0 0 3px rgba(245,158,11,.35)}#botp .vgl{padding:6px 0;cursor:pointer}#botp .vgl:active{opacity:.55}#botp .bc{display:block;background:var(--chip,#f1f3f4);border-radius:16px;padding:14px;margin:10px 0;font-size:14px;line-height:1.45;white-space:pre-wrap;word-break:break-word}#botp .bm{color:var(--mut,#666);font-size:13px;line-height:1.4;margin:8px 2px}#botp .bx{display:block;width:100%;padding:14px;border:0;border-radius:16px;background:var(--fg,#111);color:var(--bg,#fff);font:600 15px system-ui;margin:10px 0}#botp .bx[disabled]{opacity:.5}#botp .bh .bhome{margin-left:auto;flex:none;width:auto;min-width:62px;height:44px;padding:0 12px;background:var(--chip);font-size:14px;font-weight:650;border-radius:12px}#botp .bb{padding-bottom:96px!important}#botp .bc .bx{background:var(--bg,#fff);color:inherit;border:1px solid var(--line,#ddd)}#botp .xr{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 6px}#botp .xr .bm{margin:0}#botp .xr button{flex:none;border:0;border-radius:999px;padding:7px 12px;background:var(--chip,#eee);color:inherit;font:600 13px system-ui}.bs{display:flex;gap:8px;margin:4px 0 8px}#botp .bs button{flex:1;padding:9px 4px;border:0;border-radius:12px;background:var(--chip,#eee);color:inherit;font:600 13px system-ui;white-space:nowrap}#botp .bs button.on{background:var(--fg,#111);color:var(--bg,#fff)}#botp .bv{display:flex;flex-direction:column;align-items:center;gap:10px;margin:44px 0;color:var(--mut,#666);font-size:14px}#botp .bv b{width:56px;height:56px;border-radius:50%;background:var(--chip,#f1f3f4);display:grid;place-items:center;font-size:26px;color:#1e8e3e}";document.head.appendChild(css);
function pad(n){return("0"+n).slice(-2)}
function rC(bd){
 var st=el("div","bm","Compara o Sinapse, a agenda e as planilhas."),btn=el("button","bx","Conferir agora"),list=el("div");
 var jobRun,loadSeq=0;
 async function load(fresh){var my=++loadSeq;list.textContent="";try{var j=await api("/app/pendencias",fresh?{force:1,strict:1}:null);if(my!==loadSeq)return;if(!j.itens.length){var v=el("div","bv");var neutral=el("b",null,"—");neutral.style.color="var(--mut,#666)";v.appendChild(neutral);v.appendChild(el("span",null,BI["/app/pendencias"]&&BI["/app/pendencias"].c?"Nenhuma pendência na cópia de "+bhh(BI["/app/pendencias"].ts)+" · atualize para confirmar":"Nenhuma pendência retornada. Veja o status das rotinas para confirmar a checagem."));list.appendChild(v);return}
  var sel={},cbs=[];j.itens.forEach(function(it){var c=el("label","bc"),cb=document.createElement("input");cbs.push([cb,it.id]);cb.type="checkbox";cb.style.marginRight="8px";cb.onchange=function(){if(cb.checked)sel[it.id]=1;else delete sel[it.id]};c.appendChild(cb);c.appendChild(document.createTextNode(it.id+". ["+it.rot+"] "+it.desc));list.appendChild(c)});
  var all=el("button","bm","Marcar todos");all.style.cssText="background:none;border:0;text-decoration:underline;padding:6px 2px;color:inherit;font:inherit";all.onclick=function(){var on=cbs.some(function(x){return!x[0].checked});cbs.forEach(function(x){x[0].checked=on;if(on)sel[x[1]]=1;else delete sel[x[1]]});all.textContent=on?"Desmarcar todos":"Marcar todos"};list.insertBefore(all,list.firstChild);var ap=el("button","bx","Aplicar selecionados");ap.onclick=async function(){var ids=Object.keys(sel).map(Number);if(!ids.length){st.textContent="Marque ao menos um item.";return}ap.disabled=true;try{var fr=await api("/app/pendencias",{force:1,strict:1});if(!ids.every(function(id){var a1=j.itens.find(function(x){return x.id==id}),b1=fr.itens.find(function(x){return x.id==id});return a1&&b1&&a1.desc===b1.desc})){st.textContent="A lista mudou desde a última atualização. Atualizei a lista; marque de novo.";ap.disabled=false;load();return}await jobRun("aplicar",JSON.stringify({ids:ids}))}catch(e){st.textContent=e.message}ap.disabled=false};list.appendChild(ap)}catch(e){if(my===loadSeq)st.textContent=e.message}}
 btn.onclick=function(){jobRun("conferir")};
 bd.appendChild(btn);bd.appendChild(st);bd.appendChild(list);jobRun=bindJob("pendencias",st,btn,function(){load(true)});load()}
async function rN(bd){
 bd.appendChild(el("div","bm","Avisos que o bot mandou no Telegram, do mais novo para o mais antigo."));
 try{var j=await api("/app/novidades");if(!j.itens.length)bd.appendChild(el("div","bm","Nenhum aviso guardado ainda. Os próximos aparecem aqui."));
  j.itens.forEach(function(it){var d=new Date(it.t*1000),c=el("div","bc",it.x);c.insertBefore(el("div","bm",pad(d.getDate())+"/"+pad(d.getMonth()+1)+" "+pad(d.getHours())+":"+pad(d.getMinutes())),c.firstChild);bd.appendChild(c)})}catch(e){bd.appendChild(el("div","bm",e.message))}}
function rF(bd){
 var st=el("div","bm","Lê a sua Escala Fixa no Sinapse e mostra o que mudaria na aba Editável. Nada é gravado antes de você confirmar."),btn=el("button","bx","Ler a Escala fixa do Sinapse"),out=el("div");
 function show(d){var record=jobRecord("fixa");out.textContent="";
  if(!record||!Number.isFinite(record.startedAt)||record.startedAt>Date.now()||Date.now()-record.startedAt>3600000){out.appendChild(el("div","bm","Resultado antigo ou sem data. Consulte a Escala Fixa novamente."));return}
  if(!d||!Array.isArray(d.semanas)||d.semanas.length!==4||!d.semanas.every(function(w){return w&&["mt","n"].every(function(t){return Array.isArray(w[t])&&w[t].length===7&&w[t].every(function(v){return ["","HC","SC","BP","L"].includes(v)})})})){out.appendChild(el("div","bc","Escala Fixa incompleta ou inválida. Nenhuma edição disponível."));return}
  var cur=ve.ori||[],expected=JSON.stringify(cur),origin=FXSel(),nova=[],difs=[],dias=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
  d.semanas.forEach(function(w,i){var o={mt:[],n:[]};["mt","n"].forEach(function(r){for(var k=0;k<7;k++){var antes=(cur[i]&&cur[i][r]&&cur[i][r][k])||"",novo=w[r][k]||(antes==="L"?"L":"");o[r].push(novo);if(novo!==antes)difs.push("Sem "+(i+1)+" "+dias[k]+(r==="n"?" noite":" dia")+": "+(antes||"vazio")+" → "+(novo||"vazio"))}});nova.push(o)});
  out.textContent="";out.appendChild(el("div","bm","Consulta iniciada em "+new Date(record.startedAt).toLocaleString("pt-BR")));var fora=Object.keys(d.fora||{});
  if(fora.length)out.appendChild(el("div","bm","Ignorados (sem código no app): "+fora.map(function(k){return k+" ("+d.fora[k]+")"}).join(", ")));
  if(!difs.length){out.appendChild(el("div","bc","A aba Editável já está igual ao Sinapse."));return}
  out.appendChild(el("div","bc",difs.length+" alteração(ões):\n"+difs.slice(0,25).join("\n")+(difs.length>25?"\n…":"")));
  var ap=el("button","bx","Aplicar na aba Editável e gravar na planilha");ap.onclick=function(){if(!FXGuard())return;
   if(FXSel()!==origin||JSON.stringify(ve.ori)!==expected||Date.now()-record.startedAt>3600000){wm("Planilha, dados ou validade da consulta mudaram. Consulte novamente.",1);return}
   if(!confirm("Importar para Editável em "+FXTitle(FXSel())+"?"))return;ve.ori=nova;ge.ori=!0;ye();P.classList.remove("on");se("fx");wm("Importação pronta para gravar em "+FXTitle(FXSel()))};out.appendChild(ap)}
 bd.appendChild(btn);bd.appendChild(st);bd.appendChild(out);
 var jobRun=bindJob("fixa",st,btn,function(j){if(j.estado==="ok"&&j.dados)show(j.dados)});
 btn.onclick=function(){out.textContent="";jobRun("fixa")}}
// A conferência é feita no Termux; abrir a tela apenas consulta /app/saude.
var dailyCard=null,botHealthFlight=null;
var routineCard=null;
function routineStamp(t){
 if(!Number.isSafeInteger(t)||t<=0)return "Não registrado";
 var d=new Date(t*1000);if(!Number.isFinite(d.getTime()))return "Não registrado";
 return pad(d.getDate())+"/"+pad(d.getMonth()+1)+"/"+d.getFullYear()+" às "+pad(d.getHours())+":"+pad(d.getMinutes());
}
function routineDuration(t){
 if(!Number.isSafeInteger(t)||t<0||t>86400)return "Não registrada";
 var h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;
 return (h?h+"h ":"")+(m?m+"min ":"")+s+"s";
}
function routineResult(x){
 var code=Number.isSafeInteger(x.codigo)&&x.codigo>=0&&x.codigo<=255?" (código "+x.codigo+")":"";
 switch(x.estado){
  case "codigo_zero":return ["Sem erro sinalizado pelo comando (código 0)","hol-neutral"];
  case "concluida":return ["✓ Checagem concluída", "hol-good"];
  case "sem_confirmacao":return ["Conclusão da checagem não confirmada", "hol-neutral"];
  case "erro":return ["⚠ Erro"+code,"hol-bad"];
  case "tempo_limite":return ["⚠ Tempo limite/interrupção"+code,"hol-bad"];
  case "nao_executada":return ["Sem execução confirmada"+code,"hol-neutral"];
  case "ignorada":return ["Checagem pulada","hol-neutral"];
  case "incompleta":return ["⚠ Checagem incompleta","hol-bad"];
  default:return ["Sem registro de término","hol-neutral"];
 }
}
function routineHealthPaint(health){
 var card=routineCard;if(!card||!card.root.isConnected)return;
 var data=health&&health.rotinas;
 card.out.textContent="";
 if(!data||data.versao!==1||!Array.isArray(data.itens)){
  card.st.textContent=health?"Esta versão do servidor ainda não fornece os registros das rotinas.":"Não foi possível consultar os registros agora.";return;
 }
 if(data.cron!=="ok"){
  card.st.textContent="Não foi possível ler os agendamentos ativos. Nenhuma conclusão presumida.";return;
 }
 card.st.textContent="Registro lido: "+routineStamp(data.verificado)+" · "+data.itens.length+" rotina(s) do agendador";
 if(!data.itens.length){card.out.appendChild(el("div","bm","Nenhuma rotina reconhecida no agendador atual."));return}
 data.itens.slice(0,100).forEach(function(x){
  if(!x||typeof x.nome!=="string"||!x.nome||x.nome.length>64)return;
  var row=el("div","hol-check"),r=routineResult(x);
  row.appendChild(el("strong",null,x.nome));row.appendChild(el("div",r[1],r[0]));
  row.appendChild(el("div","bm",(x.estado==="nao_executada"?"Última tentativa: ":"Último término: ")+routineStamp(x.fim)));
  row.appendChild(el("div","bm","Duração: "+routineDuration(x.duracao_s)));card.out.appendChild(row);
 });
}
function routineHealthMount(bd){
 var root=el("section","bc"),st=el("div","bm","Consultando registros…"),out=el("div"),btn=el("button","bx","↻ Atualizar registros");
 root.setAttribute("aria-label","Estado das rotinas agendadas");st.setAttribute("role","status");
 root.appendChild(el("strong",null,"Rotinas do bot"));
 root.appendChild(el("div","bm","Só lê os registros locais; não aciona nenhuma rotina. Código 0 indica que o comando terminou sem erro sinalizado, não que todas as fontes foram conferidas. Duração desde o início do comando, sem espera da fila."));
 root.appendChild(st);root.appendChild(out);root.appendChild(btn);bd.appendChild(root);routineCard={root:root,st:st,out:out};
 btn.onclick=function(){btn.disabled=true;st.textContent="Consultando registros…";botHealthRequest().catch(function(){}).finally(function(){btn.disabled=false})};
 return botHealthRequest().catch(function(){});
}

function dailyCheckStamp(raw){
 if(typeof raw!=="string"||
  !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(raw)||
  !Number.isFinite(new Date(raw).getTime()))return null;
 return {day:raw.slice(0,10),text:raw.slice(0,10).split("-").reverse().join("/")+" às "+raw.slice(11,16)};
}
function dailyCheckDeviceDay(now,zone){
 var offset=/^(?:UTC)?([+-])(\d{2})(?::?(\d{2}))?$/.exec(zone);
 if(offset&&Number(offset[2])<=14&&Number(offset[3]||0)<60){
  var delta=(60*Number(offset[2])+Number(offset[3]||0))*(offset[1]==="-"?-60000:60000);
  return new Date(now.getTime()+delta).toISOString().slice(0,10);
 }
 if(typeof zone!=="string"||!zone)return null;
 try{
  var pieces={};
  new Intl.DateTimeFormat("pt-BR",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"})
   .formatToParts(now).forEach(function(part){pieces[part.type]=part.value});
  return pieces.year+"-"+pieces.month+"-"+pieces.day;
 }catch(e){return null}
}
function dailyCheckUnknown(){
 return {schedule:"Prevista às 17h10 · horário do Termux",status:"Não foi possível consultar o status agora.",
  last:"Última conclusão: não disponível."};
}
function dailyCheckDisplay(health,now){
 var result=dailyCheckUnknown();
 if(!health||typeof health!=="object")return result;
 if(!Object.prototype.hasOwnProperty.call(health,"checagem_diaria")){
  // O servidor antigo responde à consulta de saúde, mas não envia o registro.
  if(health.processos&&typeof health.processos==="object")
   result.status="Este servidor ainda não informa o status da checagem diária.";
  return result;
 }
 var data=health.checagem_diaria;
 if(!data||typeof data!=="object")return result;
 var hour=typeof data.hora==="string"&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(data.hora)?data.hora.replace(":","h"):"17h10";
 var zone=data.fuso==="America/Sao_Paulo"?"horário de São Paulo":"horário do Termux";
 result.schedule="Prevista todos os dias às "+hour+" · "+zone;
 var last=dailyCheckStamp(data.ultima_conclusao);
 if(last)result.last="Última conclusão registrada: "+last.text+".";
 else if(data.ultima_conclusao===null&&data.estado!=="indisponivel")result.last="Nenhuma conclusão registrada.";
 if(typeof data.data_ref!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(data.data_ref))return result;
 var today=dailyCheckDeviceDay(now||new Date(),data.fuso);
 if(today&&data.data_ref!==today){
  var date=data.data_ref.split("-").reverse().join("/");
  result.status="Sem confirmação para hoje. Data informada pelo servidor: "+date+".";
  return result;
 }
 switch(data.estado){
  case "indisponivel":result.status="Sem registro da checagem de hoje.";break;
  case "pendente":result.status="Ainda não há conclusão registrada para hoje.";break;
  case "concluida":
   result.status=last&&last.day===data.data_ref?
    "A checagem de hoje foi concluída.":"A conclusão de hoje não pôde ser confirmada.";
   break;
  case "erro":result.status="A checagem de hoje terminou com erro.";break;
  case "ignorada":result.status="A checagem de hoje foi pulada.";break;
  case "incompleta":result.status="A checagem de hoje ficou incompleta.";break;
 }
 return result;
}
function dailyCheckPaint(result){
 var card=dailyCard;
 if(!card||!card.root.isConnected)return;
 if(card.schedule.textContent!==result.schedule)card.schedule.textContent=result.schedule;
 if(card.status.textContent!==result.status)card.status.textContent=result.status;
 if(card.last.textContent!==result.last)card.last.textContent=result.last;
}
function botHealthScope(){
 try{var c=botCred();return [c.base,c.key,c.dev]}catch(e){return [null,null,null]}
}
function botHealthSame(a,b){return a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2]}
function botHealthRequest(){
 var scope=botHealthScope(), flight=botHealthFlight;
 if(flight&&botHealthSame(flight.scope,scope))return flight.promise;
 flight={scope:scope};
 flight.promise=jobRequest("/app/saude").then(function(data){
  if(botHealthFlight===flight){
   var vigente=navigator.onLine!==false&&botHealthSame(scope,botHealthScope());
   dailyCheckPaint(vigente?dailyCheckDisplay(data):dailyCheckUnknown());routineHealthPaint(vigente?data:null);
  }
  return data;
 }).catch(function(e){
  if(botHealthFlight===flight){dailyCheckPaint(dailyCheckUnknown());routineHealthPaint(null)}
  throw e;
 }).finally(function(){if(botHealthFlight===flight)botHealthFlight=null});
 botHealthFlight=flight;
 return flight.promise;
}
function dailyCheckMount(bd){
 var root=el("section","bc");
 root.setAttribute("aria-label","Conferência automática programada");
 var title=el("strong",null,"Conferência automática");
 var schedule=el("div","bm","Prevista às 17h10 · horário do Termux");
 var status=el("div",null,"Consultando o status…");
 status.setAttribute("role","status");
 var last=el("div","bm","");
 root.appendChild(title);root.appendChild(schedule);root.appendChild(status);root.appendChild(last);
 bd.appendChild(root);dailyCard={root:root,schedule:schedule,status:status,last:last};
 return botHealthRequest().catch(function(){});
}
window.addEventListener("offline",function(){
 botHealthFlight=null;
 dailyCheckPaint(dailyCheckUnknown());routineHealthPaint(null);
});
window.addEventListener("online",function(){
 if(dailyCard&&P&&P.classList.contains("on"))botHealthRequest().catch(function(){});
});
async function rS(bd){var c=el("div","bc","Status do bot: carregando…");bd.appendChild(c);try{var s=await botHealthRequest();var ok=function(v){return v===true?"✓":v===false?"✗ parado":"?"};var d=function(t){if(!t)return"—";var x=new Date(t*1000);return pad(x.getDate())+"/"+pad(x.getMonth()+1)+" "+pad(x.getHours())+":"+pad(x.getMinutes())};var p=s.processos||{},a=s.arquivos||{};c.textContent="Status do bot\nEspaço livre: "+(s.livre_mb!=null?(s.livre_mb/1024).toFixed(1)+" GB de "+Math.round(s.total_mb/1024)+" GB":"?")+"\nBot: "+ok(p.bot)+" · Servidor: "+ok(p.servidor)+" · Túnel: "+ok(p.tunel)+"\nServidor ligado desde "+d(s.inicio_servidor)+"\nÚltimo aviso guardado: "+d(a["novidades.jsonl"]);var rw=el("div");rw.style.cssText="display:flex;gap:8px;margin-top:8px";[["Reenviar link","link"],["Limpar espaço","limpar"],["Reiniciar bot","reiniciar"]].forEach(function(x){var b=el("button","bx",x[0]);b.style.cssText="padding:9px 4px;font-size:13px;margin:0;flex:1";b.onclick=async function(){if(x[1]==="reiniciar"&&!confirm("Reiniciar o bot? Ele volta em alguns segundos."))return;try{await api("/app/acao/"+x[1],{method:"POST"});wm(x[1]==="link"?"Link enviado ao Telegram.":x[1]==="limpar"?"Limpando: o resultado chega no Telegram.":"Reiniciando, volta em alguns segundos.")}catch(e){wm(e.message,1)}};rw.appendChild(b)});bd.appendChild(rw)}catch(e){c.textContent="Saúde do bot: "+e.message}}
function rT(bd){rS(bd);routineHealthMount(bd);var b=el("button","bx","Testar conexão"),out=el("div","bc",""),L=[];out.hidden=true;bd.appendChild(b);bd.appendChild(out);
 b.onclick=async function(){if(b.disabled)return;b.disabled=true;out.hidden=false;out.textContent="Testando conexão…";L=[];try{
 function add(x){L.push(x);out.textContent=L.join("\n")}
 var tem=window.__bot_cred.atual();add("chave guardada: "+(tem&&tem.key?"sim":"NÃO"));add("página: "+location.protocol+"//"+location.host);
 for(var nm of ["loopback-network","local-network-access"]){try{var q=await navigator.permissions.query({name:nm});add("permissão "+nm+": "+q.state)}catch(e){add("permissão "+nm+": indisponível")}}
 try{await fetch(API+"/ping",{mode:"no-cors",redirect:"error"});add("1) acesso simples ao servidor: OK")}catch(e){add("1) acesso simples: FALHOU ("+e.name+": "+e.message+")")}
 try{var c=botCred(),r=await fetch(API+"/ping",{headers:c.key?{"X-Key":c.key,"X-Dev":c.dev}:{"X-Key":"x"},redirect:"error"});add("2) com chave (CORS): HTTP "+r.status)}catch(e){add("2) com chave (CORS): FALHOU ("+e.name+": "+e.message+")")}
 try{await fetch(API+"/ping",{mode:"no-cors",targetAddressSpace:"loopback",redirect:"error"});add("3) com targetAddressSpace: OK")}catch(e){add("3) targetAddressSpace: FALHOU ("+e.name+")")}
 try{await fetch("http://localhost:8765/ping",{mode:"no-cors",redirect:"error"});add("4) endereço localhost: OK")}catch(e){add("4) endereço localhost: FALHOU ("+e.name+")")}
 add("fim do teste")}finally{b.disabled=false}}}
async function rA(bd){
 bd.appendChild(el("div","bm","Aparelhos autorizados. Um aparelho novo precisa de um código enviado ao seu Telegram. Remover bloqueia o acesso pelo bot."));
 var out=el("div");bd.appendChild(out);
 var tk=el("button","bx","Trocar a chave (desconecta TODOS)");tk.style.cssText="margin-top:18px;background:#c62828;color:#fff";tk.onclick=async function(){if(!confirm("Trocar a chave desconecta todos os aparelhos, inclusive este. Os links novos chegam no Telegram. Continuar?"))return;if(!confirm("Tem certeza? Cada celular vai precisar abrir o link novo."))return;try{var c=botCred();await api("/app/trocar-chave",{method:"POST"});if(botVale(c)){holClearHistory();localStorage.removeItem("bk")}P.classList.remove("on");wm("Chave trocada. Abra o link novo do Telegram em cada celular.",1)}catch(e){wm(e.message,1)}};bd.appendChild(tk);
 function bt(txt,fn){var b=el("button","bx",txt);b.style.cssText="padding:9px;font-size:14px;margin:0;flex:1";b.onclick=fn;return b}
 async function post(o){await api("/app/aparelhos",{method:"POST",body:JSON.stringify(o)})}
 function aprovar(){
  out.textContent="";var c=el("div","bc","");out.appendChild(c);
  var titulo=el("div",null,"Autorizar este aparelho");titulo.style.fontWeight="700";c.appendChild(titulo);
  c.appendChild(el("div","bm","Solicite o código e confira a mensagem do seu bot no Telegram. Só você deve digitá-lo aqui."));
  var aviso=el("div","bm","");var pedir=el("button","bx","Solicitar código no Telegram");
  var entrada=el("input");entrada.type="text";entrada.inputMode="numeric";entrada.autocomplete="one-time-code";entrada.maxLength=8;entrada.placeholder="Código de 8 dígitos";entrada.setAttribute("aria-label","Código de aprovação");entrada.style.cssText="display:block;width:100%;box-sizing:border-box;padding:12px;margin:10px 0;border:1px solid var(--line,#aaa);border-radius:12px;font-size:18px;background:var(--bg,#fff);color:inherit";
  var confirmar=el("button","bx","Autorizar aparelho");var ocup=0;
  async function enviar(acao){
   if(ocup)return;if(acao==="confirmar"&&!/^\d{8}$/.test(entrada.value.trim())){aviso.textContent="Digite os 8 dígitos recebidos.";return}
   ocup=1;pedir.disabled=confirmar.disabled=true;aviso.textContent=acao==="solicitar"?"Solicitando…":"Validando…";
   try{
    var payload={acao:acao};if(acao==="confirmar")payload.codigo=entrada.value.trim();
    var r=await api("/app/aprovacao-aparelho",{method:"POST",body:JSON.stringify(payload),cache:"no-store"});
    if(r.estado==="aprovado"){entrada.value="";if(window.__googleMode)window.__googleMode(window.__googleMode());wm("Aparelho autorizado.",1);await load()}
    else{aviso.textContent="Confira o Telegram. O código é válido por 10 minutos.";entrada.focus()}
   }catch(e){aviso.textContent=e.message}
   finally{ocup=0;pedir.disabled=confirmar.disabled=false}
  }
  pedir.onclick=function(){enviar("solicitar")};confirmar.onclick=function(){enviar("confirmar")};
  c.appendChild(pedir);c.appendChild(entrada);c.appendChild(confirmar);c.appendChild(aviso)
 }
 async function load(){out.textContent="";try{var j=await api("/app/aparelhos",{force:1,strict:1,cache:"no-store"});tk.style.display="";if(!j.itens.length){out.appendChild(el("div","bm","Nenhum aparelho registrado ainda."));return}
  j.itens.forEach(function(it){var d=new Date(it.visto*1000),c=el("div","bc",""),t1=el("div",null,it.nome+(it.eu?" (este aparelho)":"")+(it.bloqueado?" — REMOVIDO":""));t1.style.fontWeight="700";
   c.appendChild(t1);c.appendChild(el("div","bm",it.tipo+" · "+(it.via==="internet"?"internet":"rede local")+" · visto "+pad(d.getDate())+"/"+pad(d.getMonth()+1)+" "+pad(d.getHours())+":"+pad(d.getMinutes())));
   var r=el("div");r.style.cssText="display:flex;gap:8px;margin-top:6px";
   r.appendChild(bt("Renomear",async function(){var n=prompt("Nome do aparelho",it.nome);if(!n||!n.trim())return;try{var c=botCred();await post({id:it.id,nome:n.trim()});if(it.eu&&botVale(c))localStorage.setItem("dn",n.trim().slice(0,40))}catch(e){wm(e.message,1)}load()}));
   if(it.bloqueado)r.appendChild(bt("Liberar",async function(){try{await post({id:it.id,bloqueado:false})}catch(e){wm(e.message,1)}load()}));
   else if(!it.eu)r.appendChild(bt("Remover",async function(){if(!confirm("Remover "+it.nome+"? Ele perde o acesso pelo bot."))return;try{await post({id:it.id,bloqueado:true})}catch(e){wm(e.message,1)}load()}));
   c.appendChild(r);out.appendChild(c)})}catch(e){if(e.code==="aprovacao_necessaria"){tk.style.display="none";aprovar()}else out.appendChild(el("div","bm",e.message))}}
 load()}
var HJ=null,HJt=0,hojeVisto=0;
async function hojeCarrega(f){if(!localStorage.getItem("bk"))return;if(f||!(HJ&&Date.now()-HJt<300000)){try{HJ=await api("/app/hoje",f?{force:1}:null);HJt=Date.now()}catch(e){HJ=null}}
 var b=P&&P.querySelector('.bt button[data-t="h"]');if(b)b.style.display=(HJ&&HJ.mostrar)?"":"none";
 if(HJ&&HJ.mostrar&&tab==="c"&&!hojeVisto){hojeVisto=1;tab="h";draw()}else if(tab==="h")draw()}
function rH(bd){if(!HJ||!HJ.mostrar){var v=el("div","bv");v.appendChild(el("b",null,"–"));v.appendChild(el("span",null,"Sem escala do HC para hoje"));bd.appendChild(v);return}
 var d=new Date(HJ.gerado*1000);bd.appendChild(el("div","bm","Escala do HC de hoje · atualizada às "+pad(d.getHours())+":"+pad(d.getMinutes())));
 if(HJ.posicao)bd.appendChild(el("div","bc","Você: "+HJ.posicao));
 bd.appendChild(el("div","bc",HJ.texto))}
var XT=0;
var SEM=["dom","seg","ter","qua","qui","sex","sáb"],MES=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
function semana(iso,desc){var X=window.__ymd,old=P.querySelector(".mw");if(old)old.remove();if(!X||!window.__ev)return;
 var dw=new Date(iso+"T12:00:00").getDay(),ini=X.add(iso,-dw),sh=el("div","mw"),hd=el("div","mwh"),cl=el("button",null,"✕");cl.onclick=function(){sh.remove()};
 var fim=X.add(ini,6);hd.appendChild(el("span",null,"Semana de "+(+ini.slice(8))+(ini.slice(5,7)!==fim.slice(5,7)?" "+MES[+ini.slice(5,7)-1]:"")+" a "+(+fim.slice(8))+" "+MES[+fim.slice(5,7)-1]));hd.appendChild(cl);sh.appendChild(hd);
 for(var i=-1;i<8;i++){var dy=X.add(ini,i),row=el("div","mwr"+(dy===iso?" on":"")+(i<0||i>6?" ex":"")),dd=el("div","mwd");dd.appendChild(el("b",null,String(+dy.slice(8))));dd.appendChild(el("span",null,SEM[(i+7)%7]));row.appendChild(dd);
  var cc=el("div","mwc"),evs=[];try{evs=window.__ev(dy)}catch(e){}
  evs.forEach(function(e){var c=window.__chip(e),n=el("i",null,c.t);n.style.background=c.c;cc.appendChild(n)});
  if(dy===iso&&desc){var vg=el("i","vg","＋ Vaga: "+desc);cc.appendChild(vg)}else if(!evs.length)cc.appendChild(el("em",null,"livre"));
  row.appendChild(cc);sh.appendChild(row)}
 P.appendChild(sh)}
function vgCards(cd){var raw=cd.textContent,linhas=raw.split("\n"),X=window.__ymd;cd.textContent="";
 var dica=el("div","bm","Vagas por dia da semana, da mais próxima para a mais distante. S1–S4 = semana do ciclo. Toque num cartão para ver a semana.");dica.style.margin="0 0 8px";cd.appendChild(dica);
 var calBox=el("div","mcal"),tg=el("button","mctg","Ver calendário");calBox.style.display="none";tg.onclick=function(){var a=calBox.style.display==="none";calBox.style.display=a?"":"none";tg.textContent=a?"Ocultar calendário":"Ver calendário"};
 var NOME={0:"Domingo",1:"Segunda",2:"Terça",3:"Quarta",4:"Quinta",5:"Sexta",6:"Sábado"},y0=+X.v.slice(0,4),ents=[],cur=null,sec="",head=[],tail=[],modo=0;
 function isoDe(dd,mm){var iso=y0+"-"+mm+"-"+dd;if(iso<X.add(X.v,-7))iso=(y0+1)+"-"+mm+"-"+dd;return iso}
 function limpa(t){return t.replace(/\s{2}emenda com .*$/,"").replace(/👍/g,"").replace(/\s\?(?=\s|$)/g,"").replace(/\s+/g," ").trim()}
 linhas.forEach(function(l){
  if(/^Descartadas/.test(l))modo=2;
  if(modo===2){tail.push(l);return}
  if(/^(⭐|✅|⚠️)/.test(l)){sec=l;cur=null;return}
  var h=/^▸\s+\S+\s+(\d{2})\/(\d{2})(?:\s+S(\d))?(?:\s+emenda com (.*))?\s*$/.exec(l);
  if(h){cur={iso:isoDe(h[1],h[2]),sem:h[3],em:h[4]||"",sec:sec,ls:[]};ents.push(cur);return}
  if(cur&&/^\s{2}\S/.test(l)){cur.ls.push(l.trim());return}
  if(/^[A-ZÇÃÁÉÍÓÚ]{5,8}$/.test(l))return;
  if(!ents.length&&l.trim())head.push(l)});
 head.forEach(function(l,i){if(i===0)return;var d=el("div","bm",l);d.style.margin="0 0 4px";cd.appendChild(d)});
 var mapa={},ult="",ultwd=-1;
 ents.forEach(function(e){
  if(e.sec!==ult){ult=e.sec;ultwd=-1;var t=el("div","fxd",e.sec.replace(/\s+—.*$/,""));t.style.fontSize="16px";cd.appendChild(t)}
  var wd=new Date(e.iso+"T12:00:00").getDay();
  if(wd!==ultwd){ultwd=wd;var w=el("div","vgw",NOME[wd]);cd.appendChild(w)}
  var r=el("div","fxr"),pl=el("div","fxs");if(e.sem)pl.appendChild(el("span","fxp","S"+e.sem));r.appendChild(pl);
  var mid=el("div","fxt"),desc=[];
  e.ls.forEach(function(l){var em="",p=l.split(/\s{2}emenda com /);if(p[1])em=p[1];var q=p[0].split(" · "),cod=q.shift();
   var ln=el("div","fxl");ln.appendChild(el("b",null,cod));ln.appendChild(el("span",null,q.join(" · ")));mid.appendChild(ln);if(em)mid.appendChild(el("span","fxe","emenda com "+em));desc.push(limpa(l))});
  if(e.em)mid.appendChild(el("span","fxe","emenda com "+e.em));
  r.appendChild(mid);
  var k=Math.round((new Date(e.iso+"T12:00:00")-new Date(X.v+"T12:00:00"))/864e5),dt=el("div","fxn");dt.appendChild(el("b",null,e.iso.slice(8)+"/"+e.iso.slice(5,7)));dt.appendChild(el("span",null,k<=0?"hoje":"em "+k+" d"));r.appendChild(dt);
  var dsc=desc.join("  |  ");(mapa[e.iso]=mapa[e.iso]||[]).push(dsc);
  r.onclick=function(){semana(e.iso,dsc)};cd.appendChild(r)});
 miniCal(calBox,mapa);if(!ents.length)tg.remove();
 if(tail.length){var dd=document.createElement("details");dd.style.marginTop="12px";var sm=document.createElement("summary");sm.textContent="Descartadas";dd.appendChild(sm);var pp=el("div",null,tail.join("\n"));pp.style.whiteSpace="pre-wrap";pp.style.opacity=".7";dd.appendChild(pp);cd.appendChild(dd)}}
function miniCal(box,mapa){var X=window.__ymd,isos=Object.keys(mapa).sort();if(!X||!isos.length)return;
 var ym=isos[0].slice(0,7);if(ym<X.v.slice(0,7))ym=X.v.slice(0,7);var y=+ym.slice(0,4),m=+ym.slice(5,7);
 function p2(n){return(n<10?"0":"")+n}
 function mover(k){m+=k;if(m<1){m=12;y--}if(m>12){m=1;y++}draw()}
 function draw(){box.textContent="";var hd=el("div","mch"),a=el("button",null,"‹"),b=el("button",null,"›");a.onclick=function(){mover(-1)};b.onclick=function(){mover(1)};
  hd.appendChild(a);hd.appendChild(el("b",null,MES[m-1]+" "+y));hd.appendChild(b);box.appendChild(hd);
  var g=el("div","mcg");["D","S","T","Q","Q","S","S"].forEach(function(t){g.appendChild(el("i",null,t))});
  var f=new Date(y,m-1,1).getDay(),n=new Date(y,m,0).getDate(),i;for(i=0;i<f;i++)g.appendChild(el("span",null,""));
  for(i=1;i<=n;i++){(function(d){var iso=y+"-"+p2(m)+"-"+p2(d),evs=[];try{evs=window.__ev(iso)}catch(e){}
   var c=el("span","mcd"+(mapa[iso]?" v":"")+(evs.length?" o":"")+(iso===X.v?" t":""),String(d));
   c.onclick=function(){semana(iso,mapa[iso]?mapa[iso].join("  |  "):"")};g.appendChild(c)})(i)}
  box.appendChild(g);box.appendChild(el("div","bm","Verde = tem vaga · cinza = você já tem algo · toque num dia para ver a semana."))}
 draw()}
function vgDecor(cd){var X=window.__ymd;if(!X)return;if(cd.textContent.indexOf("▸ ")>=0){vgCards(cd);return}var linhas=cd.textContent.split("\n");cd.textContent="";
 var dica=el("div","bm","Toque numa vaga para ver como fica a semana.");dica.style.margin="0 0 8px";cd.appendChild(dica);
 var cur=null,y0=+X.v.slice(0,4),mapa={},calBox=el("div","mcal"),tg=el("button","mctg","Ver calendário");calBox.style.display="none";tg.onclick=function(){var a=calBox.style.display==="none";calBox.style.display=a?"":"none";tg.textContent=a?"Ocultar calendário":"Ver calendário"};
 function isoDe(dd,mm){var iso=y0+"-"+mm+"-"+dd;if(iso<X.add(X.v,-7))iso=(y0+1)+"-"+mm+"-"+dd;return iso}
 function limpa(t){return t.replace(/\s+⚠️.*$/,"").replace(/\s\?(?=\s|$)/g,"").replace(/\s*—\s*emenda:.*$/,"").replace(/\s*\(emenda com .*?\)/,"").replace(/👍|✔Sinapse|✔/g,"").replace(/\s+·\s+\d+ vagas?\s*$/,"").replace(/\s+/g," ").trim()}
 function pre(t,css){var d=el("div",null,t);d.style.whiteSpace="pre-wrap";if(css)d.style.cssText+=css;return d}
 linhas.forEach(function(l){
  var h=/^(?:📅|▸)\s+\S+\s+(\d{2})\/(\d{2})(?:\s.*)?$/.exec(l);
  if(h){cur=isoDe(h[1],h[2]);var hh=pre(l,"font-weight:700;margin-top:8px");try{if(!/\bS[1-4]\b/.test(l)){var FF=window.__fx();hh.appendChild(el("span","sw","  S"+(FF.z(cur)+1)))}}catch(e){}cd.appendChild(hh);return}
  var m=/^•\s+\S+\s+(\d{2})\/(\d{2})\s+(.*)$/.exec(l),iso=null,desc="";
  if(m){iso=isoDe(m[1],m[2]);desc=limpa(m[3])}
  else if(cur&&/^\s{2}\S/.test(l)&&l.indexOf("·")>0){iso=cur;desc=limpa(l)}
  if(!iso){cd.appendChild(pre(l||" ",l?"":"height:8px"));return}
  var r=pre(l);r.className="vgl";if(m){try{var F2=window.__fx();r.appendChild(el("span","sw","  S"+(F2.z(iso)+1)))}catch(e){}}r.onclick=function(){semana(iso,desc)};(mapa[iso]=mapa[iso]||[]).push(desc);cd.appendChild(r)});miniCal(calBox,mapa);if(!Object.keys(mapa).length)tg.remove()}
var DOW={dom:0,seg:1,ter:2,qua:3,qui:4,sex:5,"sáb":6,sab:6};
// O comando --fixas fornece o texto oficial da consulta do Sinapse.
// Não completar quantidade, hospital fixo ou data a partir do calendário local.
function fxNorm(text){return String(text||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}
function fxCategory(line){
 var t=fxNorm(line);
 if(!/escala\s+fixa.*horario\s+vago/.test(t))return null;
 if(/nao\s+tem\s+plantao\s+fixo/.test(t))return "livre";
 if(/ja\s+e\s+fixo.*outro\s+hospital|para\s+trocar/.test(t))return "troca";
 return "desconhecida"
}
function fxOfferLine(line){
 var parts=line.trim().replace(/^•\s*/,"").split(/\s*·\s*/),first=parts.shift()||"";
 var m=/^(Dom(?:ingo)?|Seg(?:unda)?|Ter(?:[çc]a)?|Qua(?:rta)?|Qui(?:nta)?|Sex(?:ta)?|S[aá]b(?:ado)?)\s+(MT|M|T|N|diurno|manh[ãa]|tarde|noturno)\b(?:\s+(.*))?$/i.exec(first);
 if(!m)return null;
 var c=m[2].toUpperCase().replace("DIURNO","MT").replace(/MANH[ÃA]/,"M").replace("TARDE","T").replace("NOTURNO","N");
 var dw=DOW[fxNorm(m[1]).slice(0,3)];
 if(dw===undefined)return null;
 var row={dw:dw,c:c,turno:m[2].toUpperCase()+(m[3]?" "+m[3]:""),sems:[],loc:null,qtd:null,proxima:null,semProxima:null,fixo:null,prazo:null,extras:[],raw:line};
 if(parts.length&&!/^(?:Sem(?:anas)?\b|\d+\s+vaga|pr[oó]x|prazo\b|voc[eê]\s+[eé]\s+fixo)/i.test(parts[0]))row.loc=parts.shift().trim()||null;
 parts.forEach(function(p){
  var w=/^Sem(?:anas)?\s+([1-4](?:\s*,\s*[1-4])*)\s*$/i.exec(p);
  if(w){row.sems=Array.from(new Set(w[1].split(",").map(Number)));return}
  var q=/^(\d+)\s+vaga(?:\(s\)|s)?\s*$/i.exec(p);
  if(q&&Number.isSafeInteger(Number(q[1]))){row.qtd=Number(q[1]);return}
  var n=/^pr[oó]x(?:\.|ima)?\s+(\d{2}\/\d{2}(?:\/\d{4})?)(?:\s*\(S([1-4])\))?\s*$/i.exec(p);
  if(n){var bits=n[1].split("/").map(Number);if(bits[0]>=1&&bits[0]<=31&&bits[1]>=1&&bits[1]<=12){row.proxima=n[1];row.semProxima=n[2]?Number(n[2]):null;return}}
  var f=/^voc[eê]\s+[eé]\s+fixo\s+(?:no|na|em)\s+(.+?)\s+nesse\s+hor[aá]rio\s*$/i.exec(p);
  if(f){row.fixo=f[1];return}
  var z=/^prazo\s+([\d/]+)\s*$/i.exec(p);if(z){row.prazo=z[1];return}
  if(p.trim())row.extras.push(p.trim())
 });
 // Linha antiga que não contém as semanas separadas por pontos permanece visível,
 // mas não é apresentada como ficha completa de uma categoria desconhecida.
 if(!row.sems.length&&!row.loc&&!row.qtd&&!row.proxima)return null;
 return row
}
function fxParseOffers(raw){
 var sections=[],current=null,ignored=[];
 function add(kind,heading){current={kind:kind,heading:heading||"",meta:[],rows:[],unknown:[]};sections.push(current);return current}
 String(raw||"").split(/\r?\n/).forEach(function(line){
  if(!line.trim())return;
  var kind=fxCategory(line);
  if(kind){add(kind,line);return}
  var offer=fxOfferLine(line);
  if(offer){if(!current)add("desconhecida");current.rows.push(offer);return}
  if(/^\s*(?:Domingo|Segunda(?:-feira)?|Ter[cç]a(?:-feira)?|Quarta(?:-feira)?|Quinta(?:-feira)?|Sexta(?:-feira)?|S[aá]bado)\s*$/i.test(line))return;
  if(current){if(/^Semanas do ciclo:|^Por dia da semana,/i.test(line))current.meta.push(line);else current.unknown.push(line)}
  else ignored.push(line)
 });
 return {sections:sections,unknown:ignored}
}
function fxQty(n){return n===null?"Quantidade não informada":n+" vaga"+(n===1?"":"s")}
function fxDecor(cd){
 var raw=cd.textContent,parsed=fxParseOffers(raw),NOME=["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];
 if(!parsed.sections.some(function(s){return s.rows.length}))return;
 cd.textContent="";
 cd.appendChild(el("div","bm","Vagas da escala fixa do Sinapse (recorrentes). Datas e quantidades vêm da consulta; S1–S4 são as semanas do ciclo."));
 var labels={livre:"Horários sem plantão fixo",troca:"Troca de plantão fixo",desconhecida:"Categoria não informada"};
 parsed.sections.forEach(function(sec){
  if(!sec.rows.length&&sec.kind==="desconhecida"&&!sec.unknown.length)return;
  var cap=el("div","fxd",labels[sec.kind]);cap.style.fontSize="16px";cd.appendChild(cap);
  if(sec.rows.length&&sec.rows.every(function(e){return e.qtd!==null}))cd.appendChild(el("div","bm",fxQty(sec.rows.reduce(function(n,e){return n+e.qtd},0))+" em "+sec.rows.length+" grupo"+(sec.rows.length===1?"":"s")));
  sec.meta.filter(function(l){return /^Semanas do ciclo:/i.test(l)}).forEach(function(l){cd.appendChild(el("div","bm",l))});
  var last=-1;
  sec.rows.forEach(function(e){
   if(e.dw!==last){cd.appendChild(el("div","vgw",NOME[e.dw]));last=e.dw}
   var r=el("button","fxr fixed-offer");r.type="button";r.style.cssText="width:100%;box-sizing:border-box;border:0;color:inherit;font:inherit;text-align:left;";
   var mid=el("div","fxt");mid.style.cssText="min-width:0;overflow-wrap:anywhere";
   mid.appendChild(el("b",null,e.loc||"Hospital não informado"));
   mid.appendChild(el("span",null,e.turno));
   var pl=el("div","fxs");pl.style.cssText="flex-wrap:wrap;min-width:0;margin-top:4px";
   if(e.sems.length)e.sems.forEach(function(n){pl.appendChild(el("span","fxp","S"+n))});else pl.appendChild(el("span",null,"Semanas não informadas"));
   mid.appendChild(pl);
   if(sec.kind==="troca"||e.fixo)mid.appendChild(el("span","fxe",e.fixo?"Fixo atual: "+e.fixo:"Fixo atual não informado"));
   e.extras.forEach(function(t){mid.appendChild(el("span",null,t))});
   r.appendChild(mid);
   var dt=el("div","fxn");dt.style.flexShrink="0";dt.style.maxWidth="42%";
   dt.appendChild(el("b",null,fxQty(e.qtd)));
   dt.appendChild(el("span",null,e.proxima?"Próx. "+e.proxima+(e.semProxima?" (S"+e.semProxima+")":""):"Próxima data não informada"));
   if(e.prazo)dt.appendChild(el("span",null,"Prazo "+e.prazo));
   r.appendChild(dt);
   r.onclick=function(){fixaPanel(e.dw,e.c,e.sems,{kind:sec.kind,offer:e})};
   cd.appendChild(r)
  });
  sec.unknown.forEach(function(l){var d=el("div","bm",l);d.style.whiteSpace="pre-wrap";cd.appendChild(d)})
 });
 if(parsed.unknown.length){var q=el("div","bm",parsed.unknown.join("\n"));q.style.whiteSpace="pre-wrap";cd.appendChild(q)}
 var dd=document.createElement("details");dd.style.marginTop="12px";dd.appendChild(el("summary",null,"Texto original do bot"));var pp=el("div",null,raw);pp.style.whiteSpace="pre-wrap";dd.appendChild(pp);cd.appendChild(dd)
}
function fixaPanel(dw,cod,sems,desc){var F=window.__fx&&window.__fx(),old=P.querySelector(".mw");if(old)old.remove();if(!F)return;
 var NOME=["domingo","segunda","terça","quarta","quinta","sexta","sábado"],TUR={MT:"MT 7–19",M:"M 7–13",T:"T 13–19",N:"N 19–7"};
 var sh=el("div","mw"),hd=el("div","mwh"),cl=el("button",null,"✕");cl.onclick=function(){sh.remove()};
 hd.appendChild(el("span",null,"Escala fixa"));hd.appendChild(cl);sh.appendChild(hd);
 var offer=desc&&desc.offer,kind=desc&&desc.kind;
 var ban=el("div","fxb");ban.appendChild(el("b",null,kind==="troca"?"TROCA DE FIXO":kind==="livre"?"VAGA FIXA SEM PLANTÃO":"VAGA FIXA"));
 ban.appendChild(el("span",null,NOME[dw]+" · "+(offer?offer.turno:TUR[cod]||cod)));
 ban.appendChild(el("i",null,sems.length?"Semanas "+sems.join(", "):"Semanas não informadas"));sh.appendChild(ban);
 if(offer){var info=[offer.loc||"Hospital não informado",fxQty(offer.qtd),offer.proxima?"Próx. "+offer.proxima+(offer.semProxima?" (S"+offer.semProxima+")":""):"Próxima data não informada"];if(kind==="troca"||offer.fixo)info.push(offer.fixo?"Fixo atual: "+offer.fixo:"Fixo atual não informado");sh.appendChild(el("div","bc",info.join(" · ")))}
 sh.appendChild(el("div","bm","Referência da escala salva no app; pode divergir da consulta do Sinapse."));
 var hoje=F.z(F.v);
 var g=el("div","fxm");g.appendChild(el("i",null,""));["D","S","T","Q","Q","S","S"].forEach(function(t,i){g.appendChild(el("b",i===dw?"on":"",t))});
 var noite=(cod==="N");
 F.ve.sin.forEach(function(w,wi){var alvo=sems.indexOf(wi+1)>=0;[["mt","☀︎"],["n","☾"]].forEach(function(k){
  var linhaAlvo=alvo&&(k[0]==="n")===noite;
  var lb=el("i",linhaAlvo?"on":null,(k[0]==="mt"?"S"+(wi+1)+(wi===hoje?"•":"")+" ":"")+k[1]);g.appendChild(lb);
  w[k[0]].forEach(function(c,di){var x=el("span",null,c==="L"?"livre":c||"·");
   if(c&&c!=="L"&&F.fe[c]){x.style.background=F.fe[c];x.style.color="#fff"}
   if(di===dw&&linhaAlvo){x.className="vg"+(c&&c!=="L"?" oc":"");x.textContent=(c&&c!=="L")?c:"horário"}
   else{x.className="fd"}
   g.appendChild(x)})})});
 sh.appendChild(g);
 sh.appendChild(el("div","bm","☀︎ = dia (MT, M, T) · ☾ = noite (N) · • = semana de hoje no ciclo. Destaques indicam os horários do grupo acima, não confirmação de disponibilidade."));
 P.appendChild(sh)}
// Textos já consultados, compartilhados só ao abrir o Bot. Não dispara fontes.
var BTextKeys=["vagas","fichas_mes","fichas_sc","fichas_hc","fichas_bp","lembretes","ferias","fixas","passagens","holerite","salario"];
var BTextFlight=null,BTextAt=0,BTextWatch={},BClinicalMemory=Object.create(null);
function bxIsClinical(key){return /^fichas_(mes|sc|hc|bp)$/.test(key)}
function bxClearClinical(){BClinicalMemory=Object.create(null);BTextKeys.filter(bxIsClinical).forEach(function(k){delete BTextWatch[k];try{localStorage.removeItem("bx_"+k)}catch(e){}})}
window.__botClearClinical=bxClearClinical;
bxClearClinical();
function bxLocal(key){if(bxIsClinical(key))return BClinicalMemory[key]||null;try{var r=JSON.parse(localStorage.getItem("bx_"+key)||"null");return r&&typeof r.txt==="string"&&r.txt.length>0&&Number.isInteger(r.ts)?r:null}catch(e){return null}}
function bxSave(key,r){
 if(!BTextKeys.includes(key)||!r||typeof r.txt!=="string"||!r.txt||!Number.isInteger(r.ts)||r.ts>Date.now()/1000+300)return;
 var old=bxLocal(key);if(old&&old.ts>r.ts)return;
 var origem=r.origem==="bot"?"bot":"aparelho",chars=Array.from(r.txt),cut=chars.length>8000;
 var val=cut?chars.slice(0,8000).join(""):r.txt;
 var item={txt:val,ts:r.ts,origem:origem,truncated:cut||r.truncated===true};if(bxIsClinical(key)){BClinicalMemory[key]=item;return}
 try{localStorage.setItem("bx_"+key,JSON.stringify(item))}catch(e){}
}
async function bxScope(c){
 c=c||botCred();var key=c.key;if(!key||!window.crypto||!crypto.subtle)throw Error("Cópia do bot indisponível.");
 var buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key));
 if(!botVale(c))throw botMudou();
 var id=Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,"0")).join("");
 var previous=localStorage.getItem("bx_owner");
 if(previous&&previous!==id){bxClearClinical();BTextKeys.forEach(k=>localStorage.removeItem("bx_"+k));BTextAt=0}
 localStorage.setItem("bx_owner",id);
 return id
}
function bxApply(data){
 if(!data||data.versao!==1||!data.itens||typeof data.itens!=="object")throw Error("Servidor ainda não oferece cópias compartilhadas.");
 BTextKeys.filter(function(k){return !bxIsClinical(k)}).forEach(function(k){bxSave(k,data.itens[k])})
}
function bxNotify(){Object.keys(BTextWatch).forEach(k=>{try{BTextWatch[k]()}catch(e){}})}
async function bxSync(force){
 if(!navigator.onLine)return;
 var c=botCred(),id=await bxScope(c);
 if(BTextFlight&&BTextFlight.id===id)return BTextFlight.promise;
 if(!force&&Date.now()-BTextAt<20000)return;
 var flight={id:id};
 function vigente(){return botVale(c)&&localStorage.getItem("bx_owner")===id}
 flight.promise=(async function(){
  try{
   var j=await api("/app/textos-cache",{force:1,strict:1,cache:"no-store"});
   if(!vigente())return;
   if(!j||j.versao!==1||!j.itens)throw Error("Cópia central indisponível.");
   var pend={},agora=Math.floor(Date.now()/1000);
   BTextKeys.filter(function(k){return !bxIsClinical(k)}).forEach(function(k){
    var local=bxLocal(k),remoto=j.itens[k];
    if(local&&!local.truncated&&Array.from(local.txt).length<=8000&&local.ts>=agora-14*86400&&local.ts<=agora+300&&
      (!remoto||remoto.origem==="aparelho"&&local.ts>remoto.ts))
      pend[k]={txt:local.txt,ts:local.ts}
   });
   // Só completa lacunas da cópia central com textos locais; servidor marca a procedência.
   if(Object.keys(pend).length){
    try{var compartilhado=await api("/app/textos-cache",{method:"POST",body:JSON.stringify({itens:pend}),cache:"no-store"});if(vigente())j=compartilhado}catch(e){}
   }
   if(vigente()){bxApply(j);BTextAt=Date.now();bxNotify()}
  }finally{if(BTextFlight===flight)BTextFlight=null}
 })();BTextFlight=flight;return flight.promise
}
function rX(bd,key,filtro){
 var my=XT,row=el("div","xr"),st=el("div","bm","Buscando cópia…"),rf=el("button",null,"↻ Atualizar fonte"),out=el("div"),run=0,have=0,shown="",busy=false;
 row.appendChild(st);row.appendChild(rf);bd.appendChild(row);bd.appendChild(out);
 function ativo(){return my===XT&&out.isConnected}
 function hh(ts){return bhh(ts*1000)}
 function render(){
  if(!ativo()||busy)return;
  var r=bxLocal(key);
  if(r){if(have!==r.ts||shown!==r.txt||!out.children.length){shown=r.txt;out.textContent="";var cd=el("div","bc",filtro?filtro(r.txt):r.txt);out.appendChild(cd);if(key==="vagas"||key==="ferias")vgDecor(cd);else if(key==="fixas")fxDecor(cd);have=r.ts}
   st.textContent=(r.origem==="bot"?"Cópia do bot":r.origem==="aparelho"?"Cópia de aparelho":"Cópia local")+" · "+hh(r.ts)+(navigator.onLine?"":" · offline")+(r.truncated?" · texto longo, cortado":"");
  }else st.textContent="Sem cópia salva. Atualize a fonte uma vez."
 }
 BTextWatch[key]=render;
 async function go(n,force){
  if(!ativo())return;
  var ix=++run,scope=localStorage.getItem("bx_owner"),c=window.__bot_cred.atual();
  busy=true;rf.disabled=true;st.textContent="Consultando a fonte…";
  try{
   var j=await api("/app/texto/"+key+(force?"?f=1":"?cache=1"),{cache:"no-store"});
   if(ix!==run||!ativo()||scope!==localStorage.getItem("bx_owner")||!botVale(c))return;
   if(j&&j.txt)bxSave(key,Object.assign({origem:"bot"},j));
   if(j&&j.rodando&&n<50){setTimeout(function(){go(n+1,false)},4000);return}
   busy=false;rf.disabled=false;render();
   if(j&&j.erro)st.textContent=(have?"Cópia mantida · ":"")+j.erro;
   else if(j&&j.rodando)st.textContent="Consulta ainda em andamento; veja a cópia mais tarde."
   BTextAt=0;
  }catch(e){if(ativo()&&ix===run){busy=false;rf.disabled=false;render();st.textContent=(have?"Cópia mantida · ":"")+e.message}}
 }
 rf.onclick=async function(){try{await bxScope();if(ativo())go(0,true)}catch(e){st.textContent=e.message}};
 bxScope().then(async function(){if(!ativo())return;render();
 if(bxIsClinical(key)){if(!navigator.onLine||bxLocal(key))return;var c=botCred();
  try{var cache=await api("/app/textos-cache",{force:1,strict:1,cache:"no-store"});if(!ativo()||!botVale(c))return;if(cache&&cache.itens&&cache.itens[key])bxSave(key,cache.itens[key]);render()}catch(e){}
  if(ativo()&&!bxLocal(key))return go(0,false);return
 }return bxSync(false)}).catch(function(){if(ativo()&&!have)st.textContent="Cópia central indisponível. Atualize a fonte se necessário."})
}
var FK="fichas_mes";
function rG(bd){var bs=el("div","bs"),box=el("div");
 [["fichas_mes","Mês"],["fichas_sc","Hoje SC"],["fichas_hc","Hoje HC"],["fichas_bp","Hoje BP"]].forEach(function(x){var b=el("button",FK===x[0]?"on":"",x[1]);b.onclick=function(){FK=x[0];[].forEach.call(bs.children,function(c){c.className=""});b.className="on";box.textContent="";rX(box,FK)};bs.appendChild(b)});
 bd.appendChild(bs);bd.appendChild(box);rX(box,FK)}
var VK="vagas";
function PF(t){var out=[],hs=[],cur=null,tot=null;t.split("\n").forEach(function(l){if(/oferta\(s\), \d+ vaga\(s\)/.test(l)&&!/^\s/.test(l)){if(tot===null&&/Passagem de Escala Fixa/.test(l)){tot=out.length;cur=null}else{cur={i:out.length,n:0};hs.push(cur)}out.push(l);return}if(cur&&/×\d+/.test(l)){out.push(l.replace(/(\S+) ([MTN](?:\+[MTN])*) ×(\d+)/g,function(m,d,c,n){var p=c.split("+"),k=p.length-(p.indexOf("M")>=0&&p.indexOf("T")>=0?1:0);cur.n+=k*(+n);return d+" "+c.replace("M+T","MT")+" ×"+n}));return}out.push(l)});var s=0;hs.forEach(function(h){out[h.i]=out[h.i].replace(/\d+ vaga\(s\)/,h.n+" vaga(s)");s+=h.n});if(tot!==null)out[tot]=out[tot].replace(/\d+ vaga\(s\)/,s+" vaga(s)");return out.join("\n")}
function VF(t){t=t.replace(/^diag escala fixa:[^\n]*\n/,"");return /Passagem de Escala Fixa/.test(t)?PF(t):t}
function rV(bd){var bs=el("div","bs"),box=el("div");
 [["vagas","Escalas"],["ferias","Férias"],["fixas","Fixas"],["passagens","Passagens"]].forEach(function(x){var b=el("button",VK===x[0]?"on":"",x[1]);b.onclick=function(){VK=x[0];[].forEach.call(bs.children,function(c){c.className=""});b.className="on";box.textContent="";rX(box,VK,VK==="fixas"?undefined:VF)};bs.appendChild(b)});
 bd.appendChild(bs);bd.appendChild(box);rX(box,VK,VK==="fixas"?undefined:VF)}
function draw(){if(tab!=="g")bxClearClinical();XT++;var bd=P.querySelector(".bb");if(P.classList.contains("on")){try{localStorage.setItem("botp",JSON.stringify({t:tab,ts:Date.now()}))}catch(e){}}bd.textContent="";dailyCard=null;routineCard=null;[].forEach.call(P.querySelectorAll(".bt button"),function(x){x.className=x.dataset.t===tab?"on":""});var on=P.querySelector(".bt .on");if(on&&on.scrollIntoView)on.scrollIntoView({inline:"center",block:"nearest"});if(BSP[tab]){var xr=el("div","xr"),sx=el("div","bm",""),rf=el("button",null,"↻ Atualizar");xr.appendChild(sx);xr.appendChild(rf);bd.appendChild(xr);BST=sx;bst();rf.onclick=function(){sx.textContent="Atualizando…";if("h"===tab)hojeCarrega(!0);else{FG=XT+1;draw()}}}else BST=null;if(tab==="c"||tab==="t")dailyCheckMount(bd);if(tab==="c")rC(bd);else if(tab==="n")rN(bd);else if(tab==="t")rT(bd);else if(tab==="a")rA(bd);else if(tab==="h")rH(bd);else if(tab==="v")rV(bd);else if(tab==="g")rG(bd);else if(tab==="s"){rX(bd,"salario");botHolerite(bd);bd.appendChild(el("div","bm","Holerites no Sinapse (toque no comando no Telegram para receber o arquivo)"));rX(bd,"holerite")}else if(tab==="l")rX(bd,"lembretes",function(t){return t.split("\n\nExemplos")[0].replace(/\n\s+apagar:.*$/gm,"")});else rF(bd)}
function build(){P=el("div");P.id="botp";var h=el("div","bh"),back=el("button",null,"‹");
 function closeBot(){bxClearClinical();P.classList.remove("on");try{localStorage.removeItem("botp")}catch(e){}}
 back.type="button";back.setAttribute("aria-label","Voltar");back.onclick=closeBot;
 h.appendChild(back);h.appendChild(el("span",null,"Bot do celular"));
 var home=el("button","bhome","Hoje");home.type="button";home.setAttribute("aria-label","Voltar ao calendário de hoje");
 home.onclick=function(){closeBot();document.getElementById("tod").click()};h.appendChild(home);
 var tb=el("div","bt");[["h","Hoje","<svg viewBox=\"0 0 24 24\"><path d=\"M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z\"/><circle cx=\"12\" cy=\"10\" r=\"2.5\"/></svg>"],["v","Vagas","<svg viewBox=\"0 0 24 24\"><circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M21 21l-4.3-4.3\"/></svg>"],["g","Fichas","<svg viewBox=\"0 0 24 24\"><rect x=\"6\" y=\"4\" width=\"12\" height=\"17\" rx=\"2\"/><path d=\"M9 4h6v3H9zM9 12h6M9 16h4\"/></svg>"],["s","Holerites","<svg viewBox=\"0 0 24 24\"><path d=\"M12 3v18M16 7.5c-.8-1-2.2-1.5-4-1.5-2.2 0-3.5 1-3.5 2.6S10 11 12 11.5s3.5 1.2 3.5 3S14.2 18 12 18c-1.8 0-3.3-.6-4.2-1.8\"/></svg>"],["c","Conferência","<svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8 12.5l2.7 2.7L16 9.5\"/></svg>"],["n","Avisos","<svg viewBox=\"0 0 24 24\"><path d=\"M6 16v-5a6 6 0 0112 0v5l1.5 2h-15zM10 21h4\"/></svg>"],["f","Escala fixa","<svg viewBox=\"0 0 24 24\"><rect x=\"4\" y=\"5\" width=\"16\" height=\"16\" rx=\"2\"/><path d=\"M4 10h16M8 3v4M16 3v4\"/></svg>"],["a","Aparelhos","<svg viewBox=\"0 0 24 24\"><rect x=\"7\" y=\"2.5\" width=\"10\" height=\"19\" rx=\"2.5\"/><path d=\"M11 18.5h2\"/></svg>"],["t","Status","<svg viewBox=\"0 0 24 24\"><path d=\"M3 12h4l3-8 4 16 3-8h4\"/></svg>"]].forEach(function(x){var b2=el("button");var ic=el("span","bi");ic.innerHTML=x[2];b2.appendChild(ic);b2.appendChild(el("span",null,x[1]));b2.dataset.t=x[0];if(x[0]==="h")b2.style.display="none";b2.onclick=function(){tab=x[0];draw()};tb.appendChild(b2)});
 P.appendChild(h);var pr=el("div","gpending-row");pr.hidden=true;P.appendChild(pr);GPendingMount(pr);P.appendChild(tb);P.appendChild(el("div","bb"));document.body.appendChild(P)}
setInterval(function(){if(P&&P.classList.contains("on")&&tab!=="t"&&!document.hidden&&navigator.onLine)bxSync(false).catch(function(){})},60000);
window.__bot=function(t){if(t)tab=t;if(!P)build();P.classList.add("on");draw();if(tab!=="t"){bxSync(true).catch(function(){});hojeCarrega()}if(window.__botStatus)window.__botStatus()};
(function(){var sy=document.getElementById("sync");if(!sy||!sy.parentNode)return;
 var bt=document.createElement("button");bt.className="ib";bt.id="botdot";bt.setAttribute("aria-label","Estado do bot");
 var d=document.createElement("span");d.style.cssText="display:block;width:11px;height:11px;border-radius:50%;background:#9aa0a6";bt.appendChild(d);sy.parentNode.insertBefore(bt,sy);
 function cor(c,t){d.style.background=c;bt.title=t;bt.dataset.estado=c}
 async function chk(){if(!P||!P.classList.contains("on"))return;if(!localStorage.getItem("bk")){dailyCheckPaint(dailyCheckUnknown());cor("#9aa0a6","Sem chave do bot (usando login Google)");return}
  try{var s=await botHealthRequest(),p=s.processos||{};
   if(p.bot===false||p.servidor===false)cor("#d93025","Bot ou servidor parado");
   else if(p.tunel===false||(s.livre_mb!=null&&s.livre_mb<1500))cor("#f9ab00","Atenção: túnel parado ou pouco espaço");
   else cor("#1e8e3e","Bot ok")}catch(e){cor("#d93025","Sem contato com o bot")}}
 bt.onclick=function(){window.__bot("t")};
 window.__botStatus=chk;window.__proxyStatus=function(ok){if(window.__googleMode()==="auto")cor(ok?"#1e8e3e":"#9aa0a6",ok?"Bot conectado":"Bot indisponível · Google direto")};cor("#9aa0a6","Bot · toque para abrir");setInterval(function(){if(!document.hidden&&P&&P.classList.contains("on"))chk()},60000);
 document.addEventListener("visibilitychange",function(){if(!document.hidden&&P&&P.classList.contains("on"))chk()})})();
})();
try{window.claude&&"function"==typeof window.claude.use?window.claude.use("mcp").then(function(e){b.mcp=e||!1,e?(V(!0),Be(),GRetrySync()):D()}).catch(function(){b.mcp=!1,D()}):(b.mcp=!1,D())}catch(e){b.mcp=!1,D()};(function(){function Gd(){try{history.pushState({ag:1},""),history.pushState({ag:1},"")}catch(z){}}Gd();var ea=0;window.addEventListener("popstate",function(){if(b.gchg){b.gchg=0,Re(),Gd();return}var overlays=["ovf","ovs","sr","ovd","botp"];for(var i=0;i<overlays.length;i++){var el=document.getElementById(overlays[i]);if(el&&el.classList.contains("on")){if(overlays[i]==="botp"&&typeof window.__botClearClinical==="function")window.__botClearClinical();el.classList.remove("on");Gd();return}}if(ea)return;ea=1,wm("Toque voltar de novo para sair",0),setTimeout(function(){ea=0,Gd()},2000)})})()}()