"use strict";
const assert=require("node:assert/strict"),crypto=require("node:crypto"),{spawnSync}=require("node:child_process");
require("./src/pareamento-v2.js");
const {publicKey,privateKey}=crypto.generateKeyPairSync("ec",{namedCurve:"prime256v1"});
const der=publicKey.export({format:"der",type:"spki"}),spki=der.toString("base64url"),pin=crypto.createHash("sha256").update(der).digest("base64url");
const site="https://app-ficticio.example",base="https://novo-ficticio.trycloudflare.com",anterior="https://anterior-ficticio.trycloudflare.com";
const now=Math.floor(Date.now()/1000),issued=now-1,expires=now+1200,seq=18;
const state={pin,spki,base:anterior,seq:17};
const msg=["escalacel-tunel-v2",site,base,seq,issued,expires,pin];
const sign=(x,k=privateKey)=>crypto.sign("sha256",Buffer.from(JSON.stringify(x)),{key:k,dsaEncoding:"ieee-p1363"}).toString("base64url");
const anuncio={site,base,seq,issued,expires,pin,sig:sign(msg)};
const pedido={site,base,dev:"a".repeat(32),h:"b".repeat(64),nonce:"c".repeat(32),expiry:now+300};
const msg2=["esc-pair-v2",site,base,pedido.dev,pedido.h,pedido.nonce,pedido.expiry,"aprovado"];
const grant={status:"aprovado",nonce:pedido.nonce,expiry:pedido.expiry,sig:sign(msg2)};
(async()=>{
 assert.equal(PairV2.b64u(der),spki);assert(await PairV2.importaFixada(spki,pin));
 const next=await PairV2.anuncio(anuncio,state,site,now);assert.deepEqual(next,{pin,spki,base,seq});
 assert.equal(await PairV2.anuncio(anuncio,next,site,now),null,"replay");
 assert.equal(await PairV2.anuncio(anuncio,{...state,seq:19},site,now),null,"rollback");
 for(const alt of [{base:base.replace("novo","invasor")},{site:"https://invasor.example"},{seq:19},{issued:issued+1},{expires:expires+1},{expires:now},{issued:now+11},{seq:1.5},{seq:Number.MAX_SAFE_INTEGER+1},{pin:"A".repeat(43)},{sig:anuncio.sig+"="},{base:"https://novo-ficticio.trycloudflare.com@invasor.example"}])assert.equal(await PairV2.anuncio({...anuncio,...alt},state,site,now),null);
 assert.equal(await PairV2.anuncio({...anuncio,sig:sign(msg,crypto.generateKeyPairSync("ec",{namedCurve:"prime256v1"}).privateKey)},state,site,now),null);
 const late={...anuncio,expires:now+3601};late.sig=sign(["escalacel-tunel-v2",site,base,seq,issued,late.expires,pin]);assert.equal(await PairV2.anuncio(late,state,site,now),null);
 await assert.rejects(PairV2.importaFixada(spki,"A".repeat(43)));
 assert(await PairV2.concessao(grant,pedido,next,site,now));
 for(const alt of [{dev:"e".repeat(32)},{h:"d".repeat(64)},{nonce:"f".repeat(32)},{base:anterior},{expiry:now},{consumido:true}])assert.equal(await PairV2.concessao(grant,{...pedido,...alt},next,site,now),false);
 assert.equal(await PairV2.concessao({...grant,status:"pendente"},pedido,next,site,now),false);
 const rev={dev:pedido.dev,nonce:pedido.nonce,expiry:now+120,status:"revogado",sig:sign(["esc-revoke-v2",site,base,pedido.dev,pedido.nonce,now+120,"revogado"])};
 assert(await PairV2.revogacao(rev,pedido,next,site,now));
 for(const r of [{...rev,dev:"e".repeat(32)},{...rev,nonce:"d".repeat(32)},{...rev,status:"negado"},{...rev,expiry:now}])assert.equal(await PairV2.revogacao(r,pedido,next,site,now),false);
 assert.equal(await PairV2.revogacao(grant,pedido,next,site,now),false);
 // Nonhex legacy permitted ONLY for same previously-authenticated pin state, never for a new device.
 const oldId="aparelho-antigo_5",oldPedido={...pedido,dev:oldId},oldState={...next,dev:oldId,modo:"legacy"};
 const oldGrant={...grant,sig:sign(["esc-pair-v2",site,base,oldId,pedido.h,pedido.nonce,pedido.expiry,"aprovado"])};
 const oldRevoke={...rev,dev:oldId,sig:sign(["esc-revoke-v2",site,base,oldId,pedido.nonce,rev.expiry,"revogado"])};
 assert(await PairV2.concessao(oldGrant,oldPedido,oldState,site,now));assert(await PairV2.revogacao(oldRevoke,oldPedido,oldState,site,now));
 for(const fake of [next,{...oldState,dev:"outro-aparelho_5"},{...oldState,pendingNew:true},{...oldState,modo:"paired"}]){
  assert.equal(await PairV2.concessao(oldGrant,oldPedido,fake,site,now),false);
  assert.equal(await PairV2.revogacao(oldRevoke,oldPedido,fake,site,now),false)
 }
 // Python canonicalização e OpenSSL DER: confirmar independência do formato.
 const sig=Buffer.from(anuncio.sig,"base64url");
 const derInt=x=>{while(x.length>1&&x[0]===0)x=x.subarray(1);if(x[0]&128)x=Buffer.concat([Buffer.of(0),x]);return Buffer.concat([Buffer.of(2,x.length),x])};
 const rs=Buffer.concat([derInt(sig.subarray(0,32)),derInt(sig.subarray(32))]),sder=Buffer.concat([Buffer.of(0x30,rs.length),rs]);
 const py=spawnSync("python",["-c","import sys,base64,json,tempfile,pathlib,subprocess; k,s,m=map(base64.b64decode,sys.argv[1:]); assert m==json.dumps(json.loads(m),ensure_ascii=True,separators=(',',':')).encode(); d=tempfile.TemporaryDirectory(); p=pathlib.Path(d.name); (p/'pub.der').write_bytes(k); (p/'sig.der').write_bytes(s); r=subprocess.run(['openssl','dgst','-sha256','-keyform','DER','-verify',str(p/'pub.der'),'-signature',str(p/'sig.der')],input=m,capture_output=True); print(r.stdout.decode()); sys.exit(r.returncode)",der.toString("base64"),sder.toString("base64"),Buffer.from(JSON.stringify(msg)).toString("base64")],{encoding:"utf8"});
 assert.equal(py.status,0,py.stderr);assert.match(py.stdout,/Verified OK/);
 console.log("OK: P-256 OpenSSL/Python ↔ WebCrypto; pin físico, site/host/seq/prazo/dev/hash/nonce vinculados; replay, rollback, chave e dados inválidos rejeitados. Vetores efêmeros fictícios.");
})().catch(e=>{console.error(e);process.exitCode=1});
