import { useEffect, useReducer, useState } from "react";
import { Compass, Download, ArrowUpRight, MapPin } from "lucide-react";
import { directory, findHelp, initial, needs, partners, roles, services, transition, zips } from "@shared/pilot";

const pages = {find:"Find help",network:"Directory",partner:"Partner intake",coordinator:"Coordinator",card:"Offline card"};
type Page = keyof typeof pages;
function route(): Page {
  const key = location.hash.slice(2);
  if (key==="intake") return "partner";
  return Object.hasOwn(pages,key) ? key as Page : "find";
}
function Choice({label,values,value,change,labels}:{label:string;values:readonly string[];value:string;change:(v:string)=>void;labels?:Record<string,string>}) {
  return <label>{label}<select autoComplete="off" value={value} onChange={e=>{
    if (values.includes(e.target.value)) change(e.target.value);
  }}>{values.map(v=><option key={v} value={v}>{labels?.[v]??v}</option>)}</select></label>;
}

function Listings({near}:{near:boolean}) {
  const [zip,setZip] = useState("90028");
  const [need,setNeed] = useState(near?"shelter":"all");
  const list = near ? findHelp({zip,need}) : directory.filter(p=>need==="all"||p.categories.includes(need));
  return <>
    <h1>{near?"Find help in LA County":"Provider directory"}</h1>
    <p>{near?"Choose a public ZIP area and a service. Your choices stay in this tab.":"Public listings only. These organizations have not joined this demo."}</p>
    <section className="filters">
      {near && <Choice label="ZIP area" values={zips} value={zip} change={setZip}/>}
      <Choice label="Service" values={[...(near?[]:["all"]),...Object.keys(services)]} labels={{all:"All services",...services}} value={need} change={setNeed}/>
    </section>
    <h2 role="status">{list.length} listings {near?"near "+zip+" or countywide":""}</h2>
    <p className="note">{near?"Miles are approximate, between ZIP centers, not travel distances. ":""}Source text checked January 1, 2027. Services, hours and availability are unverified. Confirm before traveling.</p>
    <div className="grid">{list.map(p=><article key={p.id}>
      <div className="place"><MapPin size={16}/>{p.countywide?"Countywide":p.miles===null?p.zip:p.zip+" · "+p.miles.toFixed(1)+" mi"}{p.audience!=="all"?" · "+p.audience:""}</div>
      <h3>{p.name}</h3>
      <p>{p.categories.map(c=>services[c as keyof typeof services]).join(" · ")}</p>
      <strong>{p.phone||"Check the source for contact details"}</strong>
      <footer><span>{p.check}</span><a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={"Public source for "+p.name+" (external)"}>Source <ArrowUpRight size={16}/></a></footer>
    </article>)}</div>
  </>;
}

export default function App(){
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
    <aside><div className="wrap"><span>LA County services: <b>211</b></span><span>Crisis support: <b>988</b></span><a href="#/card">Offline help card</a></div></aside>
    <main id="main" className="wrap" tabIndex={-1}>
      <p className="note">Information only. No enrollment, referrals, eligibility decisions or payments.</p>
      {(page==="find"||page==="network")&&<Listings key={page} near={page==="find"}/>}
      {page==="card"&&<>
        <h1>Anonymous help card</h1>
        <p>Save a plain text copy to read without internet. It contains no ZIP search, ID or demo activity.</p>
        <article><h2>Los Angeles County</h2><p>Community resources: <b>211</b><br/>Winter shelter: <b>1-800-548-6047</b><br/>Crisis support: <b>988</b></p>
        <p>Ask what is open, whether there is space, how to get there and what to bring. Availability can change.</p>
        <p>Checked January 1, 2027: <a href="https://www.211la.org/unhoused-services" rel="noreferrer">211 LA</a> and <a href="https://988lifeline.org/" rel="noreferrer">988 Lifeline</a>.</p>
        <a className="button" href="/help-card.txt" download><Download size={18}/> Save offline card (.txt)</a></article>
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
      {page==="coordinator"&&<>
        <h1>Coordinator dashboard</h1>
        <p>Synthetic records only. Review flags change this tab, not provider records. Reload to clear.</p>
        <h2 role="status">{state.queue.filter(r=>r.status==="Queued").length} pending partners · {state.checked.length} of {needs.length} scenarios checked</h2>
        {!state.queue.length&&<p><a href="#/partner">Add a demo partner</a> to practice a review.</p>}
        {state.queue.map(r=><article key={r.id}><h3>{r.id} · {r.role}</h3><p>{r.status}</p>
          {r.status==="Queued"&&["Checked","Hold"].map(decision=><button key={decision} aria-label={decision+" "+r.id} onClick={()=>dispatch({type:"review",id:r.id,decision})}>{decision}</button>)}</article>)}
        <h2>Sample needs</h2>
        <div className="grid">{needs.map(n=><article key={n.id}><div className="place">{n.id} · {n.zip}</div>
          <h3>{services[n.need]}</h3><p>Directory examples: {findHelp({zip:n.zip,need:n.need}).slice(0,2).map(p=>p.name).join("; ")}</p>
          <button aria-pressed={state.checked.includes(n.id)} onClick={()=>dispatch({type:"toggle",id:n.id})}>{state.checked.includes(n.id)?"Undo check":"Mark checked"} · {n.id}</button>
        </article>)}</div>
        <button className="reset" onClick={()=>{dispatch({type:"reset"});setId(partners[0]);setRole(roles[0]);}}>Reset demo</button>
      </>}
    </main>
  </>;
}
