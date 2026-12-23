"use strict";
// Exemplo sintético, sem nomes de hospitais reais nem escala pessoal.
// Estrutura igual às duas seções entregues por sinapse_forum.py --fixas.
const A="Hospital Alfa (teste)",B="Hospital Beta (teste)",C="Hospital Gama (teste)",D="Hospital Delta (teste)",E="Hospital Epsilon (teste)";
const livre=[
 ["sex","MT 7–19",A,[1,2,3,4],14,"25/12",1],
 ["sex","MT 7–19",B,[2,4],2,"01/01",2],
 ["dom","MT 7–19",B,[2],1,"27/12",2],
 ["dom","MT 7–19",A,[2],1,"27/12",2],
 ["dom","MT 7–19",C,[2],1,"27/12",2],
 ["dom","MT 7–19",D,[1,2,3],4,"27/12",2],
 ["sáb","M 7–13",B,[3],1,"09/01",3],
 ["sáb","MT 7–19",E,[4],1,"16/01",4],
 ["sáb","MT 7–19",C,[4],1,"16/01",4],
 ["sáb","MT 7–19",D,[4],1,"16/01",4],
 ["ter","N 19–7",D,[1],1,"19/01",1],
];
const troca=[
 ["qua","MT 7–19",A,[1,3],8,"23/12",1,C],
 ["qua","MT 7–19",C,[2,4],2,"30/12",2,A],
 ["qui","MT 7–19",A,[1,3],6,"24/12",1,C],
 ["qui","MT 7–19",A,[2,4],6,"31/12",2,B],
 ["sáb","MT 7–19",D,[1],1,"26/12",1,A],
 ["sáb","N 19–7",D,[1],2,"26/12",1,A],
 ["sáb","N 19–7",B,[2,3],2,"02/01",2,A],
 ["sáb","N 19–7",E,[2,3],2,"02/01",2,A],
 ["ter","MT 7–19",A,[1,2,3,4],8,"29/12",2,C],
 ["ter","N 19–7",D,[3],1,"05/01",3,B],
];
const dayNames={sex:"SEXTA",dom:"DOMINGO","sáb":"SÁBADO",ter:"TERÇA",qua:"QUARTA",qui:"QUINTA"};
function lines(rows){let prev="",out=[];for(const [day,shift,loc,weeks,count,next,s,own] of rows){
 if(day!==prev){out.push("",dayNames[day]);prev=day}
 out.push("• "+day+" "+shift+" · "+loc+" · Sem "+weeks.join(", ")+" · "+count+" vaga(s) · próx. "+next+" (S"+s+")"+(own?" · você é fixo no "+own+" nesse horário":""))
}return out.join("\n")}
const meta="\nSemanas do ciclo: S1 = semana de 22/11/2020 · hoje é S1\nPor dia da semana, da mais próxima para a mais distante.\n";
const fixture="📌 Escala FIXA do Sinapse: HORÁRIO VAGO em horário onde você NÃO tem plantão fixo"+meta+lines(livre)+"\n\n🔁 Escala FIXA do Sinapse: HORÁRIO VAGO em horário onde você já é fixo em OUTRO hospital (para trocar)"+meta+lines(troca);
module.exports={fixture,livre,troca};
