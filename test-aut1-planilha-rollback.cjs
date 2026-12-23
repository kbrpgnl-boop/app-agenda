"use strict";
// Exercita somente as funções revisadas de credenciais e rollback em armazenamento fictício.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"src/links-configuracao.js"),"utf8"),start=src.indexOf("function por("),end=src.indexOf("function nomeServidor("),code=fs.readFileSync(path.join(__dirname,"src/credenciais-bot.js"),"utf8");
const campos=["bk","bu","dv","dn","gid","sid"],old=["chave-ficticia-123456789","https://bot-ficticio.trycloudflare.com","a".repeat(32),"Teste","planilha-ficticia-atual",""];
for(const failure of ["gid","sid"]){
 const storage=new Map(campos.map((k,i)=>[k,old[i]]));let reading=false,changes=[],snaps=[];
 function observe(k){changes.push(k);if(!reading){reading=true;snaps.push(scope.window.__bot_cred.atual());reading=false}}
 const scope={navigator:{userAgent:"Test"},window:{},CAMPOS:campos,localStorage:{getItem:k=>storage.get(k)||null,setItem(k,v){if(k===failure&&v==="planilha-ficticia-nova")throw Error("falha simulada");storage.set(k,v);observe(k)},removeItem(k){storage.delete(k);observe(k)}}};
 vm.createContext(scope);vm.runInContext(code,scope);scope.CRED=scope.window.__bot_cred;vm.runInContext(src.slice(start,end),scope);
 assert.equal(vm.runInContext('gravar({gid:"planilha-ficticia-nova",sid:"planilha-ficticia-nova"})',scope),false);
 assert(!changes.some(k=>["bk","bu","dv","dn"].includes(k)));
 assert(snaps.every(c=>c.key===old[0]&&c.base===old[1]&&c.dev===old[2]));
 for(let i=0;i<campos.length;i++)assert.equal(storage.get(campos[i])||"",old[i]);
}
console.log("OK: falha gid/sid restaura planilhas sem alterar credenciais, mesmo durante rollback.");
