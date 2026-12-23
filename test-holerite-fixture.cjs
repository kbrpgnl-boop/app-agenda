module.exports=function fixture(kind,key="2026-12"){
 const h=["HC Campus: holerite 10,5 · agenda 10,5 ✓","HC UE: holerite 1 · agenda 1 ✓","Sertãozinho: holerite 10 · agenda 10 ✓","Total (hospitais da agenda): holerite 21,5 · agenda 21,5 ✓"];
 const sn=["📋 Escala do Sinapse (feriados dobrados; UE não separada):","HC Campus: Sinapse 10,5 · holerite 10,5 ✓","Sertãozinho: Sinapse 10 · holerite 10 ✓"];
 const money=["Sertãozinho pela agenda: 10 semana × R$ 1.840,00 = R$ 18.400,00 · holerite R$ 18.400,00 ✓","Valores finais batem com a agenda: bruto R$ 41.400,00 · líquido R$ 40.000,00 ✓ (tarifas do próprio holerite)."];
 const conta="Conta do holerite: bruto R$ 41.400,00 − descontos R$ 1.400,00 = R$ 40.000,00 ✓";
 let lines=[...h,...sn,...money,conta];
 if(kind==="modern")lines.splice(h.length+sn.length,0,"HC Campus: valor no holerite R$ 21.000,00 · previsto pela agenda R$ 21.000,00 ✓","HC UE: valor no holerite R$ 2.000,00 · previsão não calculada");
 if(kind==="absent")lines=[...h,"Sinapse indisponível para a conferência.",...money,conta];
 if(kind==="different")lines=lines.map(x=>x.replace("Sertãozinho: Sinapse 10 · holerite 10 ✓","Sertãozinho: Sinapse 9 · holerite 10 ⚠"));
 if(kind==="malformed")lines=lines.map(x=>x.replace("Sertãozinho: Sinapse 10 · holerite 10 ✓","Sertãozinho: Sinapse 1,0.0 · holerite 10 ✓"));
 if(kind==="duplicate")lines.push("HC Campus: Sinapse 10,5 · holerite 10,5 ✓");
 if(kind==="xss")lines.push("HC UE: Sinapse não conferido <img src=x onerror=window.pwned=true> ⚠");
 if(kind==="full")lines=["HC Campus: holerite 2 · agenda 2 ✓","Total (hospitais da agenda): holerite 2 · agenda 2 ✓","HC Campus: Sinapse 2 · holerite 2 ✓","HC Campus: valor no holerite R$ 4.000,00 · previsto pela agenda R$ 4.000,00 ✓",conta];
 return {competencia:key,escopo:"cooperativa_sinapse",estado:"ok",bruto_centavos:4140000,liquido_centavos:4000000,conferencia:{estado:"igual",completa:true,linhas:lines}}
}
