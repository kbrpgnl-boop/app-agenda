# Como editar o app Agenda

O código-fonte está em `src/`. O arquivo publicado ainda é **um único `index.html`**.
CSS, scripts e marcação mantêm a ordem e os escopos anteriores; o navegador não
baixa os arquivos de `src/`. O service worker e seu cache não mudam com esta reorganização. A versão 27
introduz a seleção independente da Escala Fixa e mantém a distribuição em um HTML.

## Edição e testes

Requisito: Node.js 18 ou mais recente. Não há `npm install`, pacote externo,
credenciais ou chamadas a serviços reais nos testes.

1. Edite o arquivo correspondente em `src/`.
2. Execute `node build.cjs` para regenerar `index.html`.
3. Execute `node check.cjs` para verificar a saída e rodar os testes.
4. Confira o diff de fontes e do HTML gerado. Não edite o HTML gerado à mão.

Comando para CI: `node check.cjs`. Ele não grava, não implanta e não liga
integrações do app. Para testar só se fontes e saída coincidem:
`node build.cjs --check`.

## Onde alterar cada parte

| Parte | Fontes |
| --- | --- |
| Estrutura da tela | `interface.html` |
| Estilos | `estilo-*.css`, separados por região da interface |
| Calendário, filtros e vistos | `calendario-estado.js`, `calendario-visualizacao.js`, `calendario-eventos.js` |
| Credenciais do bot (foto única por requisição) | `credenciais-bot.js` |
| Links de configuração (chave, servidor, planilhas) e confirmação | `links-configuracao.js` |
| Sincronização, autenticação e Google direto | `sincronizacao-google.js` |
| Escala fixa | `escala-fixa.js` |
| Seleção de planilhas, fila, cópia offline | `planilhas-selecao.js`, `planilhas-fila-cache.js` |
| Gastos, períodos e resumo | `financas-periodos.js`, `gastos-interface.js` |
| Salário anual e leitor legado | `salario-anual.js`, `salario-legado.js` |
| Configuração e Bot do celular | `preferencias.js`, `bot-interface.js` |

Os marcadores `@@INCLUDE:arquivo@@` em `src/interface.html` definem a ordem de
montagem. Os arquivos são trechos de fonte, não módulos ES independentes:
mantenha a ordem e os escopos compartilhados. O gerador não reescreve os trechos.

## O que foi verificado

O HTML servido em uma rota local equivalente à do GitHub Pages foi comparado
byte a byte com o build. Os testes validam a sintaxe dos scripts, a versão,
Google direto sem túnel, vistos e isolamento da cópia local, salário anual
12+2, distinção entre gastos zerados e sem aba, além de fallback offline e
isolamento do cache do service worker e a seleção da Escala Fixa independente.
Dados de teste são sintéticos. O teste
local não reproduz o layout real do Android, login Google ou um Termux em
produção.

Na extração inicial, o HTML v26 tinha 241.589 bytes, SHA-256
`2fbc6f66cf09108a1e0b86b94d0a59f05bfb6cd986f63cbd549bd5dd87b45f39`.
A versão 27 é gerada a partir dos 28 arquivos de `src/`. O HTML gerado tem
240.818 bytes e SHA-256 `d4767f6f500b68d5384b435cd35c7fe48a270ca4c29cecbe2bce91ccc7f67031`.
Preserve o service worker e os demais arquivos de implantação existentes.
Nunca publique configurações particulares ou os instaladores do bot neste repositório.

## Homologação — antes de publicar

A branch `homologacao` é independente da produção (`main`). Nunca configure o GitHub Pages para servir essa branch. Teste a alteração e o HTML final juntos, a partir da mesma revisão; não promova separadamente arquivos de fonte e HTML.

1. Atualize `homologacao` a partir da revisão atual de `main`.
2. Edite as fontes, gere o HTML com `node build.cjs` e execute `node check.cjs`.
3. Envie o conjunto completo para `homologacao` e aguarde a verificação **App completo em Chromium**. Ela abre o HTML real numa origem localhost isolada em um navegador com viewport móvel, com datas e respostas de teste, sem Google, Telegram ou Sinapse reais. Um erro de JavaScript ou navegação reprovam o teste. O modo sem conexão é testado com respostas externas bloqueadas; o cache do service worker é verificado pelo teste específico.
4. Só após os testes passarem, revise o diff, obtenha a aprovação da versão e promova a mesma revisão (fontes, HTML, version.json e testes) para `main`. Confira o deploy do GitHub Pages e repita os atalhos principais no app publicado. Não use a conta pessoal para testar o ambiente.
5. Em caso de regressão, não publique outra alteração sem verificar novamente a versão inteira. Preserve um commit de produção anterior conhecido.

Para replicar a homologação localmente:
```sh
npm ci --ignore-scripts --no-audit --no-fund
npx playwright install chromium --with-deps --only-shell
npm test
```

O teste de navegador usa somente planilhas, horários, chaves e tokens fictícios. Não exporte credenciais, dumps de agenda ou dados do bot para GitHub. Login real no Android, rede do HC e Termux em produção ainda são verificações separadas.
