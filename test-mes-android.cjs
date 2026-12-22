"use strict";
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process"),assert=require("node:assert/strict");
const original=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const base=process.env.CAL_BASE;
const baseline=base?fs.readFileSync(base,"utf8"):null;
const browser=process.env.CHROMIUM_EXECUTABLE||require("playwright").chromium.executablePath();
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
 const init='<script>localStorage.setItem("google-mode","direct");localStorage.setItem("gt","fixture-only");localStorage.setItem("gx",String(Date.now()+3600000));localStorage.setItem("agenda-nav",JSON.stringify({p:"ag",v:"m",y:'+year+',m:'+(m-1)+',t:Date.now()}));</script>';
 const test='<script>setTimeout(()=>{let result;try{result=('+inspect.toString()+')('+expect+', '+JSON.stringify(month)+')}catch(e){result={error:String(e)}}document.documentElement.dataset.result=JSON.stringify(result)},1600)</script>';
 const f=path.join(d,"index.html");
 try{
  fs.writeFileSync(f,html.replace("<head>","<head>"+init).replace('id="snap">[]','id="snap">'+JSON.stringify(events)).replace("</body>",test+"</body>"));
  const child=cp.spawn(browser,["--headless","--disable-gpu","--disable-dev-shm-usage","--no-sandbox","--disable-background-networking",
   "--host-resolver-rules=MAP * ~NOTFOUND","--disable-features=Translate","--remote-debugging-pipe",
   "--user-data-dir="+path.join(d,"profile"),"about:blank"],{stdio:["ignore","ignore","ignore","pipe","pipe"]});
  let data="",id=0,pending=new Map();
  child.stdio[4].on("data",b=>{
   data+=b;let i;while((i=data.indexOf("\0"))>=0){
    const m=JSON.parse(data.slice(0,i));data=data.slice(i+1);
    if(pending.has(m.id)){const [ok,bad]=pending.get(m.id);pending.delete(m.id);(m.error?bad:ok)(m.error||m.result)}
   }
  });
  function call(method,params={},sessionId){
   const msg={id:++id,method,params,sessionId};
   return new Promise((ok,bad)=>{
    const t=setTimeout(()=>{pending.delete(msg.id);bad(Error(method+" timeout"))},5000);
    pending.set(msg.id,[x=>{clearTimeout(t);ok(x)},x=>{clearTimeout(t);bad(Error(JSON.stringify(x)))}]);
    child.stdio[3].write(JSON.stringify(msg)+"\0")
   })
  }
  let actual;
  try{
   const {targetId}=await call("Target.createTarget",{url:"about:blank"}),{sessionId}=await call("Target.attachToTarget",{targetId,flatten:true});
   const cmd=(m,p)=>call(m,p,sessionId);
   await cmd("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:true,screenWidth:width,screenHeight:height});
   await cmd("Emulation.setEmulatedMedia",{features:[{name:"prefers-color-scheme",value:theme}]});
   await cmd("Emulation.setTouchEmulationEnabled",{enabled:true});
   await cmd("Page.navigate",{url:"file://"+f});
   for(let attempts=0;attempts<36;attempts++){
    await new Promise(r=>setTimeout(r,125));
    const v=await cmd("Runtime.evaluate",{expression:"document.documentElement.dataset.result",returnByValue:true});
    if(v.result?.value){actual=JSON.parse(v.result.value);break}
   }
   assert(actual,"Chromium did not render fixture");
   if(process.env.CAL_SCREENSHOT&&expect&&month===dates[0]&&theme==="light"){
    const png=await cmd("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
    fs.writeFileSync(process.env.CAL_SCREENSHOT,Buffer.from(png.data,"base64"));
   }
  }finally{child.kill("SIGKILL")}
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
