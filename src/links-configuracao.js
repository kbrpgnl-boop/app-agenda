// Links de configuração (#k: chave, #u: servidor, #g:/#s: planilhas).
// Um link é só um pedido: nada é gravado nem enviado antes da confirmação na tela.
(function(){
var CRED=window.__bot_cred,LOCAL=CRED.LOCAL,CAMPOS=["bk","bu","dv","dn","gid","sid"],aberto=null,geracao=0;
// null = não é link de configuração; {erro} = recusado inteiro; senão, os campos pedidos.
function analisar(hash){
 var partes=String(hash||"").replace(/^#/,"").split("&").filter(function(p){return /^[kugs]:/.test(p)});
 if(!partes.length)return null;
 var r={},ok=partes.every(function(p){
  var c=p.charAt(0),v=p.slice(2);if(r[c]!==undefined)return false;r[c]=v;
  return c==="u"?v==="off"||/^[a-z0-9-]+\.trycloudflare\.com$/.test(v):/^[\w-]{20,200}$/.test(v)
 });
 if(!ok||r.u==="off"&&partes.length>1)return {erro:"O link de configuração é inválido."};
 return r
}
// Compara o pedido com o que está salvo. null = nada a mudar.
function plano(r){
 var f=CRED.foto(CAMPOS);if(!f)return {erro:"A configuração está sendo alterada em outra aba."};
 var a={};CAMPOS.forEach(function(k,i){a[k]=f[i]});
 var p={antes:a,bk:a.bk,base:a.bu||LOCAL};
 var raw=CRED.v2Raw();p.rawV2AtPlan=raw;if(raw!==null){try{var v=CRED.v2();if(r.u==="off"){if(v.pendente)return {erro:"Há um pareamento pendente. Retome ou revogue-o no Termux antes de apagar a configuração."};if(v.disabled)return null;return {antes:a,base:v.base,desligar:true,rawV2:raw,rawV2AtPlan:raw}}if(r.k||r.u)return {erro:"Aparelho já migrado. Use somente link assinado v2 (ou saia e apague os dados locais)."}}catch(e){return {erro:"Registro de segurança inválido; não usarei a conexão anterior."}}}
 if(r.u==="off"){if(!a.bk&&!a.bu)return null;p.desligar=true;return p}
 var alvo=r.u?"https://"+r.u:p.base;
 // O Escalacel sempre manda o endereço junto com a chave. Sem ela, a chave salva iria para outro servidor.
 if(alvo!==p.base&&!r.k)return {erro:"O link pede para trocar o servidor do bot sem informar a chave."};
 if(r.k&&(r.k!==p.bk||alvo!==p.base)){
  p.chave=r.k;p.alvo=alvo;p.mesma=r.k===p.bk;
  p.novaIdentidade=!p.mesma&&alvo!==p.base
 }
 if(r.g&&r.g!==a.gid)p.gid=r.g;
 if(r.s&&r.s!==a.sid)p.sid=r.s;
 return p.chave||p.gid||p.sid?p:null
}
function por(k,v){if(v)localStorage.setItem(k,v);else localStorage.removeItem(k)}
// Tudo ou nada. A chave sai primeiro e volta por último: ela nunca fica ao lado de um servidor que não é o dela.
function gravar(p){
 var antes=CRED.foto(CAMPOS),mexeNaChave=p.chave||p.desligar,copias=[];
 if(!antes)return false;
 if(p.rawV2!==undefined){if(!CRED.commitV2(p.rawV2,{v:2,disabled:true}))return false;CRED.limparLegado();return true}
 try{
  if(mexeNaChave)por("bk","");
  // Outro bot: recebe uma identificação nova, gravada antes do endereço dele.
  if(p.novaIdentidade){por("dn","");por("dv",CRED.novaId())}
  if(p.desligar)por("bu","");
  if(p.chave)por("bu",p.alvo===LOCAL?"":p.alvo);
  if(p.gid)por("gid",p.gid);if(p.sid)por("sid",p.sid);
  if(p.novaIdentidade){
   // Cópias e tarefas do bot anterior: guardadas na memória até a gravação terminar.
   copias=Object.keys(localStorage).filter(function(k){return /^(bc_|bot-job-)/.test(k)}).map(function(k){return [k,localStorage.getItem(k)]});
   copias.forEach(function(c){localStorage.removeItem(c[0])})
  }
  if(p.chave)por("bk",p.chave);
  return true
 }catch(e){desfazer(antes,copias,mexeNaChave);return false}
}
function desfazer(antes,copias,mexeNaChave){
 function tentar(k,v){try{por(k,v);return true}catch(e){return false}}
 // Uma alteração somente de planilha nunca deve tocar as credenciais do bot.
 if(!mexeNaChave){tentar("gid",antes[4]);tentar("sid",antes[5]);return}
 // Primeiro libera o espaço dos valores novos; depois devolve os antigos, que já cabiam.
 CAMPOS.forEach(function(k){if(k!=="bk"||mexeNaChave)tentar(k,"")});
 var ok=CAMPOS.map(function(k,i){return k==="bk"||tentar(k,antes[i])}).every(Boolean);
 copias.forEach(function(c){tentar(c[0],c[1])});
 // Sem servidor e identidade restaurados, a chave não volta sozinha.
 if(ok&&mexeNaChave)tentar("bk",antes[0])
}
function nomeServidor(u){return u===LOCAL?"este celular (127.0.0.1)":u.replace("https://","")}
function linhas(p){
 var L=[],vazio="nenhuma";
 if(p.desligar)L.push(["Desconectar do bot",nomeServidor(p.base)]);
 if(p.chave){
  if(p.alvo!==p.base&&p.bk)L.push(["Servidor atual",nomeServidor(p.base)]);
  L.push([p.alvo!==p.base?"Novo servidor":"Servidor",nomeServidor(p.alvo)]);
  L.push(["Chave",p.mesma?"a mesma já salva neste aparelho":p.bk?"DIFERENTE da salva neste aparelho":"primeira chave neste aparelho"])
 }
 if(p.gid)L.push(["Planilha de Gastos/Salário atual",p.antes.gid||vazio],["Nova planilha de Gastos/Salário",p.gid]);
 if(p.sid)L.push(["Planilha anterior (reserva) atual",p.antes.sid||vazio],["Nova planilha anterior (reserva)",p.sid]);
 return L
}
function avisoDe(p){
 if(p.desligar)return "O app esquecerá o servidor e a chave do bot. Só confirme se foi você que pediu.";
 var t=[];
 if(p.chave){
  t.push("Sua agenda e suas planilhas poderão passar por esse servidor, que receberá a chave deste link e a identificação "+(p.novaIdentidade?"nova ":"")+"deste aparelho.");
  if(p.bk&&!p.mesma)t.push("A chave é diferente: só continue se você trocou a chave ou reinstalou o bot.")
 }
 if(p.gid||p.sid)t.push("O app passará a ler e gravar na nova planilha.");
 t.push("Só confirme se o link veio agora do seu próprio bot no Telegram.");
 return t.join(" ")
}
function criar(tag,texto,css){var e=document.createElement(tag);if(texto!=null)e.textContent=texto;if(css)e.style.cssText=css;return e}
// acao ausente = apenas aviso. O padrão (foco, Esc, Voltar) é sempre cancelar.
function mostrar(titulo,itens,texto,rotulo,acao,extra){
 if(aberto)aberto.remove();
 var d=aberto=criar("dialog",null,"box-sizing:border-box;width:min(92vw,420px);max-height:86vh;overflow:auto;padding:18px;border:0;border-radius:18px;background:var(--sheet,#fff);color:var(--fg,#111);font:15px/1.4 system-ui,sans-serif");
 d.id="link-config";d.setAttribute("aria-labelledby","link-config-t");
 var t=criar("h2",titulo,"margin:0 0 12px;font-size:18px");t.id="link-config-t";d.appendChild(t);
 itens.forEach(function(x){var l=criar("div",null,"margin:0 0 9px;overflow-wrap:anywhere");l.appendChild(criar("div",x[0],"font-size:12px;color:var(--mut,#666)"));l.appendChild(criar("b",x[1]));d.appendChild(l)});
 d.appendChild(criar("p",texto,"margin:12px 0 0"));if(extra)d.appendChild(extra);
 var css="flex:1;min-height:46px;border:0;border-radius:12px;font:600 15px system-ui,sans-serif;",bt=criar("div",null,"display:flex;gap:10px;margin-top:16px");
 function fechar(){if(aberto===d)aberto=null;d.remove()}
 var nao=criar("button",acao?"Cancelar":"Entendi",css+"background:var(--chip,#eee);color:inherit");nao.onclick=fechar;nao.autofocus=true;bt.appendChild(nao);
 if(acao){var sim=criar("button",rotulo,css+"background:#c62828;color:#fff");sim.onclick=function(){fechar();acao()};bt.appendChild(sim)}
 d.addEventListener("cancel",function(){setTimeout(fechar)});
 d.appendChild(bt);document.body.appendChild(d);
 if(d.showModal)d.showModal();else{d.setAttribute("open","");d.style.cssText+=";position:fixed;inset:0;margin:auto;height:fit-content;z-index:100002"}
 nao.focus({preventScroll:true});d.scrollTop=0   // em tela pequena, o servidor aparece antes dos botões
}
function recusar(m){mostrar("Link recusado",[],m+" Nada foi alterado neste aparelho. Peça um link novo ao seu bot no Telegram.")}
function propor(r,g){
 if(g!==geracao)return;
 var p=plano(r);if(!p)return;
 if(p.erro)return recusar(p.erro);
 mostrar(p.desligar?"Desconectar o bot?":"Um link quer mudar a configuração",linhas(p),avisoDe(p),p.desligar?"Desconectar":"Confirmar mudança",function(){
  // Serializa confirmação e gravação entre abas. Sem esse recurso, não troca credenciais.
  if(!navigator.locks||!navigator.locks.request)return recusar("Este navegador não permite uma alteração segura. Atualize-o.");
  navigator.locks.request("agenda-config-bot",function(){
   if(g!==geracao)return;
   // Revalida DENTRO da trava; outra aba pode ter confirmado enquanto esta aguardava.
   var f=CRED.foto(CAMPOS);
   if(CRED.v2Raw()!==p.rawV2AtPlan||!f||CAMPOS.some(function(k,i){return k!=="dv"&&k!=="dn"&&f[i]!==p.antes[k]}))return propor(r,g);
   if(!gravar(p))return recusar("Não consegui salvar a configuração.");
   location.reload()
  }).catch(function(){recusar("Não consegui salvar a configuração.")})
 })
}
// Rotas assinadas v2. Não se usa o HMAC R2, nem chave no fragmento.
function lerV2(hash){
 var a=String(hash||"").replace(/^#/,"").split("&");
 if(!a.some(function(x){return /^(v|a):/.test(x)}))return null;
 var r={};for(var x of a){var c=x.slice(0,2),v=x.slice(2);if(!["v:","u:","a:"].includes(c)||r[c]!==undefined)return {erro:"Link v2 inválido."};r[c]=v}
 if(r["v:"]!=="2"||!r["u:"]||!r["a:"]||!/^[-a-z0-9]+\.trycloudflare\.com$/.test(r["u:"])||!/^[-_A-Za-z0-9]{1,2048}$/.test(r["a:"]))return {erro:"Link v2 inválido."};
 try{var decoded=atob(r["a:"].replace(/-/g,"+").replace(/_/g,"/"));if(PairV2.b64u(Uint8Array.from(decoded,function(c){return c.charCodeAt(0)}))!==r["a:"])throw Error();
  var j=JSON.parse(decoded);if(!j||j.base!=="https://"+r["u:"]||j.site!==location.origin||Object.keys(j).sort().join(",")!=="base,expires,issued,pin,seq,sig,site")throw Error();return {anuncio:j}
 }catch(e){return {erro:"Anúncio assinado inválido."}}
}
function segredoHex(n){return Array.from(crypto.getRandomValues(new Uint8Array(n)),function(x){return x.toString(16).padStart(2,"0")}).join("")}
async function shaHex(s){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),function(x){return x.toString(16).padStart(2,"0")}).join("")}
function tempo(){return Math.floor(Date.now()/1000)}
function ativo(g){return g===geracao}
function confirmarLock(g,fn){if(!navigator.locks||!navigator.locks.request)return recusar("Este navegador não suporta a trava de segurança.");
 navigator.locks.request("agenda-config-bot",async function(){if(ativo(g))await fn()}).catch(function(){if(ativo(g))recusar("Não consegui salvar a configuração.")})}
function fotoIgual(a,b){return !!a&&!!b&&a.every(function(x,i){return x===b[i]})}
function contexto(raw,antes,g){return ativo(g)&&CRED.v2Raw()===raw&&fotoIgual(antes,CRED.foto(CAMPOS))}
async function requisitar(base,path,opts){
 var r=await fetch(base+path,Object.assign({cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(12000)},opts||{}));
 if(!r.ok)throw Error("Servidor recusou o pedido ("+r.status+").");
 return await r.json()
}
async function comprovar(base,c){
 var j=await requisitar(base,"/app/aparelhos",{headers:CRED.cabecalhos(c)});
 return j&&Array.isArray(j.itens)&&j.itens.some(function(x){return x.id===c.dev&&x.eu===true&&x.bloqueado===false})
}
function registrarV2(a,raw,antes,g,cred,estado,pedido,grant){
 confirmarLock(g,async function(){
  if(!contexto(raw,antes,g))return recusar("A configuração mudou em outra aba.");
  var reval=await PairV2.anuncio(a,estado,location.origin,tempo());if(!reval||!contexto(raw,antes,g))return recusar("Anúncio venceu ou foi substituído.");
  if(pedido&&!await PairV2.concessao(grant,pedido,{...estado,base:reval.base},location.origin,tempo()))return recusar("A aprovação venceu.");
  if(estado.pendente||estado.pendingNew){
   if(!CRED.commitV2(raw,{...estado,base:reval.base,seq:reval.seq}))return fase2Erro("Não consegui salvar o novo endereço assinado.");
   if(estado.pendente&&estado.pendente.confirmou)return fase2Confirmar(CRED.v2Raw(),g);
   return mostrar("Endereço atualizado com segurança",[],"O pedido pendente foi preservado. Nenhuma credencial foi enviada ao novo endereço.","Retomar",function(){window.__parearRotacaoV2()})
  }
  // O único envio da chave antiga/nova ocorre APÓS pin físico ou pin já persistido, assinatura e confirmação.
  // Confere acesso real antes de alterar a configuração. Falha de rede mantém tudo anterior.
  var finalCred=cred,modo=pedido?"paired":estado.modo||"legacy";
  if(!finalCred||typeof finalCred.dev!=="string"||!/^[A-Za-z0-9_-]{8,40}$/.test(finalCred.dev))return recusar("Identificador anterior inválido. Não vou alterar a configuração.");
  try{
   if(!await comprovar(reval.base,finalCred))throw Error("Aparelho ainda não autorizado.")
  }catch(e){if(ativo(g))recusar("O servidor não confirmou seu aparelho. Nenhuma configuração foi salva. Se houver uma troca de chave pendente, retome em Aparelhos.");return}
  if(!contexto(raw,antes,g)||a.expires<=tempo()||pedido&&pedido.expiry<=tempo())return recusar("Anúncio, aprovação ou configuração mudou.");
  if(!CRED.commitV2(raw,{v:2,key:finalCred.key,dev:finalCred.dev,nome:finalCred.nome,base:reval.base,pin:reval.pin,spki:reval.spki,seq:reval.seq,modo:modo,pendente:null}))return recusar("Não consegui salvar; a configuração anterior continua válida.");
  CRED.limparLegado();if(pedido){try{Object.keys(localStorage).filter(function(k){return /^(bc_|bot-job-|bx_)/.test(k)}).forEach(function(k){localStorage.removeItem(k)})}catch(e){}}location.reload()
 })
}
async function selecionador(p,estado){
 var z=["esc-pair-select-v2",p.site,p.base,p.dev,p.h,p.nonce,p.expiry,estado.pin],n=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(z)))),v=0n;
 for(var i=0;i<8;i++)v=v*256n+BigInt(n[i]);return String(v%100000000n).padStart(8,"0")
}
function criarNovoJournal(raw,g,estado,antes){
 confirmarLock(g,async function(){
  if(!contexto(raw,antes,g))return recusar("A configuração mudou.");
  var k=segredoHex(32),dev=segredoHex(16),h=await shaHex(k);
  if(!contexto(raw,antes,g))return;
  var c={v:2,pendingNew:true,modo:"novo-pendente",key:"",dev:dev,nome:/Android/.test(navigator.userAgent)?"Android":/iPhone|iPad/.test(navigator.userAgent)?"iPhone":"Computador",base:estado.base,pin:estado.pin,spki:estado.spki,seq:estado.seq,pendente:{key:k,h:h,dev:dev,base:estado.base,posted:false,confirmou:false,nonce:null,expiry:null}};
  // Não é credencial ativa; atual() devolve key vazia até a concessão assinada e prova de acesso.
  if(!CRED.commitV2(raw,c))return recusar("Não consegui guardar o journal do novo aparelho; nenhum pedido foi enviado.");
  CRED.limparLegado();fase2Post(CRED.v2Raw(),g)
 })
}
async function iniciarNovo(a,raw,antes,g,estado){
 if(!contexto(raw,antes,g))return;
 var n=await PairV2.anuncio(a,estado,location.origin,tempo());if(!n||!contexto(raw,antes,g))return recusar("Anúncio inválido ou vencido.");
 criarNovoJournal(raw,g,n,antes)
}
async function abrirPin(a,raw,antes,g,cred){
 if(!contexto(raw,antes,g))return;
 try{
  var j=await requisitar(a.base,"/app/chave-publica-v2");if(!contexto(raw,antes,g))return;
  if(!j||j.v!==2||typeof j.spki!=="string"||typeof j.pin!=="string")return recusar("O servidor não oferece identidade v2.");
  // O pin recebido da rede NÃO é confiança. Exigir impressão independente digitada do Termux.
  var campo=criar("input",null,"display:block;width:100%;box-sizing:border-box;margin-top:12px;padding:12px;border:1px solid #999;border-radius:12px");campo.id="pin-fisico-v2";campo.autocomplete="off";campo.spellcheck=false;campo.maxLength=43;campo.placeholder="Impressão (43 caracteres)";campo.setAttribute("aria-label","Impressão completa mostrada no Termux");
  mostrar("Conferir identidade do bot",[["Servidor",nomeServidor(a.base)]],"No Termux físico, confira o mesmo endereço e a impressão digital do bot e digite os 43 caracteres completos abaixo. Não use impressão recebida pelo Telegram ou mostrada por página externa.","Verificar identidade",async function(){
   if(!contexto(raw,antes,g))return;
   var pin=campo.value.trim();if(pin!==j.pin||pin!==a.pin)return recusar("A impressão digitada não corresponde ao bot.");
   try{await PairV2.importaFixada(j.spki,pin)}catch(e){return recusar("A chave pública não corresponde à impressão física.")}
   var estado={pin:pin,spki:j.spki,base:a.base,seq:0};
   if(!await PairV2.anuncio(a,estado,location.origin,tempo())||!contexto(raw,antes,g))return recusar("Anúncio não autenticado ou vencido.");
   mostrar("Identidade conferida",[["Servidor",nomeServidor(a.base)]],cred&&cred.key?"O aparelho será migrado preservando a chave e a identificação anteriores.":"Abra a janela de pareamento no Termux do bot verdadeiro e toque em Iniciar.","Continuar",function(){
    if(cred&&cred.key)return registrarV2(a,raw,antes,g,cred,estado);
    iniciarNovo(a,raw,antes,g,estado)
   })
  },campo)
 }catch(e){if(ativo(g))recusar("Não consegui obter a identidade v2. A configuração atual foi preservada.")}
}
async function proporV2(r,g){
 if(!window.crypto||!crypto.subtle||!navigator.locks||!navigator.locks.request)return recusar("Este navegador não oferece os recursos de segurança.");
 var a=r.anuncio,raw,estado,antes=CRED.foto(CAMPOS),cred=CRED.atual();
 try{raw=CRED.v2Raw();estado=CRED.v2()}catch(e){return recusar("Registro de segurança inválido; não vou usar o registro anterior.")}
 if(!antes||!contexto(raw,antes,g)||!cred)return recusar("A configuração está sendo alterada em outra aba.");
 if(estado&&estado.disabled)return recusar("A conexão v2 foi desligada. Saia e apague os dados locais para iniciar novo pareamento.");
 if(estado){
  var n=await PairV2.anuncio(a,estado,location.origin,tempo());if(!ativo(g))return;
  if(!n)return recusar("Assinatura desconhecida, anúncio repetido ou vencido.");
  var extra=null,check=null;
  if(estado.pendente&&!estado.pendente.confirmou){extra=criar("label",null,"display:block;margin-top:12px");check=criar("input");check.type="checkbox";check.id="v2-recuperar-troca";extra.appendChild(check);extra.appendChild(criar("span"," Já autorizei a chave individual no Termux físico. Recuperar essa chave também."));}
  return mostrar("Novo endereço assinado",[["Anterior",nomeServidor(estado.base)],["Novo",nomeServidor(n.base)]],"O app conferiu a assinatura localmente. Nenhuma chave foi enviada ao endereço novo."+(estado.pendente&&estado.pendente.confirmou?" Uma autorização pendente já confirmada poderá ser recuperada com nova prova assinada do bot.":""),"Confirmar mudança",function(){
   if(check&&check.checked){confirmarLock(g,function(){if(!contexto(raw,antes,g))return recusar("A configuração mudou.");var e={...estado,pendente:{...estado.pendente,confirmou:true}};if(!CRED.commitV2(raw,e))return recusar("Não consegui registrar a recuperação.");registrarV2(a,CRED.v2Raw(),antes,g,cred,e)})}
   else registrarV2(a,raw,antes,g,cred,estado)
  },extra)
 }
 // Nenhum pin ainda. Somente consultar chave pública, jamais enviar credenciais antes da prova física.
 mostrar("Configurar conexão segura",[["Servidor",nomeServidor(a.base)]],"Para continuar, tenha acesso ao Termux físico do bot. Primeiro consulte a identidade pública, depois compare-a com a impressão completa exibida no Termux.","Conferir identidade",function(){abrirPin(a,raw,antes,g,cred)})
}
// Fase 2: credencial individual do mesmo aparelho, journal durável antes de POST.
// Se o servidor aprovou e a gravação final falhar, o segredo pendente sobrevive para retomada.
// A chave comum dos outros aparelhos não é modificada por esta operação.
function fase2Estado(raw,g){if(!ativo(g)||CRED.v2Raw()!==raw)return null;try{var a=CRED.v2();return a&&!a.disabled&&a.pendente?a:null}catch(e){return null}}
function fase2Par(a){var p=a.pendente;return {site:location.origin,base:p.base,dev:p.dev,h:p.h,nonce:p.nonce,expiry:p.expiry}}
function fase2Erro(m){mostrar("Pareamento pendente",[],m+" A chave individual pendente foi preservada para retomar em Aparelhos. A credencial ativa não foi substituída.")}
function fase2Commit(raw,a,g){return ativo(g)&&CRED.commitV2(raw,a)}
function fase2Final(raw,g,semGrant){
 confirmarLock(g,async function(){
  var a=fase2Estado(raw,g);if(!a)return fase2Erro("A configuração mudou.");
  var p=a.pendente,pr=p.prova;
  if(!p.confirmou||!pr||pr.base!==a.base||!await PairV2.concessao(pr.grant,{site:location.origin,base:a.base,dev:p.dev,h:p.h,nonce:pr.nonce,expiry:pr.expiry},a,location.origin,tempo()))return fase2Confirmar(raw,g);
  var c={key:p.key,dev:p.dev,nome:a.nome};
  try{if(!await comprovar(a.base,c))throw Error("não autorizado")}catch(e){
   if(!ativo(g))return;
   // Não apaga segredo: pode ser indisponibilidade ou servidor ainda não autorizado.
   return mostrar("Troca individual ainda não confirmada",[["Servidor",nomeServidor(a.base)]],"O registro local permanece na configuração. Abra nova janela no Termux e, se o pedido ainda não foi aprovado, solicite novamente usando a mesma chave pendente.","Tentar novamente",function(){fase2Post(raw,g)})
  }
  if(!fase2Estado(raw,g))return fase2Erro("A configuração mudou.");
  if(pr.expiry<=tempo())return fase2Confirmar(raw,g);
  if(!fase2Commit(raw,{...a,key:p.key,modo:"paired",pendingNew:false,revogado:false,pendente:null},g))return fase2Erro("O servidor reconheceu a chave nova, mas não consegui concluir a gravação local.");
  if(a.pendingNew){try{Object.keys(localStorage).filter(function(k){return /^(bc_|bot-job-|bx_)/.test(k)}).forEach(function(k){localStorage.removeItem(k)})}catch(e){}}location.reload()
 })
}
function fase2Confirmar(raw,g){
 var a=fase2Estado(raw,g);if(!a)return fase2Erro("A configuração mudou.");
 mostrar("Recuperar a chave individual",[["Servidor fixado",nomeServidor(a.base)]],"Se você já aprovou este aparelho no Termux, toque em Recuperar. O app pedirá primeiro uma nova prova assinada da aprovação à identidade fixada. Nenhum segredo será enviado antes dessa prova.","Recuperar",function(){
  confirmarLock(g,async function(){var atual=fase2Estado(raw,g);if(!atual)return fase2Erro("A configuração mudou.");
   var p=atual.pendente,nonce=segredoHex(16),r;
   try{r=await requisitar(atual.base,"/app/recuperar-v2",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({dev:p.dev,h:p.h,nonce:nonce})})}catch(e){}
   if(!fase2Estado(raw,g))return fase2Erro("A configuração mudou.");
   if(!r||!await PairV2.concessao(r,{site:location.origin,base:atual.base,dev:p.dev,h:p.h,nonce:nonce,expiry:r.expiry},atual,location.origin,tempo()))
    return mostrar("Aprovação ainda não comprovada",[],"Não há prova assinada de autorização para a chave pendente. O segredo foi preservado e não foi enviado. Abra nova janela no Termux para repetir o pedido com a mesma chave.","Tentar novamente",function(){fase2Post(raw,g)});
   if(!fase2Estado(raw,g))return fase2Erro("A configuração mudou.");
   if(!fase2Commit(raw,{...atual,pendente:{...p,confirmou:true,prova:{base:atual.base,nonce:nonce,expiry:r.expiry,grant:r}}},g))return fase2Erro("Não consegui registrar a aprovação assinada.");
   fase2Final(CRED.v2Raw(),g,true)
  })
 })
}
async function fase2Mostrar(raw,g,msg){
 var a=fase2Estado(raw,g);if(!a)return fase2Erro("A configuração mudou.");
 var p=fase2Par(a);
 if(p.base!==a.base||!/^[0-9a-f]{32}$/.test(p.nonce||"")||!Number.isSafeInteger(p.expiry)||p.expiry<=tempo())return fase2Confirmar(raw,g);
 var codigo=await selecionador(p,a);if(!fase2Estado(raw,g))return;
 mostrar(a.pendingNew?"Autorizar este aparelho no Termux":"Trocar para chave individual",[["Código do aparelho",codigo.slice(0,4)+" "+codigo.slice(4)],["Servidor",nomeServidor(a.base)]],(msg||"")+"Digite o código no Termux, autorize este aparelho e depois confira a aprovação. A chave pendente já está protegida contra perda por recarga.","Conferir aprovação",async function(){
  var atual=fase2Estado(raw,g);if(!atual)return fase2Erro("A configuração mudou.");
  if(p.expiry<=tempo())return fase2Confirmar(raw,g);
  try{
   var j=await requisitar(p.base,"/app/pareamento-v2?dev="+p.dev+"&nonce="+p.nonce);
   if(!fase2Estado(raw,g))return;
   if(!await PairV2.concessao(j,p,atual,location.origin,tempo()))return fase2Mostrar(raw,g,"A aprovação assinada ainda não foi confirmada. ");
   confirmarLock(g,function(){var a=fase2Estado(raw,g);if(!a||p.expiry<=tempo())return fase2Erro("A aprovação venceu.");
    if(!fase2Commit(raw,{...a,pendente:{...a.pendente,confirmou:true,prova:{base:p.base,nonce:p.nonce,expiry:p.expiry,grant:j}}},g))return fase2Erro("Não consegui registrar a aprovação.");
    fase2Final(CRED.v2Raw(),g,false)
   })
  }catch(e){if(ativo(g))fase2Mostrar(raw,g,"Não consegui conferir a aprovação. ")}
 })
}
function fase2Post(raw,g){
 confirmarLock(g,async function(){
  var a=fase2Estado(raw,g);if(!a)return fase2Erro("A configuração mudou.");
  // Journal já persistido. Marca tentativa antes do POST; repetição usa o mesmo dev/hash.
  var pend={...a.pendente,base:a.base,posted:true};
  if(!fase2Commit(raw,{...a,pendente:pend},g))return fase2Erro("Não consegui registrar a tentativa local. Nenhum pedido foi enviado.");
  var salvo=CRED.v2Raw();
  try{
   var j=await requisitar(a.base,"/app/parear-v2",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({dev:pend.dev,h:pend.h,nome:a.nome})});
   if(!/^[0-9a-f]{32}$/.test(j.nonce||"")||!Number.isSafeInteger(j.expiry)||j.expiry<=tempo()||j.expiry>tempo()+310)throw Error("pedido inválido");
   var z=fase2Estado(salvo,g);if(!z)return fase2Erro("A configuração mudou.");
   if(!fase2Commit(salvo,{...z,pendente:{...pend,nonce:j.nonce,expiry:j.expiry}},g))return fase2Erro("Pedido enviado, mas não consegui guardar a resposta. Retome para consultar a mesma chave.");
   fase2Mostrar(CRED.v2Raw(),g,"")
  }catch(e){if(ativo(g))fase2Erro("Não consegui iniciar o pedido. Abra a janela no Termux e retome.")}
 })
}
window.__parearRotacaoV2=function(){
 var g=++geracao;if(aberto){aberto.remove();aberto=null}
 var raw,a;try{raw=CRED.v2Raw();a=CRED.v2()}catch(e){return recusar("Registro de segurança inválido.")}
 if(!a||a.disabled)return recusar("Primeiro migre a identidade para v2.");
 if(a.pendingNew&&a.revogado&&!a.pendente)return mostrar("Iniciar novo pareamento?",[],"A revogação assinada foi confirmada. Abra uma janela no Termux para criar outro identificador.","Iniciar",function(){criarNovoJournal(raw,g,a,CRED.foto(CAMPOS))});
 if(a.modo==="paired"&&!a.pendente)return recusar("Este aparelho já usa chave individual.");
 if(a.pendente){if(a.pendente.nonce&&a.pendente.expiry>tempo()&&a.pendente.base===a.base)return fase2Mostrar(raw,g,"");
  if(a.pendente.posted)return fase2Confirmar(raw,g);
  return mostrar("Retomar troca individual",[],"Abra a janela de pareamento no Termux. A chave pendente já está salva, nenhum outro aparelho será alterado.","Iniciar",function(){fase2Post(raw,g)})}
 mostrar("Criar chave individual para este aparelho?",[["Servidor fixado",nomeServidor(a.base)]],"Abra uma janela de pareamento no Termux. Os demais aparelhos continuarão usando a chave anterior até suas próprias migrações. A chave individual é salva localmente antes do pedido.","Iniciar",function(){
  confirmarLock(g,async function(){
   if(CRED.v2Raw()!==raw)return recusar("A configuração mudou.");
   var k=segredoHex(32),h=await shaHex(k);if(!ativo(g)||CRED.v2Raw()!==raw)return;
   if(!fase2Commit(raw,{...a,pendente:{key:k,h:h,dev:a.dev,base:a.base,posted:false,confirmou:false,nonce:null,expiry:null}},g))return recusar("Não consegui guardar o journal da troca; nenhum pedido foi enviado.");
   fase2Post(CRED.v2Raw(),g)
  })
 })
};
// Somente uma revogação local explícita, comprovada pelo servidor pinado, permite abandonar ID/segredo pendente.
window.__descartarPareamentoV2=function(){
 var g=++geracao;if(aberto){aberto.remove();aberto=null}
 var raw,a;try{raw=CRED.v2Raw();a=CRED.v2()}catch(e){return recusar("Registro de segurança inválido.")}
 if(!a||!a.pendente)return recusar("Não há pedido pendente.");
 mostrar("Revogação local exigida",[["Identificador a revogar no Termux",a.dev]],"No Termux do bot verdadeiro, revogue explicitamente esse identificador. Depois confira a revogação assinada. Até lá, o segredo pendente não será apagado e outro identificador não será criado.","Conferir revogação",function(){
  confirmarLock(g,async function(){
   var z=fase2Estado(raw,g);if(!z)return fase2Erro("A configuração mudou.");
   var nonce=segredoHex(16),r;try{r=await requisitar(z.base,"/app/revogacao-v2?dev="+z.dev+"&nonce="+nonce)}catch(e){}
   if(!fase2Estado(raw,g))return;
   if(!r||!await PairV2.revogacao(r,{site:location.origin,base:z.base,dev:z.dev,nonce:nonce},z,location.origin,tempo()))return fase2Erro("O bot não comprovou a revogação.");
   // Tombstone já é durável no servidor. Só agora o app pode descartar os segredos.
   if(!fase2Estado(raw,g)||!fase2Commit(raw,{v:2,key:"",pendingNew:true,modo:"novo-pendente",dev:"",nome:z.nome,base:z.base,pin:z.pin,spki:z.spki,seq:z.seq,revogado:true,pendente:null},g))return fase2Erro("Não consegui registrar a revogação.");
   mostrar("Revogação comprovada",[],"O antigo identificador não será mais utilizado. Pode iniciar um novo pareamento.","Iniciar novo",function(){window.__parearRotacaoV2()})
  })
 })
};
function receber(){
 try{
  var novo=lerV2(location.hash),r=novo||analisar(location.hash);if(!r)return;
  // Tira a chave da barra de endereço e do histórico, mesmo se a pessoa cancelar.
  history.replaceState(null,"",location.pathname);
  var g=++geracao;if(aberto){aberto.remove();aberto=null}
  if(r.erro)recusar(r.erro);else if(novo)proporV2(r,g);else propor(r,g)
 }catch(e){}
}
receber();window.addEventListener("hashchange",receber);
})();
