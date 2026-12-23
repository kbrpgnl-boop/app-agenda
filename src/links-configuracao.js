// Links de configuração (#k: chave, #u: servidor, #g:/#s: planilhas).
// Um link é só um pedido: nada é gravado nem enviado antes da confirmação na tela.
(function(){
var CRED=window.__bot_cred,LOCAL=CRED.LOCAL,CAMPOS=["bk","bu","dv","dn","gid","sid"],aberto=null;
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
 try{
  if(mexeNaChave)por("bk","");
  // Outro bot: recebe uma identificação nova, gravada antes do endereço dele.
  if(p.novaIdentidade){por("dn","");por("dv",CRED.novaId())}
  if(p.desligar)por("bu","");
  if(p.chave)por("bu",p.alvo===LOCAL?"":p.alvo);
  if(p.gid)por("gid",p.gid);if(p.sid)por("sid",p.sid);
  if(p.novaIdentidade||mexeNaChave){
   // Histórico financeiro é vinculado à chave, servidor e aparelho; limpa
   // em toda troca/desconexão, restaurando somente se a transação falhar.
   // Demais cópias e tarefas seguem a regra anterior de nova identidade.
   copias=Object.keys(localStorage).filter(function(k){return /^agenda-holerite-v1:/.test(k)||p.novaIdentidade&&/^(bc_|bot-job-)/.test(k)}).map(function(k){return [k,localStorage.getItem(k)]});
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
function mostrar(titulo,itens,texto,rotulo,acao){
 if(aberto)aberto.remove();
 var d=aberto=criar("dialog",null,"box-sizing:border-box;width:min(92vw,420px);max-height:86vh;overflow:auto;padding:18px;border:0;border-radius:18px;background:var(--sheet,#fff);color:var(--fg,#111);font:15px/1.4 system-ui,sans-serif");
 d.id="link-config";d.setAttribute("aria-labelledby","link-config-t");
 var t=criar("h2",titulo,"margin:0 0 12px;font-size:18px");t.id="link-config-t";d.appendChild(t);
 itens.forEach(function(x){var l=criar("div",null,"margin:0 0 9px;overflow-wrap:anywhere");l.appendChild(criar("div",x[0],"font-size:12px;color:var(--mut,#666)"));l.appendChild(criar("b",x[1]));d.appendChild(l)});
 d.appendChild(criar("p",texto,"margin:12px 0 0"));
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
function propor(r){
 var p=plano(r);if(!p)return;
 if(p.erro)return recusar(p.erro);
 mostrar(p.desligar?"Desconectar o bot?":"Um link quer mudar a configuração",linhas(p),avisoDe(p),p.desligar?"Desconectar":"Confirmar mudança",function(){
  // Serializa confirmação e gravação entre abas. Sem esse recurso, não troca credenciais.
  if(!navigator.locks||!navigator.locks.request)return recusar("Este navegador não permite uma alteração segura. Atualize-o.");
  navigator.locks.request("agenda-config-bot",function(){
   // Revalida DENTRO da trava; outra aba pode ter confirmado enquanto esta aguardava.
   var f=CRED.foto(CAMPOS);
   if(!f||CAMPOS.some(function(k,i){return k!=="dv"&&k!=="dn"&&f[i]!==p.antes[k]}))return propor(r);
   if(!gravar(p))return recusar("Não consegui salvar a configuração.");
   location.reload()
  }).catch(function(){recusar("Não consegui salvar a configuração.")})
 })
}
function receber(){
 try{
  var r=analisar(location.hash);if(!r)return;
  // Tira a chave da barra de endereço e do histórico, mesmo se a pessoa cancelar.
  history.replaceState(null,"",location.pathname);
  if(r.erro)recusar(r.erro);else propor(r)
 }catch(e){}
}
receber();window.addEventListener("hashchange",receber);
})();
