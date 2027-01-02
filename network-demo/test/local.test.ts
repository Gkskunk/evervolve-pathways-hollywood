import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { all, checked, cities, defaults, expires, filters, localMatches, records, zipOptions } from "../shared/local";

const now=new Date("2027-01-02T18:00:00Z");
const pick=(q:Partial<typeof defaults>,at=now)=>localMatches({...defaults,...q},at);
test("service inventory: reviewed sites, official pages, unique service keys",()=>{
  assert.equal(records.length,30);
  assert.equal(new Set(records.map(r=>r.key)).size,20);
  assert.equal(new Set(records.map(r=>r.key+r.title)).size,records.length);
  assert.equal(pick({}).length,27);
  assert.deepEqual(pick({status:"Held"}).map(r=>r.key).sort(),["ascencia","safe"]);
  assert.equal(pick({status:"Closed"}).length,1);
  const hosts=["www.burbankca.gov","www.glendaleca.gov","www.ascenciaca.org","www.homeagainla.org","www.lapl.org","burbanklibrary.org","www.weingart.org","hollywoodhub.org","www.sabancommunityclinic.org","downtownwomenscenter.org","aichc.org","locator.lacounty.gov"];
  for(const r of records){
    assert.equal(r.checked,checked);
    assert.equal(r.expires,expires);
    assert.ok(r.sources.length && r.address && (r.hold || (r.hours && r.note)));
    for(const url of r.sources){
      const u=new URL(url);
      assert.ok(u.protocol==="https:" && hosts.includes(u.hostname) && !u.username && !u.password);
    }
  }
});

test("every city/ZIP pair stays local; invalid, injected and incompatible data rejected",()=>{
  for(const city of cities)for(const zip of zipOptions(city)){
    const list=pick({city,zip,status:all});
    assert.ok(list.length && list.every(r=>r.city===city && r.zip===zip));
  }
  for(const q of [{city:"Glendale",zip:"91502"},{zip:"90028 "},{zip:90028},{city:["Burbank"]},{status:"Live"},{mode:"Phone"},{topic:"__proto__"},{notes:"CANARY"},{phone:"CANARY"},{location:"CANARY"}])
    assert.throws(()=>localMatches({...defaults,...q},now));
});

test("no-phone routes never include appointment, assessment, conflicting or closed listings",()=>{
  for(const city of cities){
    const hits=pick({city,mode:"Walk-in",status:all});
    assert.ok(hits.length && hits.every(r=>r.mode==="Walk-in" && r.status==="Source checked"));
  }
  assert.deepEqual(pick({zip:"90028",topic:"Hygiene",mode:"Walk-in"}).map(r=>r.key),["saban"]);
  assert.deepEqual(pick({zip:"90028",topic:"Housing help",mode:"Walk-in"}).map(r=>r.key),["hub"]);
  assert.equal(pick({topic:"Shelter inquiry",mode:"Walk-in"}).length,0);
  assert.deepEqual(pick({topic:"Shelter inquiry"}).map(r=>r.mode),["Assessment"]);
  assert.equal(pick({topic:"Crisis support"}).length,0);
  assert.ok(pick({topic:"Routine care"}).every(r=>!r.title.includes("988")));
  assert.equal(pick({city:"Burbank",topic:"Accessibility"})[0].mode,"Appointment");
  assert.equal(pick({city:"Burbank",topic:"Accessibility",mode:"Walk-in"}).length,0);
  for(const topic of filters.topic)assert.ok(pick({topic,mode:"Walk-in"}).every(r=>r.mode==="Walk-in"));
});

test("known closure follows Pacific date; expiry, bad clocks and future-dated reviews fail closed",()=>{
  const q={zip:"91205",topic:"Internet"};
  assert.equal(pick(q,new Date("2027-01-04T07:59:59Z")).length,0);
  assert.equal(pick(q,new Date("2027-01-04T08:00:00Z")).length,1);
  assert.equal(pick({},new Date("2027-01-15T23:59:59.999Z")).length,28);
  for(const at of [new Date("invalid"),new Date("2027-01-01"),new Date(expires)]){
    assert.equal(pick({},at).length,0);
    assert.ok(pick({status:all},at).every(r=>r.status==="Expired" && !r.address && !r.hours && !r.phone));
  }
  for(const status of ["Held","Closed"])
    assert.ok(pick({status}).every(r=>r.reason && !r.address && !r.phone && !r.hours && !r.note));
});

test("contact canaries: no fax, wrong-site number, replacement URL, changed schedule or duplicate override",()=>{
  const contacts:Record<string,string>={
    arc:"818-548-3775",jude:"818-842-7461",hollywood:"323-856-8260",central:"213-228-7000",
    weingart:"213-833-5020",ascencia:"818-246-7900",pantry:"818-246-5586",youth:"818-548-2790",
    verdugo:"818-409-0476",glibrary:"818-548-2021",safe:"818-235-1022",clinic:"818-843-9900",
    bc:"818-238-5600",bv:"818-238-5620",nw:"818-238-5640",hala:"818-848-2822"
  };
  for(const row of records)assert.equal(row.phone,contacts[row.key]??"");
  const base=records.find(r=>r.key==="bc" && r.topic==="Internet")!;
  for(const patch of [{phone:"818-842-8344"},{phone:contacts.bv},{sources:["https://example.invalid/"]},{hours:"CANARY"},{checked:"2025-01-01"}]){
    const changed={...base,...patch};
    assert.deepEqual(localMatches(defaults,now,[changed]),[]);
    assert.deepEqual(localMatches(defaults,now,[base,changed]),[]);
  }
  const card=readFileSync("shared/help-card.txt","utf8");
  assert.ok(card.includes("Do not travel on this information at or after January 15, 2027 at 4:00 PM PT (January 16, 2027 at 00:00 UTC)."));
  assert.deepEqual(card.match(/\d{3}-\d{3}-\d{4}/g),["800-548-6047",contacts.ascencia,contacts.glibrary,contacts.bc,contacts.safe,contacts.hala]);
  assert.doesNotMatch(card,/CANARY|@|DEMO-|\b\d{5}\b/);
});

test("91506 program evidence: no site, service, client group or hours substitution",()=>{
  const q={city:"Burbank",zip:"91506",topic:"Food"};
  const food=pick(q);
  assert.deepEqual(food.map(r=>r.title),["Pantry pickup","Sack lunch"]);
  for(const [i,r] of food.entries()){
    assert.equal(r.address,"1304 W Burbank Blvd");
    assert.equal(r.mode,"Confirm first");
    assert.match(r.note,/Saturday/);
    assert.doesNotMatch(r.hours,/Sat|Sunday|2244|Buena Vista|available now/i);
    const facts=r.evidence!;
    assert.deepEqual(Object.keys(facts),["Location","Service","Eligibility","Hours"]);
    assert.ok(facts.Location.sources.some(s=>s.endsWith("about-5-4")));
    assert.ok(facts.Location.sources.some(s=>s.includes("homeless-services-faq")));
    for(const field of [facts.Service,facts.Eligibility,facts.Hours])
      assert.ok(field.sources.includes("https://www.homeagainla.org/about-5"+(i?"-2":"")));
    for(const f of Object.values(facts))assert.ok(f.sources.every(s=>r.sources.includes(s)));
    assert.equal(localMatches(defaults,now,[{...r,evidence:food[1-i].evidence}]).length,0);
  }
  assert.match(food[0].hours,/Mon and Fri 9am-noon.*Tue through Thu 9am-noon/);
  assert.match(food[1].hours,/Mon through Fri 10:30am-noon/);
  for(const mode of ["Walk-in","Appointment","Assessment"])assert.deepEqual(pick({...q,mode}),[]);
  for(const zip of ["91504","91505","91502"])assert.ok(pick({...q,zip}).every(r=>r.key!=="hala"));
  for(const topic of filters.topic.filter(t=>t!==all && t!=="Food"))assert.deepEqual(pick({...q,topic}),[]);
  assert.deepEqual(pick(q,new Date("2027-01-15T16:00:00-08:00")),[]);
  assert.ok(pick({...q,status:all},new Date(expires)).every(r=>!r.evidence&&!r.phone&&!r.address&&!r.hours));
});
