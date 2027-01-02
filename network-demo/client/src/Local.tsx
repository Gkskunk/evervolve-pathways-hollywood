import { useEffect, useState } from "react";
import { all, defaults, filters, freshness, localMatches, zipOptions } from "@shared/local";

export function useClock(){
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{
    const tick=()=>setNow(new Date());
    const timer=setInterval(tick,30000);
    window.addEventListener("focus",tick);
    return ()=>{clearInterval(timer);window.removeEventListener("focus",tick)};
  },[]);
  return now;
}
export function Local(){
  const now=useClock();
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
    <h2 role="status" aria-live="polite">{list.length} local service entries · {q.city} · {q.topic} · {q.mode} · {q.status}</h2>
    <p>Source checked means the service was published, not that it is open. Times are Pacific. Call to confirm holiday closures, access, requirements and space before traveling. No placement or eligibility decisions.</p>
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
      <details><summary>Official sources · {r.checked}</summary>
        {r.sources.map(s=><p key={s}>{s}</p>)}
        <p>Review expires {r.expires} UTC.</p>
      </details>
    </article>)}</div>
  </>;
}
