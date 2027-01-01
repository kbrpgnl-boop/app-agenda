function FXCopy(o){return JSON.parse(JSON.stringify(o))}
function FXSel(){try{return localStorage.getItem("fx-workbook-v2")||localStorage.getItem("fid")||""}catch(e){return ""}}
function FXIsConfirmed(id){try{return !!id&&localStorage.getItem("fx-workbook-v2")===id&&FXSel()===id}catch(e){return false}}
function FXHidden(id){return typeof window!=="undefined"&&typeof window.__googleFileDenied==="function"&&window.__googleFileDenied(id)}
function FXCache(id){return "agenda-fx-src-v1:"+encodeURIComponent(id)}
function FXHe(row,r,c){return row&&row[r]&&row[r][c]!=null?String(row[r][c]).trim():""}
function FXParse(grid){
 if(!grid||!Array.isArray(grid.f)||!Array.isArray(grid.r))return null;
 var a={sin:[],ori:[]},loc={sin:[],ori:[]},src={sin:[],ori:[]},group=null,seen={};
 for(var r=0;r<grid.f.length;r++){
  var name=FXHe(grid.f,r,0);
  if(/^ESCALA FIXA/i.test(name)&&!seen.sin){group="sin";seen.sin=true}
  else if(/^SINAPSE/i.test(name)&&!seen.ori){group="ori";seen.ori=true}
  else if(/^(PLANT|F[ÉE]RIAS|DIURNOS)/i.test(name))group=null;
  else if(group&&/^Sem \d/i.test(name)&&FXHe(grid.f,r,1)==="MT"){
   if(FXHe(grid.f,r+1,1)!=="N"||a[group].length>=4||Number((/^Sem\s+(\d+)/i.exec(name)||[])[1])!==a[group].length+1)return null;
   var wk={mt:[],n:[]},bw={mt:[],n:[]};
   for(var i=0;i<7;i++)for(var q=0;q<2;q++){
    var f=q?"n":"mt",raw=FXHe(grid.r,r+q,i+2),val=FXHe(grid.f,r+q,i+2),parsed=qe(val);
    if((raw&&!/^(HC|SC|BP|livre)$/i.test(raw))||(val&&!parsed)||qe(raw)!==parsed)return null;
    wk[f].push(parsed);bw[f].push(raw);
   }
   a[group].push(wk);src[group].push(bw);loc[group].push(r+1);
  }
 }
 return a.sin.length===4&&a.ori.length===4?{a:a,src:src,loc:loc}:null;
}
function FXDiff(base,edited){var out=[];["sin","ori"].forEach(function(k){
 for(var w=0;w<4;w++)["mt","n"].forEach(function(t){for(var c=0;c<7;c++){
  var old=base.a[k][w][t][c], val=edited[k][w][t][c];
  if(old!==val)out.push({k:k,w:w,t:t,c:c,old:base.src[k][w][t][c],val:val});
 }});
 });return out}
function FXPlan(base,fresh,delta){
 if(!fresh||JSON.stringify(base.loc)!==JSON.stringify(fresh.loc))throw Error("O layout da Escala Fixa mudou. As edições não foram enviadas.");
 return delta.flatMap(function(ch){
  if(!["","HC","SC","BP","L"].includes(ch.val))throw Error("Valor de plantão não reconhecido.");
  if(fresh.a[ch.k][ch.w][ch.t][ch.c]===ch.val)return [];
  if(fresh.src[ch.k][ch.w][ch.t][ch.c]!==ch.old)throw Error("A célula mudou no Sheets. Nenhuma edição deste lote foi enviada.");
  var row=fresh.loc[ch.k][ch.w]+(ch.t==="n"?1:0);
  return [{range:"'Escala Fixa'!"+String.fromCharCode(67+ch.c)+row,values:[[wf(ch.val)]]}];
 });
}
var FXSt={id:"",data:null,live:false,title:"",read:false,save:false,at:""};
var wt=0;
function FXReady(){return FXSt.live&&FXSt.id===FXSel()&&!!FXSt.data&&FXIsConfirmed(FXSt.id)&&!FXSt.read&&!FXSt.save&&navigator.onLine&&!GRecords(FXSt.id).length}
function FXEdited(){return !!(FXSt.data&&FXDiff(FXSt.data,ve).length)}
function FXGuard(){
 if(FXReady())return true;
 if(!FXSt.id||!FXIsConfirmed(FXSt.id)){wm("Confirme a planilha da Escala Fixa antes de editar.",1);FXPick()}
 else if(!navigator.onLine)wm("Escala Fixa sem conexão: somente consulta.",1);
 else if(FXSt.read)wm("Aguarde a leitura da Escala Fixa.",1);
 else if(FXSt.save)wm("Gravação ou conferência em andamento.",1);
 else if(GRecords(FXSt.id).length)wm("Há edições guardadas, ainda não confirmadas. Revise a fila e sincronize.",1);
 else{var state=typeof window.__googleServiceState==="function"?window.__googleServiceState("sheets"):"unknown";wm(state==="bot_unavailable"?"Bot não confirmou acesso ao Sheets. Escala Fixa somente consulta.":["reauth","permissions","unauthorized","permission_denied","authenticating"].includes(state)?"Google direto precisa de revisão de sessão/permissões. Escala Fixa somente consulta.":"Escala Fixa ainda não confirmada. Atualize para ler a planilha.",1)}
 return false;
}
function FXTitle(id){
 if(FXSt.id===id&&FXSt.title)return FXSt.title;
 var a=GLs().find(function(x){return x.id===id});return a&&a.n||"Planilha …"+id.slice(-6);
}
function FXApplyParsed(p){FXSt.data=p;he=FXCopy(p.a);ve=FXCopy(p.a);ge={sin:false,ori:false}}
function ye(){clearTimeout(wt);wt=setTimeout(wy,900)}
async function wy(){
 clearTimeout(wt);
 if(!FXSt.live||FXSt.id!==FXSel()||!FXSt.data||!FXIsConfirmed(FXSt.id)||FXSt.read||FXSt.save){if(FXEdited())wm("Edições da Escala Fixa não enviadas. Confira a planilha e sincronize.",1);return}
 var id=FXSt.id, base=FXSt.data, delta=FXDiff(base,ve),queued=false;
 if(!delta.length)return;
 FXSt.save=true;if(b.page==="fx")Le();
 try{
  if(!FXIsConfirmed(id)||FXSt.id!==id)throw Error("Planilha da Escala Fixa mudou. Edições não enviadas.");
  var changes=delta.map(function(ch){return {tab:"Escala Fixa",r:base.loc[ch.k][ch.w]+(ch.t==="n"?1:0)-1,c:ch.c+2,val:wf(ch.val),old:ch.old}});
  var key=GEnq(id,changes,{kind:"fixa",layout:base.loc});
  queued=true;FXSt.live=false;
  if(navigator.onLine)await GSync(id);
  if(localStorage.getItem(key)!==null)wm("Edição da Escala Fixa guardada. Será conferida ao reconectar.",1);
  else wm("Salvo em "+FXTitle(id)+" ✓");
 }catch(e){wm(String(e&&e.message||e),1)}
 finally{FXSt.save=false;if(queued&&!GRecords(id).length||!queued&&!FXEdited()){FXSt.live=false;FXSt.data=null;Be()}if(b.page==="fx")Le()}
}
function FXBootstrap(){
 var id=FXSel();FXSt.id=id;
 if(!id||FXHidden(id))return;
 try{var saved=JSON.parse(localStorage.getItem(FXCache(id))||"null");
  if(saved&&saved.id===id){var p=FXParse(saved.grid);if(p){FXSt.title=String(saved.title||"");FXApplyParsed(p)}}
 }catch(z){}
}

function wf(v){return"L"===v?"Livre":v||""}function wm(t,bad){try{var m=document.getElementById("__wm");if(!m){m=document.createElement("div");m.id="__wm";m.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:99998;padding:8px 14px;border-radius:14px;font:600 13px system-ui,sans-serif;color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.3)";document.body.appendChild(m)}m.textContent=t;m.style.background=bad?"#c62828":"#2e7d32";m.style.display="block";clearTimeout(m.__t);m.__t=setTimeout(function(){m.style.display="none"},bad?6000:2000)}catch(e){}}var be=["","HC","SC","BP","L"];function xe(e,a,n,o,i){var r=h("button","fxc");return r.type="button",r.onclick=function(){if(!FXGuard())return;var e=ve[b.fxv][n][o],a=be.indexOf(e[i]);e[i]=be[(a+1)%be.length],ge[b.fxv]=!0,ye(),Le()},pe[e]?(r.textContent=e,r.style.background=a?t[9]:fe[e]):"L"===e?(r.className="fxc free",r.textContent="livre"):(r.className="fxc none",r.textContent="·"),r}function ke(e){var a=!1;return g.forEach(function(n){"f"===n.k&&n.d<=e&&e<(n.e||u(n.d,1))&&(a=!0)}),a}function Se(e){return pe[e]?e:""}function Ee(e){var a=ve.sin[z(e)],n=c(e).getUTCDay();return{mt:Se(a.mt[n]),n:Se(a.n[n])}}function we(e){var a={mt:[],n:[],skip:!1};return E(e).forEach(function(e){if("m"===e.k)if(/dispensad|f[eé]rias|coringa/i.test(e.t))a.skip=!0;else{var n=O(e);if(n&&!n.half){var t="UE"===n.loc?"HC":n.loc;(n.night?a.n:a.mt).push(t)}}}),a}function Te(){if(!FXSt.data||FXSt.id!==FXSel())return [];for(var e=[],a=u(v,-7),n=u(v,90),t=a;t<=n;t=u(t,1))if(ce(t)&&ce(u(t,1))){var o=Ee(t),i=we(t),r=c(t).getUTCDay(),l=z(t);i.skip||[["mt","☀︎"],["n","☾"]].forEach(function(a){var n=o[a[0]],d=i[a[0]];if(n&&!d.length){if("n"===a[0]&&6===r&&t<"2027-01-01")return;if("n"===a[0]&&"BP"===n&&t<"2027-01-01")return;if(ke(t))return;e.push({d:t,t:"falta",s:a[1],E:n,A:""})}else if(n&&d.indexOf(n)<0){if("mt"===a[0]&&3===r&&(0===l||2===l)&&t<"2027-02-01")return;e.push({d:t,t:"local",s:a[1],E:n,A:d.join("/")})}else!n&&d.length&&e.push({d:t,t:"extra",s:a[1],E:"",A:d.join("/")})})}return e}function Le(){var e=C("fx"),a=e.scrollTop;e.textContent="";
if(FXHidden(FXSel())){
 var ws=h("div","fxs"),wp=h("button","","Escolher planilha da Escala Fixa ▾");wp.onclick=FXPick;ws.appendChild(wp);
 ws.appendChild(h("p","","A cópia da Escala Fixa aparece depois que o Google confirmar uma conta com acesso. Nada foi apagado."));e.appendChild(ws);
 GCheckAccount(FXSel(),function(){if(!FXSt.data)FXBootstrap();Be();if(b.page==="fx")Le()});return
}
var t=h("div","seg");[["sin","Referência"],["ori","Editável"]].forEach(function(e){var a=h("button",b.fxv===e[0]?"on":"",e[1]);a.onclick=function(){b.fxv=e[0],Le()},t.appendChild(a)}),e.appendChild(t);var o=ve[b.fxv],i=z(v),r=0,l=0,s={HC:0,SC:0,BP:0};o.forEach(function(e){[e.mt,e.n].forEach(function(e){e.forEach(function(e){pe[e]&&(r++,l+=pe[e],s[e]++)})})});var u=h("div","fxh");u.appendChild(h("b","",FXSt.data?r+" plantões no ciclo":"Escala Fixa não carregada")),u.appendChild(h("span","",ue(l)+" · hoje: semana "+(i+1)+" · HC "+s.HC+" · SC "+s.SC+" · BP "+s.BP)),e.appendChild(u);var fxs=h("div","fxs"),fxc=FXSel(),fxb=h("button","",fxc?("Planilha: "+FXTitle(fxc)+" ▾"):"Escolher planilha da Escala Fixa ▾");fxb.onclick=FXPick;fxs.appendChild(fxb);e.appendChild(fxs);var state=h("p","",!fxc?"Escolha a planilha da Escala Fixa aqui. Trocar o ano em Gastos não altera esta escolha.":!FXIsConfirmed(fxc)?"Confirme acima a planilha da Escala Fixa antes de editar. Trocar o ano em Gastos não altera esta escolha.":FXReady()?"Destino das edições: "+FXTitle(fxc):"Somente consulta até a planilha confirmada sincronizar.");fxs.appendChild(state);
if(fxc&&GRecords(fxc).length){var msg=h("p","sm",GSQStatus[fxc]||"Edições guardadas neste aparelho. Não serão perdidas se a conexão cair.");fxs.appendChild(msg);
 var review=h("button","btn2","Ver alterações guardadas");review.onclick=function(){GQueueView(fxc)};fxs.appendChild(review);
 var retry=h("button","btn2","Sincronizar alterações");retry.disabled=!navigator.onLine;retry.onclick=async function(){await GSync(fxc,true);if(!GRecords(fxc).length)Be();Le()};fxs.appendChild(retry)}
if(fxc&&FXIsConfirmed(fxc))fxs.appendChild(h("p","sm","Tarifas da Escala Fixa: ajuste as células E27:E29 na planilha independente. Elas não mudam ao trocar o ano em Gastos."));var p=h("p","","Toque numa célula para trocar: vazio → HC → SC → BP → livre. As duas abas podem ser alteradas; a alteração é gravada na planilha (aviso verde = gravou)."+(ge[b.fxv]?" Esta aba está alterada: Restaurar volta ao da planilha.":"")+("sin"===b.fxv?" A conferência com a agenda usa esta aba.":"")+" "+Ae());p.style.cssText="font-size:12px;color:var(--mut);margin:0 0 8px;line-height:1.35",e.appendChild(p);var f=h("div","fb"),g=h("button","","Restaurar esta aba");g.onclick=function(){if(!FXGuard())return;ve[b.fxv]=JSON.parse(JSON.stringify(he[b.fxv])),ge[b.fxv]=!1,ye(),Le()};var m=h("button","","sin"===b.fxv?"Copiar para a Editável":"Copiar da Referência");m.onclick=function(){if(!FXGuard()||!confirm("Copiar a referência para Editável em "+FXTitle(FXSel())+"?"))return;var e="ori";ve[e]=JSON.parse(JSON.stringify(ve.sin)),ge.ori=!0,ye(),b.fxv="ori",Le()},f.appendChild(g),f.appendChild(m),e.appendChild(f),o.forEach(function(a,n){var t=function(e){var a=0,n=0;return[e.mt,e.n].forEach(function(e){e.forEach(function(e){pe[e]&&(a++,n+=pe[e])})}),{n:a,v:n}}(a),o=h("div","fxw"+(n===i?" now":"")),r=h("div","fxt");r.appendChild(h("b","","Semana "+(n+1)+(n===i?" · hoje":""))),r.appendChild(h("span","",t.n+" plantões · "+ue(t.v))),o.appendChild(r);var l=h("div","fxg");l.appendChild(h("i","fxl","")),["D","S","T","Q","Q","S","S"].forEach(function(e,a){l.appendChild(h("span","fxd"+(0===a?" su":""),e))}),l.appendChild(h("i","fxl","☀︎")),a.mt.forEach(function(e,a){l.appendChild(xe(e,!1,n,"mt",a))}),l.appendChild(h("i","fxl","☾")),a.n.forEach(function(e,a){l.appendChild(xe(e,!0,n,"n",a))}),o.appendChild(l),e.appendChild(o)});var y=h("div","fxs");if(y.appendChild(h("h3","","Conferência com a agenda")),null===Fc)y.appendChild(h("p","","Ainda não sincronizado: toque em ↻ para ler a planilha (o bot grava a conferência lá todo dia)."));else{var k=Fc,S={falta:0,local:0,extra:0};k.forEach(function(e){S[e.t]++}),y.appendChild(h("p","","Compara o Sinapse (ao vivo, lido pelo bot) com a agenda. Datas marcadas como certas (/agenda_certa) não aparecem."));var E=h("div","cfs");[["falta","faltam","#e53935"],["local","local diferente","#f77d17"],["extra","extras","#2a58d8"]].forEach(function(e){var a=h("div"),n=h("b","",String(S[e[0]]));n.style.color=e[2],a.appendChild(n),a.appendChild(h("span","",e[1])),E.appendChild(a)}),y.appendChild(E),b.sh.err&&y.appendChild(h("p","",b.sh.err)),k.length||y.appendChild(h("div","empty","Nenhuma diferença no período")),k.forEach(function(e){var a=h("button","cfr"),t=h("i");t.style.background="falta"===e.t?"#e53935":"local"===e.t?"#f77d17":"#2a58d8",a.appendChild(t);var o,i,r=h("div");r.appendChild(h("span","",(o=e.d,i=c(o),n[i.getUTCDay()]+" "+d(i.getUTCDate())+"/"+d(i.getUTCMonth()+1)+" "+e.s)));var l="falta"===e.t?"Falta na agenda: Sinapse "+e.E:"local"===e.t?"Local diferente: Sinapse "+e.E+", agenda "+e.A:"Extra fora da fixa: agenda "+e.A;r.appendChild(h("small","",l)),a.appendChild(r),a.onclick=function(){!function(e){b.page="ag",b.view="w",b.y=+e.slice(0,4),b.m=+e.slice(5,7)-1,b.ws=x(e),b.wtarget=e,b.wkey=null,P(),Q()}(e.d)},y.appendChild(a)})}e.appendChild(y),e.scrollTop=a}var Ne="Google Sheets";function Ae(){return FXSt.read?"Lendo a planilha…":FXSt.save?"Gravando…":b.sh.err||(!FXSt.data?"":FXSt.live?"Lido do Sheets às "+FXSt.at+".":"Cópia salva, somente consulta.")}function Ue(e){if(null==e)return NaN;var a=String(e).trim().replace(/[R$\s%]/g,"");if(!a)return NaN;if(/^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(a))a=a.replace(/\./g,"");if(a.indexOf(",")>=0){if(!/^-?\d+,\d+$/.test(a))return NaN;a=a.replace(",",".")}if(!/^-?\d+(?:\.\d+)?$/.test(a))return NaN;var n=Number(a);return isFinite(n)?n:NaN}function He(e,a,n){var t=e[a];return t&&null!=t[n]?String(t[n]).trim():""}function qe(e){var a=e.toUpperCase();return"HC"===a||"SC"===a||"BP"===a?a:/^LIVRE$/i.test(e)?"L":""}b.sh={at:null,err:"",busy:!1};var Pe=["uso pessoal","guardar","cdb","dolar","carro","reserva","btc","fies"];var FXLegacySalary=function(e){for(var a=[],n=1;n<e.length;n++)[0,6].forEach(function(t){if("Total"===He(e,n,t)){var o,i=Ue(He(e,n,t+1)),r=Ue(He(e,n,t+3)),l=He(e,n-1,t);if(/^M[êe]s\s*-\s*/i.test(l))o=l.replace(/^M[êe]s\s*-\s*/i,"");else{if(!/fixo/i.test(l))return;o="Plantão fixo"}for(var d={n:o,k:"Plantão fixo"===o?"fix":o.slice(0,3).toLowerCase(),tot:i,rec:r,liq:Ue(He(e,n+1,t+4)),loc:[],q:0,med:0,ag:"",btc:0},c=n+2;c<e.length&&c<n+40&&!/^Total Plant/i.test(He(e,c,t));)c++;for(var s=n+2;s<c;s++){var u=He(e,s,t),p=Ue(He(e,s,t+1)),f=Ue(He(e,s,t+2));u&&!/^(Instituição|Deslocamento|Particulares)/i.test(u)&&p>0&&f>0&&d.loc.push([/^Sertaozinho$/i.test(u)?"Sertãozinho":u,p,f])}d.q=Ue(He(e,c,t+1)),d.ag=He(e,c,t+2),d.med=Ue(He(e,c+1,t+1));for(var v=n;v<c+3&&v<e.length;v++){var h=He(e,v,t+3).toLowerCase(),C=Pe.indexOf(h);if(!(C<0))for(var g=v+1;g<=v+3&&g<e.length;g++){var m=He(e,g,t+3);if(!(""===m||Pe.indexOf(m.toLowerCase())>=0)){var y=Ue(m);if(!isNaN(y)){d[["uso","gua","cdb","dol","carro","res","btc","fies"][C]]=y;break}}}}isNaN(d.tot)||isNaN(d.rec)||isNaN(d.liq)||!d.loc.length||(["uso","gua","cdb","dol","carro","res","btc"].forEach(function(e){(isNaN(d[e])||null==d[e])&&(d[e]=0)}),d.q&&!isNaN(d.q)||(d.q=d.loc.reduce(function(e,a){return e+a[1]},0)),isNaN(d.med)&&(d.med=d.q?d.tot/d.q:0),a.push(d))}});var t=["nov","dez","jan","fev","mar","abr","mai","jun","jul","ago","set","out"];return a.sort(function(e,a){return"fix"===e.k?1:"fix"===a.k?-1:t.indexOf(e.k)-t.indexOf(a.k)}),a.length?a:null};
var FXLegacyRead={id:"",at:0};
function FXRefreshSalaryLegacy(){
 var id=GID();if(!id)return;
 if(FXLegacyRead.id===id&&Date.now()-FXLegacyRead.at<300000)return;
 FXLegacyRead={id:id,at:Date.now()};ze=[];
 (async function(){try{
  var r=await GC("get_values",{spreadsheetId:id,range:"'Salário'!A1:L84"});
  if(GID()===id)ze=FXLegacySalary(r.values||[])||[];
 }catch(z){}})();
}
async function Be(){
 if(!b.mcp||FXSt.read||FXSt.save||(FXSt.live&&FXEdited())||GRecords(FXSel()).length)return;
 FXRefreshSalaryLegacy();
 var id=FXSel();
 if(!id)return;
 FXSt.read=true;FXSt.live=false;b.sh.busy=true;b.sh.err="";
 try{
  var raw=await GC("get_grid",{spreadsheetId:id,range:"'Escala Fixa'!A1:K80"});
  if(FXSel()!==id)return;
  var p=FXParse(raw);if(FXIsConfirmed(id)&&!FXMarker(raw))throw Error("Planilha independente não verificada.");if(!p){FXSt.data=null;throw Error("Formato da Escala Fixa não reconhecido. Edição desativada.")}
  FXSt.id=id;FXApplyParsed(p);FXSt.live=true;
  var now=new Date();FXSt.at=d(now.getHours())+":"+d(now.getMinutes());b.sh.at=FXSt.at;
  try{localStorage.setItem(FXCache(id),JSON.stringify({id:id,grid:raw,title:FXSt.title}))}catch(z){}
 }catch(e){if(FXSel()===id){FXSt.live=false;b.sh.err="Não consegui sincronizar a Escala Fixa. Edição desativada.";}}
 finally{FXSt.read=false;b.sh.busy=false;if(b.page==="fx"||b.page==="sal")P()}
 if(FXSel()!==id)return;
 (async function(){
 try{
  var meta=await GC("list_sheets",{spreadsheetId:id});
  if(FXSel()===id&&FXSt.id===id&&meta&&meta.title){FXSt.title=String(meta.title);
   try{var k=FXCache(id),x=JSON.parse(localStorage.getItem(k)||"null");if(x&&x.id===id){x.title=FXSt.title;localStorage.setItem(k,JSON.stringify(x))}}catch(z){}
   if(b.page==="fx")Le();
  }
 }catch(z){}
 })();
 (async function(){
  try{var fc=FcParse((await GC("get_values",{spreadsheetId:id,range:"'Conferência Sinapse'!A1:F400"})).values||[]);if(FXSel()===id&&fc){Fc=fc;if(b.page==="fx")Le()}}catch(z){}
 })();
}
FXBootstrap();
