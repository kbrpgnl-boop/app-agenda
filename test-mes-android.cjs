"use strict";
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict");
const original=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const base=process.env.CAL_BASE;
const baseline=base?fs.readFileSync(base,"utf8"):null;
const {chromium}=require("playwright");
const dates=["2027-01","2027-02"];
const events=[];
function item(day,text,desc="",hours="",end=""){
 events.push({id:"synthetic-"+events.length,k:"m",d:day,t:text,x:desc,h:hours,he:end});
}
for(const month of dates){
 item(month+"-09","HC Campus","P12 URG","07:00","19:00");
 item(month+"-16","HC Campus","P11 CO","07:00","19:00");
 item(month+"-18","HC Campus","P7","07:00","19:00");
 item(month+"-18","Consulta especial de acompanhamento muito comprida");
 item(month+"-19","Reunião muito comprida sobre a programação e vários outros assuntos");
 item(month+"-20","Título muito comprido sobre uma tarefa longa, item número zero");
 for(let i=1;i<=24;i++)item(month+"-20","Título muito comprido sobre uma tarefa longa, item número "+i);
}
function inspect(expect,month){
 const [year,m]=month.split("-").map(Number);
 const day=(key)=>document.querySelector('.dc[data-d="'+month+"-"+key+'"]');
 const list=(cell)=>Array.from(cell.querySelectorAll(".month-chip"));
 const visible=(cell)=>list(cell).filter(x=>x.getBoundingClientRect().height>0);
 const names=["09","16","18","19","20"];
 const metrics={weeks:document.querySelectorAll("#grid .wk").length, cells:{}};
 for(const name of names){
   const cell=day(name),chips=visible(cell), rect=cell.getBoundingClientRect();
   metrics.cells[name]={height:rect.height,visible:chips.length,total:list(cell).length,wrap:chips.filter(x=>x.classList.contains("month-wrap")).length,
     overflow:cell.querySelector(".more")?.textContent||null,
     values:chips.filter(x=>x.dataset.monthWide).map(x=>x.dataset.monthWide)};
   if(!chips.every(x=>x.getBoundingClientRect().bottom<=rect.bottom+.1))throw Error("event outside cell");
   for(const x of chips.filter(x=>x.classList.contains("month-wrap"))){
    const c=getComputedStyle(x);
    if(c.webkitLineClamp!=="2"||Math.abs(x.getBoundingClientRect().height-(2*parseFloat(c.lineHeight)+2))>.1)throw Error("not two lines");
   }
 }
 if(expect){
  if(metrics.cells["19"].wrap!==1)throw Error("long sparse event not wrapped");
  if(metrics.cells["20"].wrap!==0||!metrics.cells["20"].overflow)throw Error("second line changed crowded date");
  if(metrics.cells["09"].values[0]!== (m===1?"HC URG":"MT HC P12")||metrics.cells["16"].values[0]!== (m===1?"HC CO":"MT HC P11")||metrics.cells["18"].values[0]!=="MT HC P7")throw Error("codes changed");
  day("20").click();
  if(document.getElementById("sheet").querySelectorAll(".er").length!==25)throw Error("day details failed");
  document.getElementById("ovs").classList.remove("on");
 }
 return metrics
}
async function output(html,month,width,height,theme,expect){
 const [year,m]=month.split("-").map(Number);
 const d=fs.mkdtempSync(path.join(os.tmpdir(),"agenda-cal-"));
 const init='<script>localStorage.setItem("google-mode","direct");localStorage.setItem("agenda-google-sessao-v1",JSON.stringify({token:"fixture-only",until:Date.now()+3480000,scope:"https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/spreadsheets",logout:""}));localStorage.setItem("agenda-nav",JSON.stringify({p:"ag",v:"m",y:'+year+',m:'+(m-1)+',t:Date.now()}));</script>';
 const test='<script>setTimeout(()=>{let result;try{result=('+inspect.toString()+')('+expect+', '+JSON.stringify(month)+')}catch(e){result={error:String(e)}}document.documentElement.dataset.result=JSON.stringify(result)},1600)</script>';
 const f=path.join(d,"index.html");
 try{
  fs.writeFileSync(f,html.replace("<head>","<head>"+init).replace('id="snap">[]','id="snap">'+JSON.stringify(events)).replace("</body>",test+"</body>"));
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:["--host-resolver-rules=MAP * ~NOTFOUND"]});
  let actual;
  try{
   const ctx=await browser.newContext({viewport:{width,height},screen:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,colorScheme:theme});
   await ctx.route(/^https?:\/\//,route=>route.abort());
   const page=await ctx.newPage();await page.goto("file://"+f);
   await page.waitForFunction(()=>document.documentElement.dataset.result,{},{timeout:10000});
   actual=JSON.parse(await page.locator("html").getAttribute("data-result"));
   if(process.env.CAL_SCREENSHOT&&expect&&month===dates[0]&&theme==="light"){
    await page.screenshot({path:process.env.CAL_SCREENSHOT});
   }
   await ctx.close();
  }finally{await browser.close()}
  assert(!actual.error,JSON.stringify({month,width,height,theme,actual}));
  return actual
 }finally{fs.rmSync(d,{force:true,recursive:true})}
}
(async()=>{
for(const [month,width,height,theme] of [[dates[0],393,852,"light"],[dates[0],360,720,"dark"],[dates[1],393,852,"dark"]]){
 const a=await output(original,month,width,height,theme,true);
 assert.equal(a.weeks,month===dates[0]?6:5);
 if(baseline){
  const b=await output(baseline,month,width,height,theme,false);
  for(const day of Object.keys(a.cells)){
   assert(a.cells[day].height>=b.cells[day].height-.1,"compact header must not shrink the calendar cells");
   assert(a.cells[day].visible>=b.cells[day].visible,"compact header and wrapping must not hide additional events");
  }
 }
 console.log("OK Chromium",month,width+"x"+height,theme,a.weeks+" semanas",a.cells["20"].visible+" no dia cheio",a.cells["20"].overflow)
}
})().catch(e=>{console.error(e);process.exitCode=1});
