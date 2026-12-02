import {intakeFormSchema} from "../shared/schema";
import {buildPlan} from "../server/planner";
import providers from "../server/data/hollywood_resources.json";

const cookieName = "__Host-pathways_owner";
const lifetime = 30 * 86400;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const encode = new TextEncoder();
const json = (value: unknown, status = 200, headers = {}) => Response.json(value, {status,headers});
const missing = () => json({error:"Saved plan unavailable in this browser."},404);
const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), v => v.toString(16).padStart(2,"0")).join("");
const hash = (text: string) => crypto.subtle.digest("SHA-256", encode.encode(text));
const to64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const from64 = (text: string) => Uint8Array.from(atob(text), c=>c.charCodeAt(0));

async function ownerKey(token: string) {
  return crypto.subtle.importKey("raw",await hash("plan-key/"+token),"AES-GCM",false,["encrypt","decrypt"]);
}
async function seal(key: CryptoKey, content: object) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({name:"AES-GCM",iv},key,encode.encode(JSON.stringify(content)));
  return to64(iv)+"."+to64(new Uint8Array(encrypted));
}
async function unseal(key: CryptoKey, envelope: string) {
  const [nonce,ciphertext] = envelope.split(".");
  const bytes = await crypto.subtle.decrypt({name:"AES-GCM",iv:from64(nonce)},key,from64(ciphertext));
  return JSON.parse(new TextDecoder().decode(bytes));
}
function owner(request: Request) {
  const matches = (request.headers.get("Cookie") || "").split(";").map(s=>s.trim())
    .filter(s=>s.startsWith(cookieName+"="));
  const token = matches.length === 1 ? matches[0].slice(cookieName.length+1) : "";
  return /^[a-f0-9]{64}$/.test(token) ? token : "";
}
function cookie(token = hex(crypto.getRandomValues(new Uint8Array(32)).buffer)) {
  return cookieName+"="+token+"; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age="+lifetime;
}
export async function readBody(request: Request) {
  if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") throw new Error("media");
  const stream = request.body?.getReader();
  if (!stream) throw new Error("body");
  const parts: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const part = await stream.read();
    if (part.done) break;
    length += part.value.length;
    if (length > 8192) { await stream.cancel(); throw new Error("size"); }
    parts.push(part.value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) { bytes.set(part,offset); offset+=part.length; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function api(request: Request, db: D1Database, url: URL) {
  const method=request.method, path=url.pathname;
  if (method === "GET" && path === "/api/health") return json({ok:true,environment:"protected demo",planner:"rules-based"});
  if (method === "GET" && ["/api/resources","/api/resources/filter"].includes(path)) {
    const types = url.searchParams.get("type")?.split(","), flags=url.searchParams.get("flag")?.split(",");
    return json(providers.filter(p=>(!types || p.type.some(t=>types.includes(t))) &&
      (!flags || p.priority_flags.some(f=>flags.includes(f)))));
  }
  if (method !== "GET" && (request.headers.get("Origin") !== url.origin || request.headers.get("Sec-Fetch-Site") === "cross-site")) {
    return json({error:"Open this operation from the protected site."},403);
  }
  const token = owner(request);
  if (!token) {
    if (path === "/api/my-plans" && method === "GET") return json([]);
    return method==="POST" && path==="/api/intake" ? json({error:"Reload the page to start a private browser plan."},409) : missing();
  }
  const ownerHash=hex(await hash("owner/"+token)), now=Math.floor(Date.now()/1000);
  const key = await ownerKey(token);
  if (method === "POST" && path === "/api/intake") {
    const raw = await readBody(request);
    const parsed = intakeFormSchema.safeParse(raw);
    if (!parsed.success || (raw.requestId !== undefined && (typeof raw.requestId !== "string" || !uuid.test(raw.requestId))))
      return json({error:"Check your nickname, location, needs and request ID."},400);
    const requestId=raw.requestId ?? crypto.randomUUID(), inputHash=hex(await hash("intake/"+token+"/"+JSON.stringify(parsed.data)));
    const plan = buildPlan(parsed.data,providers);
    const envelope = await seal(key, {input:parsed.data,plan});
    await db.prepare("INSERT INTO demo_plans(owner_hash,request_id,input_hash,envelope,created_at,expires_at) VALUES (?,?,?,?,?,?) ON CONFLICT(owner_hash,request_id) DO NOTHING")
      .bind(ownerHash,requestId,inputHash,envelope,now,now+lifetime).run();
    const row = await db.prepare("SELECT id,input_hash,envelope FROM demo_plans WHERE owner_hash=? AND request_id=? AND retired=0 AND expires_at>?")
      .bind(ownerHash,requestId,now).first<{id:number,input_hash:string,envelope:string}>();
    if (!row || row.input_hash !== inputHash) return json({error:"This submission ID already belongs to another plan."},409);
    const saved = await unseal(key,row.envelope);
    return json({sessionId:row.id,...saved.plan},200,{"Set-Cookie":cookie(token)});
  }
  if (path === "/api/my-plans" && method === "GET") {
    const rows = await db.prepare("SELECT id,created_at,envelope FROM demo_plans WHERE owner_hash=? AND retired=0 AND expires_at>? ORDER BY id DESC")
      .bind(ownerHash,now).all<{id:number,created_at:number,envelope:string}>();
    return json(await Promise.all(rows.results.map(async row=>{
      const {input,plan} = await unseal(key,row.envelope);
      return {id:row.id,alias:input.alias,urgency:plan.triage.urgency,created_at:new Date(row.created_at*1000).toISOString()};
    })));
  }
  const match=/^\/api\/session\/([1-9][0-9]{0,12})(\/progress)?$/.exec(path);
  if (!match) return missing();
  const id = Number(match[1]);
  const own = "id=? AND owner_hash=? AND retired=0 AND expires_at>?";
  if (method === "PATCH" && match[2]) {
    const data=await readBody(request);
    if (!data || typeof data.key!=="string" || !/^\d{1,6}$/.test(data.key) || typeof data.checked !== "boolean")
      return json({error:"Invalid checklist item."},400);
    const pointer='$."'+data.key+'"';
    const row=await db.prepare("UPDATE demo_plans SET progress=json_set(progress,?,json(?)) WHERE "+own+
      " AND (json_type(progress,?) IS NOT NULL OR (SELECT count(*) FROM json_each(progress))<100) RETURNING progress")
      .bind(pointer,JSON.stringify(data.checked),id,ownerHash,now,pointer).first<{progress:string}>();
    if (!row) return missing();
    return json({progress:JSON.parse(row.progress)});
  }
  if (method === "DELETE" && !match[2]) {
    const row=await db.prepare("UPDATE demo_plans SET retired=1, envelope='', progress='{}' WHERE "+own+" RETURNING id")
      .bind(id,ownerHash,now).first();
    return row ? json({ok:true}) : missing();
  }
  if (method !== "GET" || match[2]) return json({error:"Method unavailable."},405);
  const row=await db.prepare("SELECT envelope,progress,created_at FROM demo_plans WHERE "+own)
    .bind(id,ownerHash,now).first<{envelope:string,progress:string,created_at:number}>();
  if (!row) return missing();
  const {input,plan}=await unseal(key,row.envelope);
  const session={id,alias:input.alias,location:input.location,locationZone:plan.triage.locationZone,
    urgency:plan.triage.urgency,topNeeds:JSON.stringify(plan.triage.topNeeds),flags:JSON.stringify(plan.triage.flags),
    immediateNeeds:JSON.stringify(input.immediateNeeds),barriers:JSON.stringify(input.barriers),triageComplete:true,createdAt:new Date(row.created_at*1000).toISOString()};
  return json({session,plan:{sessionId:id,plan48h:JSON.stringify(plan.plan48h),plan14d:JSON.stringify(plan.plan14d),
    userScript:plan.userScript,resources:JSON.stringify(plan.resources),phoneCard:JSON.stringify(plan.phoneCard),
    outreachSummary:JSON.stringify(plan.outreachSummary)},progress:JSON.parse(row.progress)});
}

export async function servePathways(request: Request, env: {PLANS:D1Database,ASSETS:Fetcher}) {
  const url=new URL(request.url);
  if (url.pathname.startsWith("/api/")) {
    try { return await api(request,env.PLANS,url); }
    catch (error) {
      if (error instanceof SyntaxError) return json({error:"Invalid JSON."},400);
      if (error instanceof Error && ["body","size","media"].includes(error.message))
        return json({error:"A JSON request under 8 KB is required."},error.message==="size"?413:error.message==="media"?415:400);
      return json({error:"The plan service is temporarily unavailable."},503);
    }
  }
  if (!["GET","HEAD"].includes(request.method)) return new Response(null,{status:405});
  if (url.pathname === "/wao-cli.json") return json({name:"Hollywood Pathways",transport:"Streamable HTTP",url:url.origin+"/mcp",authentication:"Basic"});
  if (!["/","/index.html","/favicon.svg"].includes(url.pathname) && !/^\/assets\/[a-zA-Z0-9._-]+$/.test(url.pathname)) return new Response(null,{status:404});
  const res = await env.ASSETS.fetch(new Request(url.origin+url.pathname,{method:request.method}));
  if (res.ok && request.method==="GET" && ["/","/index.html"].includes(url.pathname) && !owner(request)) {
    const out=new Response(res.body,res); out.headers.set("Set-Cookie",cookie());return out;
  }
  return res;
}
