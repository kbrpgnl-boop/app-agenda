// Protótipo independente, sem rede, sem credenciais, não integrado à v43.
// WebCrypto browser + Node. Chamador deve verificar pin físico e usar lock/commit atômico.
(function(root){
"use strict";
const b64u=b=>{let s="";for(const n of new Uint8Array(b))s+=String.fromCharCode(n);return btoa(s).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_")};
function unb64u(s,n){
 if(typeof s!=="string"||!s.match(/^[A-Za-z0-9_-]+$/)||s.length>2048)throw Error("base64url inválido");
 let b=Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),x=>x.charCodeAt(0));
 if(b64u(b)!==s||(n&&b.length!==n))throw Error("codificação não canônica");
 return b
}
const bytes=x=>new TextEncoder().encode(JSON.stringify(x));
const hex=(x,n)=>typeof x==="string"&&x.length===n&&/^[0-9a-f]+$/.test(x);
 // ID novo continua hex32; um ID legado não-hex só pode participar se for o MESMO ID
 // previamente autenticado, fixado e armazenado na fase 1. Nunca confiar em ID vindo da URL.
 const devPermitido=(dev,estado)=>hex(dev,32)||!!(estado&&estado.modo==="legacy"&&!estado.pendingNew&&estado.dev===dev&&typeof dev==="string"&&/^[A-Za-z0-9_-]{8,40}$/.test(dev));
const pinFormato=p=>{try{return unb64u(p,32).length===32}catch(e){return false}};
const baseValida=b=>typeof b==="string"&&/^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.trycloudflare\.com$/.test(b);
const siteValido=s=>typeof s==="string"&&/^https:\/\/[a-z0-9.-]+(?::[0-9]{1,5})?$/.test(s);
const inteiro=x=>Number.isSafeInteger(x)&&x>=0;
async function importaFixada(spki,pin){
 if(!pinFormato(pin))throw Error("pin inválido");
 const raw=unb64u(spki);let real=b64u(await crypto.subtle.digest("SHA-256",raw));
 if(real!==pin)throw Error("chave diverge da impressão física");
 return crypto.subtle.importKey("spki",raw,{name:"ECDSA",namedCurve:"P-256"},false,["verify"])
}
async function verificaChave(chave,assinatura,campos){
 try{return await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},chave,unb64u(assinatura,64),bytes(campos))}catch(e){return false}
}
// expectedSite e pinnedState são contexto local, não extraídos da URL. now em segundos.
async function anuncio(a,state,expectedSite,now){
 try{
  if(!state||!siteValido(expectedSite)||!baseValida(a.base)||a.site!==expectedSite||a.pin!==state.pin||
  !inteiro(a.seq)||!inteiro(state.seq)||a.seq<=state.seq||!inteiro(a.issued)||!inteiro(a.expires)||!inteiro(now)||
  a.issued>now+10||a.expires<=now||a.expires<=a.issued||a.expires-a.issued>3600)return null;
  let chave=await importaFixada(state.spki,state.pin);
  if(!await verificaChave(chave,a.sig,["escalacel-tunel-v2",expectedSite,a.base,a.seq,a.issued,a.expires,state.pin]))return null;
  return Object.freeze({pin:state.pin,spki:state.spki,base:a.base,seq:a.seq})
 }catch(e){return null}
}
async function concessao(resp,pedido,estado,expectedSite,now){
 try{
  if(!estado||!pedido||!siteValido(expectedSite)||pedido.site!==expectedSite||!baseValida(pedido.base)||pedido.base!==estado.base||
    !devPermitido(pedido.dev,estado)||!hex(pedido.h,64)||!hex(pedido.nonce,32)||!inteiro(now)||!inteiro(pedido.expiry)||pedido.expiry<=now||
    pedido.expiry>now+310||resp.status!=="aprovado"||resp.nonce!==pedido.nonce||resp.expiry!==pedido.expiry||pedido.consumido)return false;
  let chave=await importaFixada(estado.spki,estado.pin);
  return await verificaChave(chave,resp.sig,["esc-pair-v2",expectedSite,pedido.base,pedido.dev,pedido.h,pedido.nonce,pedido.expiry,"aprovado"])
 }catch(e){return false}
}
async function revogacao(resp,pedido,estado,expectedSite,now){
 try{
  if(!estado||!pedido||!siteValido(expectedSite)||pedido.site!==expectedSite||!baseValida(pedido.base)||pedido.base!==estado.base||
   !devPermitido(pedido.dev,estado)||!hex(pedido.nonce,32)||!inteiro(now)||!inteiro(resp.expiry)||resp.expiry<=now||resp.expiry>now+310||
   resp.status!=="revogado"||resp.dev!==pedido.dev||resp.nonce!==pedido.nonce)return false;
  let chave=await importaFixada(estado.spki,estado.pin);
  return await verificaChave(chave,resp.sig,["esc-revoke-v2",expectedSite,pedido.base,pedido.dev,pedido.nonce,resp.expiry,"revogado"])
 }catch(e){return false}
}
root.PairV2=Object.freeze({importaFixada,anuncio,concessao,revogacao,b64u});
})(typeof window!=="undefined"?window:globalThis);
