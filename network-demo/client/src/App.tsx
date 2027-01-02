import { useEffect, useReducer, useState } from "react";
import { Compass, Download, MapPin } from "lucide-react";
import { accessModes } from "@shared/pilot";
import card from "@shared/help-card.txt?raw";
import { deadline, expires, warning } from "@shared/window";
import { directory, findHelp, initial, needs, partners, roles, services, transition, zips } from "@shared/pilot";

import { Local, useClock } from "./Local";
import { freshness } from "@shared/local";
const pages = {local:"Local help",find:"County examples",network:"Directory",partner:"Partner demo",coordinator:"Coordinator",card:"Offline card"};
type Page = keyof typeof pages;
function route(): Page {
  const key = location.hash.slice(2);
  if (key==="intake") return "partner";
  return Object.hasOwn(pages,key) ? key as Page : "local";
}
function Choice({label,values,value,change,labels}:{label:string;values:readonly string[];value:string;change:(v:string)=>void;labels?:Record<string,string>}) {
  return <label>{label}<select autoComplete="off" value={value} onChange={e=>{
    if (values.includes(e.target.value)) change(e.target.value);
  }}>{values.map(v=><option key={v} value={v}>{labels?.[v]??v}</option>)}</select></label>;
}

function Listings({near}:{near:boolean}) {
  const [zip,setZip] = useState("90028");
  const [need,setNeed] = useState(near?"shelter":"all");
  const [access,setAccess] = useState("silent");
  const list = near ? findHelp({zip,need,access}) : directory.filter(p=>need==="all"||p.categories.includes(need));
  return <>
    <h1>{near?"Find help in LA County":"Provider directory"}</h1>
    <p>{near?"Try a sample situation. Choices stay in this tab.":"Public references only. A listing does not mean participation. Held entries are excluded from matches."}</p>
    <section className="filters" aria-label="Sample situation">
      {near && <Choice label="ZIP area" values={zips} value={zip} change={setZip}/>}
      <Choice label="Service" values={[...(near?[]:["all"]),...Object.keys(services)]} labels={{all:"All services",...services}} value={need} change={setNeed}/>
      {near && <Choice label="Contact access" values={Object.keys(accessModes)} labels={accessModes} value={access} change={setAccess}/>}
    </section>
    <h2 role="status">{list.length} references{near?" for "+services[need as keyof typeof services]+" · "+zip+" · "+accessModes[access as keyof typeof accessModes]:""}</h2>
    {near && need==="shelter" && <p><b>No bed confirmed tonight.</b> These are ways to ask about shelter, not places to sleep. Ask which sites have space and when intake ends before traveling.</p>}
    {near && need==="housing_navigation" && <p>For weekday case management, not overnight shelter. Ask what paperwork to bring.</p>}
    {near && access==="silent" && <p>No internet or texting? Show the <a href="#/card">offline card</a> to someone you trust and ask them to check current options.</p>}
    <p className="note">Limited examples, not necessarily nearby. Miles compare ZIP centers, not travel distance. Check hours and availability before traveling.</p>
    <div className="grid">{list.map(p=><article key={p.id}>
      <div className="place"><MapPin size={16} aria-hidden/>{p.countywide?"Area-wide":p.miles===null?p.zip||"Hollywood":p.zip+" · "+p.miles.toFixed(1)+" mi"}{p.audience!=="all"?" · "+p.audience:""}</div>
      <h3>{p.name}</h3>
      {p.fit ? <>
        <strong>{p.fit.kind}</strong>
        <p>{p.fit.contact}</p>
        <p><b>When:</b> {p.fit.window}</p>
        <p>{p.fit.limit}</p>
      </> : <p>{p.categories.length?p.categories.map(c=>services[c as keyof typeof services]).join(" · ")+" · Hours and service fit unconfirmed.":"On hold: service fit not confirmed."}</p>}
      {p.phone && p.categories.length>0 && <p>Call {p.phone}{p.id==="211-la"?" (24/7)":""}</p>}
      <footer><span>{p.fit?"Public guidance":p.check} · {p.reviewedAt}</span>
        {(p.fit?.sources??[p.sourceUrl]).map(url=><span key={url}>{url}</span>)}</footer>
    </article>)}</div>
  </>;
}

export default function App(){
  const now=useClock();
  const current=freshness(now);
  const [page,setPage]=useState(route);
  const [state,dispatch]=useReducer(transition,initial);
  const [id,setId]=useState<string>(partners[0]);
  const [role,setRole]=useState<string>(roles[0]);
  const existing=state.queue.find(r=>r.id===id);
  useEffect(()=>{
    function navigate(){ setPage(route()); window.scrollTo(0,0); document.querySelector("main")?.focus(); }
    window.addEventListener("hashchange",navigate);
    return ()=>window.removeEventListener("hashchange",navigate);
  },[]);
  return <>
    <a className="skip" href="#main" onClick={e=>{e.preventDefault();document.querySelector("main")?.focus()}}>Skip to content</a>
    <header><div className="wrap">
      <div className="brand"><Compass/>Evervolve Pathways <small>LOCAL DEMO</small></div>
      <nav aria-label="Main">{Object.entries(pages).map(([key,title])=><a key={key} href={"#/"+key} aria-current={page===key?"page":undefined}>{title}</a>)}</nav>
    </div></header>
    {current && <aside><div className="wrap"><span>LA County services: <b>211</b></span><span>Crisis support: <b>988</b></span><a href="#/card">Offline help card</a></div></aside>}
    <main id="main" className="wrap" tabIndex={-1}>
      <p className="note">Information only. No enrollment, referrals, eligibility decisions or payments.</p>
      {current ? <div className="fresh" role="status">
        <b>Offline snapshot · Not live availability</b><br/>
        Review expires <time dateTime={expires}>{deadline}</time>. Confirm before travel.
      </div> : <section className="guidance expired" role="alert">
        <h1>Outside review period</h1><p>{warning}</p>
        <p>Check your clock and get updated official guidance. Saved or printed copies cannot be recalled.</p>
      </section>}
      {current && page==="local"&&<Local now={now}/>}
      {(page==="find"||page==="network")&&(current?<Listings key={page} near={page==="find"}/>:<p>Snapshot expired. Check current official sources.</p>)}
      {current && page==="card"&&<>
        <h1>Anonymous help card</h1>
        <p>Print or save this fixed card. It contains no search, ID or activity.</p>
        <article className="card">{card.trim().split("\n\n").map(block=>{
          const [title,...lines]=block.split("\n");
          return <section key={title}><h2>{title}</h2>{lines.join("\n")}</section>;
        })}</article>
        <div className="actions"><button onClick={()=>{if(freshness(new Date()))window.print()}}>Print card</button>
          <button onClick={()=>{
            if(!freshness(new Date()) || !card.includes(warning))return;
            const link=document.createElement("a");
            link.href=URL.createObjectURL(new Blob([card],{type:"text/plain;charset=utf-8"}));
            link.download="help-card.txt";
            link.click();
            setTimeout(()=>URL.revokeObjectURL(link.href),1000);
          }}><Download size={18}/> Save offline card (.txt)</button></div>
      </>}
      {page==="partner"&&<>
        <h1>Partner intake simulation</h1>
        <p>Choose an invented record to practice a review. Nothing is sent or saved. Reload to clear the demo.</p>
        <section className="filters">
          <Choice label="Synthetic ID" values={partners} value={id} change={setId}/>
          <Choice label="Sample role" values={roles} value={role} change={setRole}/>
          <button disabled={!!existing} onClick={()=>dispatch({type:"queue",id,role})}>Add to demo queue</button>
        </section>
        <p role="status">{existing && existing.id+" · "+existing.role+" · "+existing.status}</p>
        <a className="button" href="#/coordinator">View coordinator dashboard</a>
      </>}
      {current && page==="coordinator"&&<>
        <h1>Coordinator dashboard</h1>
        <p>Synthetic records only. Review flags change this tab, not provider records. Reload to clear.</p>
        <h2 role="status">{state.queue.filter(r=>r.status==="Queued").length} pending partners · {state.checked.length} of {needs.length} scenarios checked</h2>
        {!state.queue.length&&<p><a href="#/partner">Add a demo partner</a> to practice a review.</p>}
        {state.queue.map(r=><article key={r.id}><h3>{r.id} · {r.role}</h3><p>{r.status}</p>
          {r.status==="Queued"&&["Checked","Hold"].map(decision=><button key={decision} aria-label={decision+" "+r.id} onClick={()=>dispatch({type:"review",id:r.id,decision})}>{decision}</button>)}</article>)}
        <h2>Sample needs</h2>
        <div className="grid">{needs.map(n=><article key={n.id}><div className="place">{n.id} · {n.zip}</div>
          <h3>{services[n.need]}</h3><p>No voice phone · {findHelp({zip:n.zip,need:n.need,access:"silent"}).slice(0,2).map(p=>p.name).join("; ")}</p>
          <button aria-pressed={state.checked.includes(n.id)} onClick={()=>dispatch({type:"toggle",id:n.id})}>{state.checked.includes(n.id)?"Undo check":"Mark checked"} · {n.id}</button>
        </article>)}</div>
        <button className="reset" onClick={()=>{dispatch({type:"reset"});setId(partners[0]);setRole(roles[0]);}}>Reset demo</button>
      </>}
    </main>
  </>;
}
