"use strict";
const fs=require("node:fs");
const path=require("node:path");
const root=__dirname;
const src=path.join(root,"src");
const out=path.join(root,"index.html");

function render(){
  const includes=new Set();
  const template=fs.readFileSync(path.join(src,"interface.html"),"utf8");
  const rendered=template.replace(/@@INCLUDE:([a-z0-9][a-z0-9.-]*)@@/g,(_,name)=>{
    if(includes.has(name)||name==="interface.html") throw Error("Inclusão duplicada ou inválida: "+name);
    includes.add(name);
    return fs.readFileSync(path.join(src,name),"utf8");
  });
  if(!includes.size||rendered.includes("@@INCLUDE:")) throw Error("Inclusão não resolvida.");
  for(const name of fs.readdirSync(src)){
    if(/\.(?:css|js|json|html)$/.test(name)&&name!=="interface.html"&&!includes.has(name))
      throw Error("Arquivo sem inclusão: "+name);
  }
  return Buffer.from(rendered,"utf8");
}
if(require.main===module){
  const args=process.argv.slice(2);
  if(args.length>1||(args.length===1&&args[0]!=="--check"))throw Error("Uso: node build.cjs [--check]");
  const result=render();
  if(args[0]==="--check"){
    if(!result.equals(fs.readFileSync(out)))throw Error("index.html desatualizado: execute node build.cjs.");
    console.log("index.html corresponde às fontes ("+result.length+" bytes).");
  }else if(!fs.existsSync(out)||!result.equals(fs.readFileSync(out))){
    fs.writeFileSync(out,result);
    console.log("index.html gerado ("+result.length+" bytes).");
  }else console.log("index.html já está atualizado.");
}
module.exports={render};
