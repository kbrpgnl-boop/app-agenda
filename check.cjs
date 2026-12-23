"use strict";
const {spawnSync}=require("node:child_process");
const path=require("node:path");
for(const [file,...args] of [["build.cjs","--check"],["test-efetivos.cjs"],["test-app.cjs"],["test-vistos.cjs"],["test-offline.cjs"],["test-fixa.cjs"],["test-fixa-render.cjs"],["test-navegacao.cjs"],["test-escopo-navegacao.cjs"],["test-aprovacao.cjs"],["test-sync-coalesce.cjs"],["test-sync-inteligente.cjs"],["test-aut1-planilha-rollback.cjs"],["test-auth-redirect-v41.cjs"],["test-reparos-v42.cjs"],["test-vagas-fixas.cjs"],["test-pareamento-v2.cjs"]]){
  const result=spawnSync(process.execPath,[path.join(__dirname,file),...args],{stdio:"inherit"});
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status??1);
}
