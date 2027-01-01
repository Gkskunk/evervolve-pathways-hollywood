import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import type { Server } from "node:http";
import { pilot } from "../server/pilot";
import { findHelp, directory, initial, needs, partners, roles, services, transition, zips } from "../shared/pilot";
import evidence from "../server/data/network_providers.json";

let server: Server;
let base: string;
before(async()=>{
  await new Promise<void>((resolve,reject)=>{server=pilot().listen(0,"127.0.0.1",err=>err?reject(err):resolve())});
  const addr=server.address();
  if (!addr || typeof addr==="string") throw Error("No test listener");
  base="http://127.0.0.1:"+addr.port;
});
after(()=>server.close());

test("server and build output are anchored to the demo, not the caller",async()=>{
  const prior=process.cwd();
  let isolated: Server | undefined;
  try {
    process.chdir("..");
    const app=pilot();
    process.chdir(prior);
    isolated=app.listen(0,"127.0.0.1");
    await new Promise<void>((resolve,reject)=>isolated!.once("listening",resolve).once("error",reject));
    const address=isolated.address();
    assert.ok(address && typeof address!=="string");
    const res=await fetch("http://127.0.0.1:"+address.port+"/");
    assert.equal(await res.text(),readFileSync("dist/public/index.html","utf8"));
  } finally {process.chdir(prior);isolated?.close()}
});

test("entry serves only local assets with privacy headers and no cookies",async()=>{
  for(const path of ["/","/index.html","/favicon.svg","/help-card.txt",...readdirSync("dist/public/assets").map(f=>"/assets/"+f)]){
    const r=await fetch(base+path);
    assert.equal(r.status,200,path);
    assert.equal(r.headers.get("set-cookie"),null);
    assert.match(r.headers.get("cache-control")!,/no-store/);
    assert.equal(r.headers.get("referrer-policy"),"no-referrer");
    for(const directive of ["connect-src 'none'","form-action 'none'","frame-ancestors 'none'","default-src 'none'"])
      assert.ok(r.headers.get("content-security-policy")?.includes(directive));
    await r.arrayBuffer();
  }
  assert.equal((await fetch(base,{method:"HEAD"})).status,200);
});

test("no legacy API, query lookup, private files, or proxy access",async()=>{
  for(const path of ["/api/intake","/api/session/1","/api/my-plans","/api/network/coordinator","/api/network/find?zip=90028","/?id=DEMO-A","/server/data/network_providers.json","/package.json","/.env","/assets/unknown.map"]){
    const r=await fetch(base+path);
    assert.equal(r.status,404,path);
    assert.doesNotMatch(await r.text(),/DEMO-A|90028/);
  }
  for(const key of ["x-forwarded-host","x-forwarded-for","forwarded","x-real-ip"])
    assert.equal((await fetch(base,{headers:{[key]:"example.invalid"}})).status,403);
});

test("all writes rejected before body parsing, even on loopback",async()=>{
  for(const path of ["/","/help-card.txt","/api/intake","/api/network/intakes","/api/network/intakes/1/review","/api/network/needs/demo-need-1/match","/api/network/tasks/demo-task/claim","/api/session/1/progress"]){
    for(const method of ["POST","PATCH","PUT","DELETE","OPTIONS"]){
      const r=await fetch(base+path,{method,headers:{"content-type":"application/json"},body:"{invalid"});
      assert.equal(r.status,405,method+" "+path);
      assert.equal(r.headers.get("allow"),"GET, HEAD");
      assert.equal(r.headers.get("set-cookie"),null);
      assert.equal(await r.text(),"");
    }
  }
});

test("built client has no outbound transport, analytics, browser storage or legacy API",()=>{
  const assets="dist/public/assets/";
  const scripts=readdirSync(assets).filter(f=>f.endsWith(".js"));
  assert.ok(scripts.length);
  for(const f of scripts){
    const js=readFileSync(assets+f,"utf8");
    assert.doesNotMatch(js,/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie|geolocation|\/api\/|serviceWorker|google-analytics/);
  }
  for(const file of ["client/src/App.tsx","client/src/main.tsx","client/index.html"]){
    assert.doesNotMatch(readFileSync(file,"utf8"),/<(?:input|form|textarea|iframe)\b|contentEditable|dangerouslySetInnerHTML|(?:src|action)="https?:/i);
  }
});

test("offline card is fixed public text without a case or search identifier",async()=>{
  const r=await fetch(base+"/help-card.txt");
  assert.match(r.headers.get("content-type")!,/^text\/plain/);
  const card=await r.text();
  assert.equal(card,readFileSync("client/public/help-card.txt","utf8"));
  assert.match(card,/211 LA/); assert.match(card,/988/);
  assert.doesNotMatch(card,/demo-|\b\d{5}\b|<|@/i);
});

test("only dated, linked public listings; unmatched numbers suppressed",()=>{
  assert.equal(new Set(directory.map(p=>p.id)).size,36);
  for(const p of evidence){
    assert.equal(new URL(p.sourceUrl).protocol,"https:");
    assert.equal(p.reviewedAt,"2027-01-01");
    assert.ok(p.categories.every(c=>Object.hasOwn(services,c)));
    if(p.contactCheck==="unverified")assert.equal(p.phone,"");
  }
  assert.deepEqual(evidence.filter(p=>p.contactCheck==="unverified").map(p=>p.id),["food-on-foot","salvation-army-hollywood"]);
});

test("bad ZIP, category, extra text or location do not reach search",()=>{
  for(const zip of ["","9002","00000","90028 ","90028-1234","__proto__",90028,null,["90028"]])
    assert.throws(()=>findHelp({zip,need:"meals"}));
  for(const bad of [{need:"unknown"},{location:"TEST"},{alias:"TEST"},{notes:"TEST"}])
    assert.throws(()=>findHelp({zip:"90028",need:"meals",...bad}));
});

test("all ZIP/service pairs sort numeric distances before unknowns and county lines",()=>{
  for(const zip of zips)for(const need of Object.keys(services)){
    const results=findHelp({zip,need});
    assert.ok(results.length>0);
    let last=0;
    for(const p of results){
      assert.ok(p.categories.includes(need));
      assert.ok((p.miles??Infinity)>=last);
      if(p.countywide)assert.equal(p.miles,null);
      last=p.miles??Infinity;
    }
  }
  const food=findHelp({zip:"90013",need:"meals"});
  assert.equal(food[0].miles,0);assert.equal(food[0].zip,"90013");
  assert.equal(food.length,11);
});

const add={type:"queue",id:"DEMO-B",role:"Translation"};
test("synthetic allowlist rejects unknown IDs, extra fields and invalid decisions",()=>{
  for(const bad of [null,{},[],{...add,id:"DEMO-X"},{...add,id:123},{...add,role:"TEST"},{type:"toggle",id:"demo-need-7"},{type:"enroll"},...["alias","nickname","location","zip","email","phone","summary","notes","__proto__"].map(k=>({...add,[k]:"TEST"}))])
    assert.equal(transition(initial,bad),initial);
  const s=transition(initial,add);
  for(const bad of [{type:"review",id:add.id,decision:"accepted"},{type:"reset",text:"TEST"},{type:"toggle",id:needs[0].id,comment:"TEST"}])
    assert.equal(transition(s,bad),s);
});

test("review once, cap duplicates, toggle six scenarios, reset without persistence",()=>{
  for(const decision of ["Checked","Hold"]){
    let s=transition(initial,add);
    assert.equal(s.queue[0].status,"Queued");
    assert.equal(transition(s,add),s);
    s=transition(s,{type:"review",id:add.id,decision});
    assert.equal(s.queue[0].status,decision);
    assert.deepEqual(transition(s,{type:"review",id:add.id,decision:decision==="Hold"?"Checked":"Hold"}),s);
    for(const id of partners)for(const role of roles)s=transition(s,{type:"queue",id,role});
    assert.equal(s.queue.length,3);
    for(const n of needs)s=transition(s,{type:"toggle",id:n.id});
    assert.equal(s.checked.length,6);
    s=transition(s,{type:"toggle",id:needs[0].id});
    assert.equal(s.checked.length,5);
    assert.deepEqual(transition(s,{type:"reset"}),{queue:[],checked:[]});
    assert.deepEqual(initial,{queue:[],checked:[]});
  }
});
