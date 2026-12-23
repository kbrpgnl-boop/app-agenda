// Credenciais do bot: chave, servidor e identidade são lidos sempre juntos, em uma foto imutável.
// Cada requisição usa uma única foto; a resposta só vai para caches se a foto ainda valer.
(function(){
var LOCAL="http://127.0.0.1:8765";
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
  var f=foto(["bk","bu","dv","dn"]);
  if(f&&f[0]&&!f[2]){localStorage.setItem("dv",novaId());f=foto(["bk","bu","dv","dn"])}
  return f&&Object.freeze({key:f[0],base:f[1]||LOCAL,dev:f[2],nome:f[3]||nomePadrao()})
 }catch(e){return null}
}
// O nome é só um rótulo: renomear o aparelho não invalida uma operação em andamento.
function vale(c){var a=atual();return !!(a&&c&&a.key===c.key&&a.base===c.base&&a.dev===c.dev)}
function cabecalhos(c){return {"X-Key":c.key,"Content-Type":"application/json","X-Dev":c.dev,"X-Nome":encodeURIComponent(c.nome)}}
window.__bot_cred={LOCAL:LOCAL,foto:foto,novaId:novaId,atual:atual,vale:vale,cabecalhos:cabecalhos,
 MUDOU:"A conexão do bot mudou. Feche e abra o app."};
})();
