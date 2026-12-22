"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const html=fs.readFileSync(process.argv[2]||__dirname+"/index.html","utf8");
const main=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(x=>x.startsWith('!function(){"use strict";'));
assert(main,"Não encontrou script principal.");
// Use the complete generated script, preserving real lexical scopes. Function
// declarations must already be visible in its outer scope before DOM startup.
const probe=main.replace('!function(){"use strict";','!function(){"use strict"; globalThis.result=[typeof NavDoubleTap,typeof NavFinancialMode,typeof NavRestore,typeof NavStore,typeof NavPickCycle,typeof NavResetFinance];return;');
const ctx=vm.createContext({});
vm.runInContext(probe,ctx);
assert.deepEqual(Array.from(ctx.result),Array(6).fill("function"),"Funções de navegação precisam estar no escopo principal, não dentro de Ajustes.");
console.log("OK: seis funções visíveis no escopo real do script principal.");
