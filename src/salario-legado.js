var Oe,ze=[],Fc=null;function FcParse(r){if(!r||!r.length||"data"!==String((r[0]||[])[0]||"").trim().toLowerCase())return null;for(var o=[],i=1;i<r.length;i++){var x=r[i];if(!x||!x[0])continue;o.push({d:x[0],t:x[3],s:"n"===x[2]?"☾":"☀︎",E:x[4]||"",A:x[5]||""})}return o}function ReR(box){var ry=null!=b.ry?b.ry:b.y,rm=null!=b.rm?b.rm:b.m;
 var bar=h("div","srw");bar.style.cssText="align-items:center;margin:2px 0 8px";
 function nb(t,dl){var x=h("button","btn2",t);x.style.cssText="width:auto;margin:0;padding:8px 18px";x.onclick=function(){var z=new Date(Date.UTC(ry,rm+dl,1));b.ry=z.getUTCFullYear();b.rm=z.getUTCMonth();Re()};return x}
 bar.appendChild(nb("‹",-1));bar.appendChild(h("b","",M[rm].charAt(0).toUpperCase()+M[rm].slice(1)+" "+ry));bar.appendChild(nb("›",1));box.appendChild(bar);
 var fx=ze.filter(function(x){return"fix"===x.k})[0];
 if(!fx||!fx.q){var w=h("div","sh");w.appendChild(h("div","sm","Falta o Plantão fixo na aba Salário para usar os valores por plantão."));return void box.appendChild(w)}
 var tf={};fx.loc.forEach(function(l){var c=/^HC/i.test(l[0])?"HC":/^Sert|^SC/i.test(l[0])?"SC":/^BP/i.test(l[0])?"BP":"";c&&l[1]&&(tf[c]=l[2]/l[1])});
 var nd=new Date(Date.UTC(ry,rm+1,0)).getUTCDate(),ct={};
 for(var u=1;u<=nd;u++)E(ry+"-"+d(rm+1)+"-"+d(u)).forEach(function(x){var o=O(x);o&&(ct[o.loc]=(ct[o.loc]||0)+1)});
 var q=0,br=0,sv=0;Object.keys(ct).forEach(function(c){q+=ct[c];tf[c]?br+=ct[c]*tf[c]:sv+=ct[c]});
 var rec=br*(fx.tot?fx.rec/fx.tot:1),liq=rec-(fx.rec-fx.liq),f=liq>0&&fx.liq?liq/fx.liq:0;
 var o1=h("div","sh");o1.appendChild(h("div","sm","Pela agenda · a receber (estimativa)"));o1.appendChild(h("div","big",ue(rec)));o1.appendChild(h("div","sm","Bruto "+ue(br)+" · "+(q-sv)+" plantões valorizados"+(q-sv?" · média "+ue(br/(q-sv)):"")));box.appendChild(o1);
 var o2=h("div","sh");o2.appendChild(h("h4","","Por instituição"));
 [["HC","HC Campus"],["SC","Sertãozinho"],["BP","BP"]].forEach(function(p){if(ct[p[0]]){var r=h("div","srw");r.appendChild(h("span","",p[1]+" · "+ct[p[0]]));r.appendChild(h("b","",ue(ct[p[0]]*(tf[p[0]]||0))));o2.appendChild(r)}});
 Object.keys(ct).forEach(function(c){if(!tf[c]){var r=h("div","srw");r.appendChild(h("span","",c+" · "+ct[c]));r.appendChild(h("b","","sem valor"));o2.appendChild(r)}});
 if(!q)o2.appendChild(h("div","sm","Nenhum plantão na agenda neste mês."));box.appendChild(o2);
 var o3=h("div","sh");function ln(t,a,s){var r=h("div","srw"+(s?" sub":""));r.appendChild(h("span","",t));r.appendChild(h("b","",ue(a)));o3.appendChild(r)}
 o3.appendChild(h("h4","","Divisão do líquido"));ln("Líquido após FIES",liq);ln("Uso pessoal",(fx.uso||0)*f);ln("Guardar",(fx.gua||0)*f);ln("Carro",(fx.carro||0)*f,1);ln("Reserva",(fx.res||0)*f,1);ln("CDB",(fx.cdb||0)*f,1);ln("Dólar",(fx.dol||0)*f,1);box.appendChild(o3);
 var o4=h("div","sh");o4.appendChild(h("h4","","Comparação"));function cp(t,a,bb){var r=h("div","srw");r.appendChild(h("span","",t));r.appendChild(h("b","",(a>=bb?"+":"")+ue(a-bb)));o4.appendChild(r)}
 cp("Em relação ao Fixo ("+(q-sv-fx.q>=0?"+":"")+(q-sv-fx.q)+" plant.)",rec,fx.rec);
 var sm=ze.filter(function(x){return x.k===M[rm]})[0];sm&&cp("Em relação à planilha ("+sm.n+")",rec,sm.rec);box.appendChild(o4);
 box.appendChild(h("div","sm","Estimativa pela agenda, com o valor médio por plantão e as proporções do Fixo. Não grava na planilha."+(sv?" Plantões sem valor no Fixo (ex.: UE) não entram na conta.":""))).style.cssText="font-size:12px;color:var(--mut);padding:2px 4px"}
function FXS(n,w){try{var o=ve&&ve[w];if(!o||!pe)return n;var c={HC:0,SC:0,BP:0};o.forEach(function(w){[w.mt,w.n].forEach(function(a){a.forEach(function(k){pe[k]&&c[k]!==undefined&&c[k]++})})});var m=Object.assign({},n),q=0,tot=0,vis={};m.loc=n.loc.map(function(l){var k=/^HC/i.test(l[0])?"HC":/^Sert|^SC/i.test(l[0])?"SC":/^BP/i.test(l[0])?"BP":"";if(!k||!l[1]){q+=l[1]||0;tot+=l[2]||0;return l}vis[k]=1;var v2=c[k]*l[2]/l[1];q+=c[k];tot+=v2;return[l[0],c[k],v2]});["HC","SC","BP"].forEach(function(k){if(c[k]&&!vis[k]){var v2=c[k]*pe[k];q+=c[k];tot+=v2;m.loc.push([k,c[k],v2])}});m.q=q;m.tot=tot;m.med=q?tot/q:0;m.rec=n.tot?tot*n.rec/n.tot:tot;m.liq=m.rec-(n.rec-n.liq);var f=n.liq&&m.liq>0?m.liq/n.liq:0;["uso","gua","carro","res","cdb","dol","btc"].forEach(function(k){m[k]=(n[k]||0)*f});m._fx="Quantidades vindas da Escala fixa (aba "+("ori"===w?"Editável":"Referência")+"): "+q+" plantões, planilha: "+n.q+". Valores estimados, não gravados.";return m}catch(x){return n}}
