import {servePathways, readBody} from "./worker";
import providers from "../server/data/hollywood_resources.json";

const slug = "evervolve-pathways-hollywood";
const hub = "https://wao-demo.kerr-greg.workers.dev/mcp";
const capabilities = [
  ["phx_projects", "Read the project registration for Hollywood Pathways."],
  ["phx_agents", "List the PHX agent identities available for discovery."],
  ["pathways_resources", "List the source-checked public service directory."],
].map(([name,description])=>({name,description,inputSchema:{type:"object",properties:{},additionalProperties:false},annotations:{readOnlyHint:true}}));

async function authorized(request: Request, env: Env, mcp: boolean) {
  const header = request.headers.get("Authorization") || "";
  if (header.length>1024) return false;
  let secret: string, expected: string;
  if (mcp && header.startsWith("Bearer ")) { secret=header.slice(7); expected=env.CONNECTOR_HASH; }
  else if (header.startsWith("Basic ")) {
    let pair; try { pair=atob(header.slice(6)); } catch { return false; }
    if (!pair.startsWith("demo:")) return false;
    secret=pair.slice(5); expected=env.DEMO_HASH;
  } else return false;
  if (!secret || !/^[a-f0-9]{64}$/.test(expected || "")) return false;
  const actual=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(secret));
  const wanted=Uint8Array.from(expected.match(/../g)!,part=>parseInt(part,16));
  return crypto.subtle.timingSafeEqual(actual,wanted);
}
interface Env { PLANS:D1Database; ASSETS:Fetcher; PHX:Fetcher; DEMO_HASH:string; CONNECTOR_HASH:string }
async function inventory(env: Env, authorization: string, name: string) {
  const reply=await env.PHX.fetch(hub,{method:"POST",headers:{"Authorization":authorization,"Content-Type":"application/json"},
    body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name,arguments:{}}})});
  if (!reply.ok) throw new Error("PHX unavailable");
  const rpc:any=await reply.json();
  const data=JSON.parse(rpc.result.content[0].text);
  return {observedAt:data.observedAt,rows:name==="phx_projects"?data.rows.filter((p:any)=>p.slug===slug):data.rows};
}

async function mcp(request: Request,env: Env,agent?:string) {
  if (request.method!=="POST") return new Response(null,{status:405,headers:{Allow:"POST"}});
  const origin=request.headers.get("Origin");
  if (origin && origin!==new URL(request.url).origin) return new Response(null,{status:403});
  let msg;try { msg=await readBody(request); } catch(e) {
    return new Response(null,{status:e instanceof Error && e.message==="size"?413:e instanceof Error && e.message==="media"?415:400});
  }
  const auth=request.headers.get("Authorization")!;
  if (agent && !(await inventory(env,auth,"phx_agents")).rows.some((r:any)=>r.name===agent)) return new Response(null,{status:404});
  const fail=(code:number,message:string)=>Response.json({jsonrpc:"2.0",id:msg?.id??null,error:{code,message}});
  const ok=(result:unknown)=>Response.json({jsonrpc:"2.0",id:msg.id,result});
  if (!msg || msg.jsonrpc!=="2.0" || typeof msg.method!=="string") return fail(-32600,"Invalid request");
  if (msg.id===undefined) return msg.method.startsWith("notifications/")?new Response(null,{status:202}):fail(-32600,"Request ID required");
  if (msg.method==="ping") return ok({});
  if (msg.method==="initialize") {
    const proposed=msg.params?.protocolVersion;
    return ok({protocolVersion:["2024-11-05","2025-03-26","2025-06-18","2025-11-25"].includes(proposed)?proposed:"2025-06-18",
      capabilities:{tools:{}},serverInfo:{name:"hollywood-pathways",version:"1.0.0"}});
  }
  if (msg.method==="tools/list") return ok({tools:capabilities});
  if (msg.method==="tools/call") {
    const name=msg.params?.name,args=msg.params?.arguments??{};
    if (!capabilities.some(t=>t.name===name) || typeof args!=="object" || Array.isArray(args) || Object.keys(args).length)
      return fail(-32602,"Unknown tool or arguments");
    const data=name==="pathways_resources"?{rows:providers}:await inventory(env,auth,name);
    return ok({content:[{type:"text",text:JSON.stringify(data)}],isError:false});
  }
  return fail(-32601,"Method unavailable");
}
function protect(response: Response) {
  const out=new Response(response.body,response);
  out.headers.set("Cache-Control","private, no-store");out.headers.set("X-Robots-Tag","noindex, nofollow, noarchive, nosnippet");
  out.headers.set("Referrer-Policy","no-referrer");out.headers.set("X-Content-Type-Options","nosniff");
  out.headers.set("X-Frame-Options","DENY");
  out.headers.set("Content-Security-Policy","default-src 'none'; connect-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  return out;
}
export default {async fetch(request: Request,env:Env) {
  const url=new URL(request.url);
  if (url.pathname==="/robots.txt") return protect(new Response("User-agent: *\nDisallow: /\n"));
  const alias=/^\/agents\/([a-z0-9-]+)\/mcp$/.exec(url.pathname);
  const isMcp=url.pathname==="/mcp"||!!alias;
  if (!await authorized(request,env,isMcp)) return protect(new Response("Authentication required",{status:401,
    headers:{"WWW-Authenticate":isMcp?'Bearer realm="PHX demo"':'Basic realm="WAO demonstration", charset="UTF-8"'}}));
  try { return protect(isMcp?await mcp(request,env,alias?.[1]):await servePathways(request,env)); }
  catch { return protect(Response.json({error:"Service temporarily unavailable."},{status:503})); }
}};
