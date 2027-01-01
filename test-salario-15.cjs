// Salário com 15 meses na tela e mês extra que some numa leitura. Dados fictícios, sem rede. node test-salario-15.cjs [pasta src]
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),p=process.argv[2]||path.join(__dirname,'src');
const T=fs.statSync(p).isDirectory()?fs.readdirSync(p).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(p,f),'utf8')).join('\n;\n'):fs.readFileSync(p,'utf8');
const fn=n=>{const m=new RegExp('(?:^|\\n|;|\\})((?:async )?function '+n+'\\()').exec(T);if(!m)throw Error('sem '+n);const i=m.index+m[0].length-m[1].length;let k=T.indexOf('{',i),d=0;for(;k<T.length;k++){if(T[k]==='{')d++;if(T[k]==='}'&&--d===0)break}return T.slice(i,k+1)};
const linha=x=>T.split('\n').find(l=>l.startsWith(x));
const real=['GAnnual','GVS','GLegacyBlocks','GPeriodNav','GPeriodDialog','GSw','GGo','NavFinancialMode','NavRestore','NavStore','GKey2','GTabCache','GStored','GCopyOrder','GStoreConfirmed','GDenied','GCl','Gf'].map(fn).join('\n');
const base=`var h=(t,c,x)=>{var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};var M=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"],GMonthNames=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"],ue=String,Gm=String,d=x=>String(x).padStart(2,"0");
var GNorm=x=>String(x).trim().toLowerCase(),GPE=[],Ue=x=>parseFloat(String(x).replace(/\\./g,"").replace(",",".")),GINFO=(e,x,n)=>{e.appendChild(h("p","info",x));if(n)e.appendChild(n)},GOff=()=>{},GRetry=()=>null,GVal=(D,t,r,c)=>h("b","val",Gf(D,r,c)),GRow=()=>{},GAg=()=>null,GAgB=()=>h("i"),GAgH=()=>null,Gcalc=()=>false,se=()=>{},P=()=>{},wm=()=>{},GRecords=()=>[],GPreNext={},GConfirmedAt={},GUnsaved={};
var b={page:"sal",salm:"sal"},GS={d:{},tabs:[],title:""},navSavedFinance=null,navLastTap=null,sel="W27";var GID=()=>sel,GCh=id=>{sel=id;GS.d={}};
function C(){return document.getElementById("sal")}var mostra=()=>{var e=C();e.textContent="";GVS(e)};var Re=mostra;`;
const arquivo=(ano,o={})=>{const f=Array.from({length:613},()=>Array(12).fill('')),nomes=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
 const bloco=(r,n,a,st,v)=>{f[r][0]='Mês - '+n+' '+a;f[r][5]=st;f[r+1][0]='Total';f[r+1][3]=v;f[r+2][0]='Instituição';f[r+3][0]='Local A';f[r+3][1]='2';f[r+4][0]='Total Plantões';f[r+4][1]='2'};
 f[318][5]='SALARIO_ANUAL_V1';for(let i=0;i<14;i++)if(!(o.umaPrevia&&i===13))bloco(319+i*21,nomes[i%12],ano+(i>11?1:0),i>11?'Prévia pela agenda':'Projeção',ano+(i>11?1:0)+'/'+(i%12+1));
 if(!o.semAnterior){f[297][5]='SALARIO_ANTERIOR_V1';bloco(298,'Dezembro',o.anteriorErrado?ano:ano-1,'Registrado','anterior')}
 return {f,r:f}};
const A={w27:arquivo(2027),w26:arquivo(2026),velha:arquivo(2027,{semAnterior:1}),ruim:arquivo(2027,{anteriorErrado:1}),uma:arquivo(2027,{umaPrevia:1})};
(async()=>{const br=await chromium.launch(),pg=await br.newPage();await pg.route('http://x.test/',r=>r.fulfill({contentType:'text/html',body:'<div id="sal"></div>'}));
 const abre=async(hoje)=>{await pg.goto('http://x.test/');await pg.addScriptTag({content:linha('var GANualNames=')+base+'var v="'+hoje+'";'+real})};
 let ok=0,ruim=0;const t=(n,x,visto)=>{x?ok++:ruim++;console.log(x?'PASSA':'FALHA',n,x?'':'| visto: '+JSON.stringify(visto))};
 const lido=(id,a,tit)=>pg.evaluate(([id,a,tit])=>{sel=id;GS.sid=id;GS.title=tit;GStoreConfirmed(GKey2(id,GTabCache('Salário')),a.f,a.r,Date.now());GS.d['Salário']=GCl('Salário',id);mostra()},[id,a,tit]);
 const tela=()=>pg.evaluate(()=>({t:(document.querySelector('.gcurrent-period b')||{textContent:''}).textContent.replace(' ▾','')||null,v:(document.querySelector('.big')||{}).textContent||null,i:[...document.querySelectorAll('.info')].map(x=>x.textContent)}));
 const lista=()=>pg.evaluate(()=>{const c=document.querySelector('.gcurrent-period');if(!c)return [];c.onclick();const l=[...document.querySelectorAll('.gcycle-card')].map(x=>x.querySelector('strong').textContent);document.querySelector('.gmod').remove();return l});
 const escolhe=n=>pg.evaluate(n=>{const cp=document.querySelector('.gcurrent-period');if(!cp)return false;cp.onclick();const c=[...document.querySelectorAll('.gcycle-card')].filter(x=>x.querySelector('strong').textContent===n)[0];if(!c){document.querySelector('.gmod').remove();return false}c.onclick();return true},n);
 const reabre=async(hoje,arq)=>{await pg.evaluate(()=>NavStore());await abre(hoje);await pg.evaluate(()=>{NavRestore();b.page='sal'});if(arq)await lido('W27',arq,'Gastos 2027');else await pg.evaluate(()=>{GS.sid='W27';GS.title='Gastos 2027';GS.d['Salário']=GCl('Salário','W27');mostra()})};
 const novo=async h=>{await abre(h);await pg.evaluate(()=>localStorage.clear())};let x,l;
 await novo('2027-03-10');await lido('W27',A.w27,'Gastos 2027');l=await lista();
 t('lista com 15 meses',l.length===15,l.length);t('1º é o dezembro anterior',l[0]==='Dezembro 2026',l[0]);t('12 meses do ano presentes',l.filter(n=>!/20\d\d/.test(n)).length===12,l);t('2 prévias no fim',l.slice(-2).join()==='Janeiro 2028,Fevereiro 2028',l.slice(-2));
 x=await tela();t('abre no mês de hoje',x.t==='Março 2027',x.t);
 t('toque no dezembro anterior abre o valor dele',await escolhe('Dezembro 2026')&&(await tela()).v==='anterior',await tela());
 await reabre('2027-03-10');x=await tela();t('reabrir pela cópia mantém o dezembro anterior',x.t==='Dezembro 2026',x);l=await lista();t('reabrir pela cópia mantém 15',l.length===15,l.length);
 await novo('2027-03-10');await lido('W27',A.w27,'Gastos 2027');await escolhe('Janeiro');await pg.evaluate(()=>{const p=document.querySelector('.gperiod-prev');if(!p.disabled)p.onclick()});x=await tela();t('seta antes de janeiro vai ao dezembro anterior',x.t==='Dezembro 2026',x.t);
 await pg.evaluate(()=>{b.gsk='2027-01';b.salY=2027;mostra();GSw(-1)});x=await tela();t('deslizar antes de janeiro também',x.t==='Dezembro 2026',x.t);
 await escolhe('Fevereiro 2028');x=await tela();t('2ª prévia abre',x.t==='Fevereiro 2028'&&x.v==='2028/2',x);await reabre('2027-03-10');x=await tela();t('reabrir mantém a 2ª prévia',x.t==='Fevereiro 2028',x);
 await novo('2026-12-31');await lido('W27',A.w27,'Gastos 2027');x=await tela();t('em 31/12/2026 a planilha 2027 abre em dezembro de 2026',x.t==='Dezembro 2026',x.t);
 await novo('2027-03-10');await lido('W27',A.velha,'Gastos 2027');l=await lista();t('cópia antiga sem o anterior mostra 14, sem erro',l.length===14,l.length);await lido('W27',A.w27,'Gastos 2027');l=await lista();t('depois da leitura nova passa a 15',l.length===15,l.length);
 await novo('2027-03-10');await lido('W27',A.w27,'Gastos 2027');await pg.evaluate(()=>{b.gsk='2026-12';b.salY=2026});await reabre('2027-03-10',A.velha);x=await tela();await lido('W27',A.w27,'Gastos 2027');x=await tela();t('escolha salva + cópia antiga: resolve ao ler de novo',x.t==='Dezembro 2026',x);
 await novo('2027-01-05');await pg.evaluate(()=>{sel='W26'});await lido('W26',A.w26,'Gastos 2026');await escolhe('Março');await pg.evaluate(()=>{window.Re=()=>{};if(/__nativeChooseYear/.test(GGo)){sel='W27';GS.d={};b.salY=null;b.gsk=null}else GGo('W27');window.Re=mostra});await lido('W27',A.w27,'Gastos 2027');x=await tela();t('trocar 2026 por 2027 abre a 2027',!!x.t&&/2027|2026/.test(x.t),x);
 await novo('2027-03-10');await lido('W27',A.ruim,'Gastos 2027');x=await tela();t('anterior com ano errado avisa',x.i.some(i=>/anterior indispon/i.test(i)),x.i);
 await novo('2027-03-10');await lido('W27',A.w27,'Gastos 2027');const ed=await pg.evaluate(()=>{const c=k=>{b.gsk=k;b.salY=+k.slice(0,4);mostra();return document.querySelectorAll('.gst').length};return [c('2026-12'),c('2027-03'),c('2028-01')]});t('só os meses do ano têm − e +',ed[0]===0&&ed[1]>0&&ed[2]===0,ed);
 // Mês extra escolhido e ausente na leitura seguinte (HOLD do Codex)
 const semNada=arquivo(2027,{semAnterior:1}),semPrev=arquivo(2027);for(const r of [571,592])semPrev.f[r][0]='';
 const curto=arquivo(2027);for(const i of [1,2])0;curto.f=curto.f.slice(0,84);curto.r=curto.f;curto.f[0][0]='Mês - Março';curto.f[1][0]='Total';curto.f[2][0]='Instituição';curto.f[3][0]='Local A';curto.f[4][0]='Total Plantões';
 for(const [k,esc,ruimF,n,hoje,cai] of [['sem o bloco','Dezembro 2026',semNada,14,'2027-03-10','Março 2027'],['bloco inválido','Dezembro 2026',A.ruim,14,'2026-12-31','Janeiro 2027'],['sem as prévias','Fevereiro 2028',semPrev,13,'2027-03-10','Março 2027'],['leitura antiga só com 84 linhas','Dezembro 2026',curto,1,'2027-03-10',null]]){
  for(const modo of ['aberto','reaberto sem internet']){
   await novo(hoje);await lido('W27',A.w27,'Gastos 2027');await escolhe(esc);
   if(modo==='aberto')await lido('W27',ruimF,'Gastos 2027');else{await pg.evaluate(([f])=>GStoreConfirmed(GKey2('W27',GTabCache('Salário')),f.f,f.r,Date.now()),[ruimF]);await reabre(hoje)}
   x=await tela();l=await lista();t(k+', '+modo+': meses continuam acessíveis, com aviso',l.length===n&&(!cai||x.t===cai)&&x.i.some(i=>i.startsWith(esc+' não veio')),{t:x.t,n:l.length,i:x.i});
   await pg.evaluate(()=>mostra());x=await tela();t(k+', '+modo+': aviso continua ao redesenhar',x.i.some(i=>i.startsWith(esc+' não veio')),x.i);
   await lido('W27',A.w27,'Gastos 2027');x=await tela();t(k+', '+modo+': volta ao mês escolhido quando reaparece',x.t===esc&&!x.i.some(i=>/não veio/.test(i)),x);
  }}
 await novo('2027-03-10');await lido('W27',A.w27,'Gastos 2027');await escolhe('Dezembro 2026');await lido('W27',semNada,'Gastos 2027');await escolhe('Maio');await lido('W27',A.w27,'Gastos 2027');x=await tela();t('se a pessoa escolheu outro mês, não muda sozinho',x.t==='Maio 2027',x.t);
 await novo('2027-03-10');await pg.evaluate(()=>{b.gsk='dez';b.salY=2026});await lido('W27',semNada,'Gastos 2027');x=await tela();t('pedido de outro ano continua recusado',!x.t&&x.i.some(i=>/não de 2026/.test(i)),x);
 await novo('2027-03-10');await pg.evaluate(()=>{b.gsk='2026-12';b.salY=2026;b.gskSid='W26'});await lido('W27',semNada,'Gastos 2027');x=await tela();t('escolha vinda de outra planilha continua recusada',!x.t&&x.i.some(i=>/não de 2026/.test(i)),x);
 console.log(ok+' passam, '+ruim+' falham');await br.close();process.exit(ruim?1:0)})().catch(e=>{console.error(e);process.exit(2)});
