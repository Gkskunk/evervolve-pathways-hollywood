import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { expires, deadline } from "@shared/window";
import { all, defaults, filters, freshness, localMatches, zipOptions } from "@shared/local";

export function useClock(){
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{
    let timer:number;
    function tick(){
      clearTimeout(timer);
      const at=new Date();
      flushSync(()=>setNow(at));
      schedule(at);
    }
    function schedule(at:Date){
      const left=Date.parse(expires)-at.getTime();
      timer=window.setTimeout(tick,left>0?Math.min(left,30000):30000);
    }
    // A mount spanning the boundary must not wait for the next polling cycle.
    const mounted=new Date();
    setNow(mounted);
    schedule(mounted);
    const events=["beforeprint","focus","pageshow","hashchange"];
    events.forEach(e=>window.addEventListener(e,tick));
    document.addEventListener("visibilitychange",tick);
    return ()=>{
      clearTimeout(timer);
      events.forEach(e=>window.removeEventListener(e,tick));
      document.removeEventListener("visibilitychange",tick);
    };
  },[]);
  return now;
}
export function Local({now}:{now:Date}){
  const [q,set]=useState(defaults);
  const list=localMatches(q,now);
  const hidden=localMatches({...q,status:all,mode:all},now).filter(r=>r.status!=="Source checked").length;
  const fields = [
    ["city","City",filters.city],["zip","Site ZIP",[all,...zipOptions(q.city)]],
    ["topic","Service",filters.topic],["mode","How to visit",filters.mode],["status","Evidence",filters.status]
  ] as const;
  return <>
    <h1>Local help</h1>
    <p>Los Angeles, including Hollywood, Glendale and Burbank. Filter by a public site, not a home address. This sample does not cover every neighborhood.</p>
    <section className="filters local" aria-label="Local filters">
      {fields.map(([key,label,values])=><label key={key}>{label}
        <select value={q[key]} autoComplete="off" onChange={e=>{
          const value=e.target.value;
          if(!values.includes(value))return;
          set({...q,[key]:value,...(key==="city"?{zip:all}:{}),...(key==="status"?{mode:all}:{}),...(key==="mode"?{status:"Source checked"}:{})});
        }}>{values.map(v=><option key={v}>{v}</option>)}</select>
      </label>)}
      <button onClick={()=>set({...q,mode:"Walk-in",status:"Source checked"})}>No phone: walk-ins</button>
      <button onClick={()=>set(defaults)}>Clear filters</button>
    </section>
    <section className="guidance">
      <h2>{q.topic==="Crisis support"?"Crisis support · separate from clinics":"Need shelter tonight?"}</h2>
      <p>No bed is confirmed. Call 211 or use browser chat or search at www.211la.org/get-help. Ask about intake cutoffs, transportation and step-free access. LAHSA lists housing access centers at www.lahsa.org/Get-Help, not beds.</p>
      <p>For a mental health crisis, call or text 988. For immediate physical danger, call 911. Without a phone, show the <a href="#/card">anonymous card</a> to someone you trust and ask for help checking options.</p>
      <small>County guidance, separate from local results · 2027-01-02 · 988lifeline.org/terms-of-service/</small>
    </section>
    <h2 role="status" aria-live="polite" aria-atomic="true">{list.length} local service entries · {q.city} · ZIP {q.zip} · {q.topic} · {q.mode} · {q.status}</h2>
    {q.zip==="91506" && q.mode==="Walk-in" && (q.topic===all||q.topic==="Food") &&
      <p className="fresh">Home Again LA requires confirmation. No walk-in pickup is verified. Ask someone you trust to check before traveling.</p>}
    <p>Source checked means the service was published, not that it is open. Times are Pacific. Call to confirm holiday closures, access, requirements and space before traveling. No placement or eligibility decisions.</p>
    <a href="#/card">Save or print the fixed card without a connection</a>
    {!freshness(now) && <p role="alert">Review expired or device date outside the review window. Recheck all sources, including the card and county guidance.</p>}
    {hidden>0 && q.status==="Source checked" && <p>{hidden} held, closed or expired for this area and service. <button onClick={()=>set({...q,status:all,mode:all})}>Review all statuses</button></p>}
    {!list.length && <p>{q.topic==="Crisis support"?"988 is a crisis line, not a local site. Use the separate crisis guidance.":"No matching site in this sample. This does not mean no help exists. Try clearing the ZIP or changing the visit type."} For accessibility, ask about entrances, seating, restrooms, communication aids and advance notice.</p>}
    <div className="grid">{list.map(r=><article key={r.key+r.title}>
      <div className="place">{r.city} · {r.zip} · {r.status}</div>
      <h3>{r.title}</h3><p>{r.name}</p>
      {r.reason?<p><b>Do not travel on this listing.</b> {r.reason}</p>:<>
        <strong>{r.topic} · {r.mode}</strong>
        <p>{r.address}<br/>{r.hours}</p><p>{r.note}</p>
        {q.mode!=="Walk-in" && r.phone && <p>Call to confirm: {r.phone}</p>}
      </>}
      <details><summary>Official sources · {r.checked} · {r.title}</summary>
        {r.evidence && <dl>{Object.entries(r.evidence).map(([field,fact])=>
          <div key={field}><dt>{field}</dt><dd>{fact.finding} Sources: {fact.sources.map(s=>r.sources.indexOf(s)+1).join(", ")}.</dd></div>)}</dl>}
        <ol>{r.sources.map(s=><li key={s}>{s}</li>)}</ol>
        <p>Review expires <time dateTime={r.expires}>{deadline}</time>.</p>
      </details>
    </article>)}</div>
  </>;
}
