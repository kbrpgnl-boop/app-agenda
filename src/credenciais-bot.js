// Credenciais do bot: chave, servidor e identidade são lidos sempre juntos, em uma foto imutável.
// Cada requisição usa uma única foto; a resposta só vai para caches se a foto ainda valer.
(function(){
var LOCAL="http://127.0.0.1:8765",V2="agenda-bot-v2";
function v2Raw(){return localStorage.getItem(V2)}
function v2(){
 var raw=v2Raw();if(raw===null)return null;var a=JSON.parse(raw);
 if(a.v!==2)throw Error("registro v2 inválido");if(a.disabled===true)return a;
 if(!/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(a.base||"")||!a.pin||!a.spki||!Number.isSafeInteger(a.seq)||a.seq<1)throw Error("registro v2 inválido");
 if(a.pendingNew===true){
  if(a.key!==""||(!a.pendente&&!a.revogado)||a.pendente&&a.revogado)throw Error("journal novo inválido")
 }else if(!/^[\w-]{20,200}$/.test(a.key||"")||typeof a.dev!=="string"||!/^[A-Za-z0-9_-]{8,40}$/.test(a.dev))throw Error("registro v2 inválido");
 if(a.pendente&&(!/^[0-9a-f]{64}$/.test(a.pendente.key||"")||!/^[0-9a-f]{64}$/.test(a.pendente.h||"")||a.pendente.dev!==a.dev||!/^[0-9a-f]{32}$/.test(a.dev||"")&&a.pendingNew))throw Error("journal v2 inválido");
 return a
}
function commitV2(raw,a){if(v2Raw()!==raw)return false;try{localStorage.setItem(V2,JSON.stringify(a))}catch(e){return false}return true}
function limparLegado(){["bk","bu","dv","dn"].forEach(function(k){try{localStorage.removeItem(k)}catch(e){}})}
// Outra aba pode gravar entre duas leituras: só aceita quando duas passagens seguidas são iguais.
function foto(campos){
 function passada(){return campos.map(function(k){return localStorage.getItem(k)||""})}
 for(var n=0,a=passada(),b;n<8;n++,a=b){b=passada();if(b.every(function(v,i){return v===a[i]}))return b}
 return null
}
function novaId(){return (window.crypto&&crypto.randomUUID?crypto.randomUUID().replace(/-/g,""):Math.random().toString(36).slice(2)+Date.now().toString(36)).slice(0,32)}
function nomePadrao(){var u=navigator.userAgent||"";return /Android/.test(u)?"Android":/iPhone|iPad/.test(u)?"iPhone":"Computador"}
// null = não foi possível ler um conjunto coerente; key vazia = sem bot configurado.
function atual(){
 try{
  var a=v2();if(a)return Object.freeze(a.disabled||a.pendingNew?{key:"",base:LOCAL,dev:"",nome:nomePadrao()}:{key:a.key,base:a.base,dev:a.dev,nome:a.nome||nomePadrao()});
  var f=foto(["bk","bu","dv","dn"]);
  if(f&&f[0]&&!f[2]){localStorage.setItem("dv",novaId());f=foto(["bk","bu","dv","dn"])}
  return f&&Object.freeze({key:f[0],base:f[1]||LOCAL,dev:f[2],nome:f[3]||nomePadrao()})
 }catch(e){return null}
}
// O nome é só um rótulo: renomear o aparelho não invalida uma operação em andamento.
function vale(c){var a=atual();return !!(a&&c&&a.key===c.key&&a.base===c.base&&a.dev===c.dev)}
function cabecalhos(c){return {"X-Key":c.key,"Content-Type":"application/json","X-Dev":c.dev,"X-Nome":encodeURIComponent(c.nome)}}
window.__bot_cred={LOCAL:LOCAL,foto:foto,novaId:novaId,atual:atual,vale:vale,cabecalhos:cabecalhos,
 v2:v2,v2Raw:v2Raw,commitV2:commitV2,limparLegado:limparLegado,
 MUDOU:"A conexão do bot mudou. Feche e abra o app."};
})();
