import { z } from "zod";

// A row is one specific service at a published site, not a unique agency.
import { checked, expires, freshness } from "./window";
export { checked, expires, freshness };
export const cities = ["Los Angeles","Glendale","Burbank"] as const;
export const topics = ["Shelter inquiry","Housing help","Food","Hygiene","Storage","Routine care","Internet","Accessibility","Employment","Crisis support"] as const;
export const modes = ["Walk-in","Appointment","Confirm first","Assessment"] as const;
type Topic = typeof topics[number];
type Mode = typeof modes[number];
type City = typeof cities[number];
const glendale = "https://www.glendaleca.gov/government/departments/";
const cityGuide = glendale+"community-development/housing/homeless-services/glendale-continuum-of-care-social-service-agencies";
const library = glendale+"library-arts-culture/services/";
const jobs = glendale+"community-services-parks/verdugo-jobs-center";
const burbank = "https://www.burbankca.gov/";
const blue = burbank+"documents/d/guest/homeless-program-blue-card-7-23-25-horizontal-pdf";
const bpl = "https://burbanklibrary.org/";
const lapl = "https://www.lapl.org/";
const asc = "https://www.ascenciaca.org/get-help/";
const hub = "https://hollywoodhub.org/services";
const home = "https://www.homeagainla.org/about-5";
const merger = home+"-4";
const faq = burbank+"documents/d/guest/homeless-services-faq_final-4-22-26";
function foodEvidence(program:string) {
  return {
    Location: {finding:"Provider and city corroborate the BTAC site. The city lists Buena Vista separately, not as this pickup point.", sources:[merger,faq]},
    Service: {finding:"Program page and merger Q&A describe the service, not current supply.", sources:[program,merger]},
    Eligibility: {finding:"Published audience only. Requirements and acceptance must be confirmed.", sources:[program]},
    Hours: {finding:"Use the program window, not general BTAC hours. The Q&A mentions first-Saturday groceries, not a confirmed pickup date or lunch. Saturday is on hold.", sources:[program,merger,blue]}
  };
}
const access = lapl+"accessibility";
const laHours = "Mon-Thu 10am-8pm; Fri-Sat 9:30am-5:30pm; Sun 1-5pm";
const bHours = "Mon-Thu 10am-9pm; Fri-Sat 10am-6pm";
function site(city:City, zip:string, name:string, address:string, phone:string, ...sources:string[]) {
  return {city,zip,name,address,phone,sources};
}
const [la,g,b] = cities;
const sites = {
  jude:site(b,"91501","St. Jude’s Episcopal Church","111 S Sixth St","818-842-7461","https://locator.lacounty.gov/lac/Location/3173968/st-judes-episcopal-church"),
  arc:site(g,"91205","Adult Recreation Center","201 E Colorado St","818-548-3775",cityGuide,glendale+"community-services-parks/human-services/senior-programs-services"),
  hub:site(la,"90028","Hollywood Hub","1711 North Van Ness Ave","",hub,"https://hollywoodhub.org/contact"),
  saban:site(la,"90028","Saban Hollywood Health Center","6043 Hollywood Blvd","","https://www.sabancommunityclinic.org/locations/hollywood-health-center"),
  hollywood:site(la,"90028","Hollywood Regional Library","1623 Ivar Ave","323-856-8260",lapl+"branches/hollywood"),
  central:site(la,"90071","LA Central Library","630 W 5th St","213-228-7000",lapl+"branches/central-library"),
  weingart:site(la,"90021","Weingart Access Center","501 E 6th St","213-833-5020","https://www.weingart.org/get-help"),
  dwc:site(la,"90013","Downtown Women’s Center","442 S San Pedro St","","https://downtownwomenscenter.org/get-help/"),
  ascencia:site(g,"91204","Ascencia","1851 Tyburn St","818-246-7900",asc,cityGuide),
  pantry:site(g,"91204","Salvation Army Glendale","801 S Central Ave","818-246-5586",cityGuide),
  loaves:site(g,"91204","Catholic Charities • Loaves and Fishes","4322 San Fernando Rd","",cityGuide),
  youth:site(g,"91204","Glendale Youth Alliance","1255 S Central Ave","818-548-2790",cityGuide),
  verdugo:site(g,"91204","Verdugo Jobs Center","1255 S Central Ave","818-409-0476",jobs,"https://www.glendaleca.gov/government/americans-with-disabilities-act-ada-resources"),
  glibrary:site(g,"91205","Glendale Central Library","222 E Harvard St","818-548-2021",library+"open-hours-contact-us",library+"computer-copying-printing"),
  safe:site(b,"91502","The SAFE","401 S Front St","818-235-1022",burbank+"resources",blue),
  clinic:site(b,"91504","All-Inclusive Community Health Center","1311 N San Fernando Blvd","818-843-9900","https://aichc.org/locations","https://aichc.org/contact"),
  bc:site(b,"91502","Burbank Central Library","110 N Glenoaks Blvd","818-238-5600",bpl+"about/branches"),
  bv:site(b,"91505","Buena Vista Library","300 N Buena Vista St","818-238-5620",bpl+"about/branches"),
  nw:site(b,"91505","Northwest Library","3323 W Victory Blvd","818-238-5640",bpl+"about/branches"),
  hala:site(b,"91506","Home Again LA","1304 W Burbank Blvd","818-848-2822",merger,faq,blue,burbank+"resources")
};
type Key = keyof typeof sites;
function entry(key:Key,topic:Topic,mode:Mode,title:string,hours:string,note:string,extra:string[]=[],hold="") {
  const s = sites[key];
  const evidence = key==="hala" ? foodEvidence(extra[0]) : undefined;
  return {...s,key,topic,mode,title,hours,note,sources:[...s.sources,...extra],hold,checked,expires,evidence};
}
export const records = [
  entry("jude","Food","Confirm first","Emergency food","County lists Mon-Wed and Fri 9am-3pm; Thu 9am-noon","Agency hours, not confirmed distribution times. Call before traveling."),
  entry("arc","Food","Walk-in","Senior lunch sign-up","In-person sign-up 9-10am; lunch 11:30am","City describes a Glendale resident program for ages 60+. Confirm service days. Meals depend on supply."),
  entry("hub","Housing help","Walk-in","Case management","Mon-Fri 8:30am-2pm","Ask about housing paperwork or replacing documents. Not overnight shelter."),
  entry("hub","Hygiene","Confirm first","Laundry","Service hours unconfirmed","Ask about sign-up and machine access. Building hours are not laundry hours."),
  entry("hub","Routine care","Confirm first","On-site dental care","Select days only","Confirm the dental schedule before traveling.",["https://hollywoodhub.org/"]),
  entry("saban","Hygiene","Walk-in","Showers","Tue-Fri 7:30am-noon","Free walk-in showers. Ask about the wait and accessible facilities."),
  entry("saban","Routine care","Appointment","Medical visits","Mon-Thu 7:30am-8:30pm; Fri 7:30am-5pm","Arrange a visit first. Shower hours do not apply."),
  entry("hollywood","Internet","Walk-in","Public computers and Wi-Fi",laHours,"Ask the desk about sign-in. Computer availability is unknown."),
  entry("hollywood","Accessibility","Walk-in","Sensory kits and accommodation requests",laHours,"Ask the branch manager about aids. Allow five business days when possible; kits may be in use.",[access]),
  entry("central","Accessibility","Walk-in","Print magnifier",laHours,"Ask for History and Genealogy, lower level four. Confirm equipment access.",[access]),
  entry("weingart","Housing help","Walk-in","Housing information","Mon-Fri 7:30am-4pm","Ask at the access center about next steps. Not a shelter bed."),
  entry("dwc","Food","Walk-in","Breakfast and lunch","Daily 7:30-8:30am; lunch 11:30am-12:30pm except Thu 11am-noon","Women’s day center. Ask about participation and supplies."),
  entry("dwc","Housing help","Walk-in","New case management sign-up","Mon-Fri 8:30-9am","Women’s day center. First come, first served. Not an appointment."),
  entry("dwc","Hygiene","Walk-in","Showers and mail check","During meal periods, including daily 7:30-8:30am","Women’s day center. Ask about the queue."),
  entry("ascencia","Shelter inquiry","Assessment","Interim shelter process","No walk-in shelter hours","Assessment and program enrollment required. Call to confirm process. No direct admission.",["https://www.ascenciaca.org/programs-and-services/"]),
  entry("ascencia","Housing help","Confirm first","Access Center intake","","",[],"Provider page lists both first-come and appointment-only intake. Do not travel on this listing."),
  entry("pantry","Food","Confirm first","Food pantry","Mon-Fri 1-4pm","City listing. Confirm distribution and any paperwork first."),
  entry("loaves","Food","Confirm first","Pantry","Mon-Wed and Fri 10am-3pm","City lists a fax, not a voice line. Ask 211 to verify the visit process."),
  entry("youth","Employment","Confirm first","Youth employment training","Hours not listed","City lists ages 18-24. Ask about program requirements and scheduling."),
  entry("verdugo","Accessibility","Confirm first","Assistive job-search technology","Center: Mon-Fri 8am-5pm","Ask about available equipment and the disability resource folder. Confirm arrangements first."),
  entry("glibrary","Internet","Walk-in","Computer access","Mon-Thu 10am-8pm; Fri-Sat 10am-5pm","Library card and PIN required for desktop login. Wi-Fi is a separate option. Closed Jan 1-3, 2027."),
  entry("safe","Storage","Confirm first","Personal storage","","",[burbank+"documents/d/guest/the-safe-storage-flyer-public-1-pdf"],"City publications disagree on closing time. Verify hours and ID rules before relying on storage."),
  entry("safe","Hygiene","Appointment","Mobile showers","Published Tue-Thu 9am-1pm","Older city flyer lists one ADA-accessible stall. Call to book and reconfirm the schedule and stall.",[burbank+"documents/20124/0/Homeless+SAFE+Showers+6.26.23.pdf/4392a629-ff29-c025-bbbb-4c6cdf26204d?t=1692211517780"]),
  entry("clinic","Routine care","Appointment","Clinic scheduling","Phone Mon-Fri 8am-5pm","Call to schedule. Not emergency care. Confirm holiday closures."),
  entry("bc","Internet","Walk-in","Guest computer access",bHours+"; Sun closed","Ask for a guest pass. Computers are first come, first served.",[bpl+"technology/computers-wifi"]),
  entry("bv","Internet","Walk-in","Guest computer access",bHours+"; Sun 1-5pm","Ask for a guest pass. Computer supply varies.",[bpl+"technology/computers-wifi"]),
  entry("nw","Internet","Walk-in","Guest computer access","Mon, Wed, Thu noon-6pm; Tue noon-8pm; Sun 10am-2pm","Ask for a guest pass. Closed Fri-Sat.",[bpl+"technology/computers-wifi"]),
  entry("bc","Employment","Walk-in","Job Connect",bHours+"; Sun closed","Self-service job search and résumé tools. No library card required for Job Connect.",[bpl+"jobconnect"]),
  entry("hala","Food","Confirm first","Pantry pickup","Unhoused clients: Mon and Fri 9am-noon. Housed clients: Tue through Thu 9am-noon.","Groceries and hygiene items. Ask about the application and pickup rules. No confirmed Saturday pickup or walk-in distribution.",[home]),
  entry("hala","Food","Confirm first","Sack lunch","Mon through Fri 10:30am-noon.","Published for unhoused clients. Confirm participation and supplies first. No Saturday or walk-in pickup confirmed.",[home+"-2"])
];

export type Row = typeof records[number];
export const all = "All";
export const zipOptions = (city:string) => [...new Set(records.filter(r=>city===all || r.city===city).map(r=>r.zip))].sort();
export const filters = {
  city:[all,...cities], topic:[all,...topics], mode:[all,...modes],
  status:[all,"Source checked","Held","Closed","Expired"]
};
const option = (values:string[]) => z.string().refine(v=>values.includes(v));
const selection = z.object({
  city:option(filters.city), zip:option([all,...zipOptions(all)]), topic:option(filters.topic),
  mode:option(filters.mode), status:option(filters.status)
}).strict().refine(q=>q.zip===all || zipOptions(q.city).includes(q.zip));
export const defaults = {city:all,zip:all,topic:all,mode:all,status:"Source checked"};
function statusFor(row:Row,now:Date) {
  if (!freshness(now) || row.checked!==checked || row.expires!==expires) return "Expired";
  if (row.hold) return "Held";
  const day = new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Los_Angeles"}).format(now);
  if(row.key==="glibrary" && day>="2027-01-01" && day<="2027-01-03") return "Closed";
  return "Source checked";
}

// Reject altered contacts, unknown sources or conflicting copies, even when
// the replacement looks like a well-formatted public contact.
const identity = (r:Row)=>JSON.stringify([r.key,r.title]);
const baseline = new Map(records.map(r=>[identity(r),JSON.stringify(r)]));
export function localMatches(raw:unknown,now=new Date(),rows=records) {
  const q=selection.parse(raw);
  const seen=new Set<string>(), conflicts=new Set<string>();
  for(const r of rows) {
    const id=identity(r);
    if(seen.has(id) || baseline.get(id)!==JSON.stringify(r)) conflicts.add(id);
    seen.add(id);
  }
  return rows.flatMap(r=>{
    if(conflicts.has(identity(r))) return [];
    const status=statusFor(r,now);
    const accessibleShower=r.key==="safe" && r.topic==="Hygiene" && q.topic==="Accessibility";
    if((q.city!==all && q.city!==r.city) || (q.zip!==all && q.zip!==r.zip) ||
       (q.topic!==all && q.topic!==r.topic && !accessibleShower) || (q.status!==all && q.status!==status) ||
       (q.mode!==all && (q.mode!==r.mode || status!=="Source checked"))) return [];
    const reason=status==="Expired"?"Review expired or device date outside review window. Recheck the source.":
      status==="Closed"?"Published holiday closure through Jan 3, 2027 PT.":r.hold;
    return [{...r,status,reason,...(status==="Source checked"?{}:{phone:"",address:"",hours:"",note:"",evidence:undefined})}];
  }).sort((x,y)=>Number(y.mode==="Walk-in")-Number(x.mode==="Walk-in") || x.city.localeCompare(y.city));
}
