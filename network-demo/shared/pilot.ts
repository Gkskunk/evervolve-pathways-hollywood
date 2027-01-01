import { z } from "zod";
import listings from "../server/data/network_providers.json";
import centers from "../server/data/la_county_zip_centroids.json";
import demoNeeds from "./scenarios.json";

export const services = { shelter: "Shelter", meals: "Food & meals", health: "Health", legal: "Legal help", jobs: "Employment", housing_navigation: "Housing guidance" };
export const zips = Object.keys(centers).sort();
const coordinates: Record<string, number[]> = centers;
const service = z.enum(["shelter","meals","health","legal","jobs","housing_navigation"]);
const zipCode = z.string().regex(/^\d{5}$/).refine(zip => zips.includes(zip));
const query = z.object({ zip: zipCode, need: service }).strict();

// Peer ZIP-center method: straight line, not a route or a travel estimate.
function distance(from: string, to: string) {
  if (!Object.hasOwn(coordinates,to)) return null;
  const [a,b] = coordinates[from], [c,d] = coordinates[to], rad = Math.PI / 180;
  const h = Math.sin((c-a)*rad/2)**2 + Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((d-b)*rad/2)**2;
  return Math.round(3958.8 * 20 * Math.asin(Math.sqrt(h))) / 10;
}

export const directory = listings.map(({id,name,categories,zip,phone,sourceUrl,countywide,audience,contactCheck}) => {
  const uncertain = contactCheck === "unverified";
  return {id,name,categories,zip,phone: uncertain ? "" : phone,sourceUrl,countywide,audience,
    check: uncertain ? "Unverified contact" : phone ? "Phone digits found" + (zip ? " · ZIP found" : "") : "ZIP only",
    miles: null as number | null};
}).sort((a,b) => a.name.localeCompare(b.name));

export function findHelp(input: unknown) {
  const {zip,need} = query.parse(input);
  return directory.filter(p => p.categories.includes(need)).map(p => ({
    ...p, miles: p.countywide || p.id === "salvation-army-hollywood" ? null : distance(zip,p.zip)
  })).sort((a,b) => (a.miles ?? Infinity) - (b.miles ?? Infinity));
}

export const partners = ["DEMO-A","DEMO-B","DEMO-C"] as const;
export const roles = ["Listing review","Translation","Supply planning"] as const;
const partner = z.enum(partners);
const request = z.enum(["demo-need-1","demo-need-2","demo-need-3","demo-need-4","demo-need-5","demo-need-6"]);
const action = z.discriminatedUnion("type",[
  z.object({type:z.literal("queue"),id:partner,role:z.enum(roles)}).strict(),
  z.object({type:z.literal("review"),id:partner,decision:z.enum(["Checked","Hold"])}).strict(),
  z.object({type:z.literal("toggle"),id:request}).strict(),
  z.object({type:z.literal("reset")}).strict()
]);
export const needs = demoNeeds.map(n => ({id:request.parse(n.id),need:service.parse(n.category),zip:zipCode.parse(n.zip),urgency:n.urgency}));
export type State = {
  queue: {id:typeof partners[number]; role:typeof roles[number]; status:"Queued"|"Checked"|"Hold"}[];
  checked: string[];
};
export const initial: State = {queue:[],checked:[]};
export function transition(state: State, raw: unknown): State {
  const parsed = action.safeParse(raw);
  if (!parsed.success) return state;
  const a = parsed.data;
  switch (a.type) {
    case "reset": return initial;
    case "queue": return state.queue.some(r=>r.id===a.id) ? state :
      {...state,queue:[...state.queue,{id:a.id,role:a.role,status:"Queued"}]};
    case "review": return {...state,queue:state.queue.map(r=>r.id===a.id && r.status==="Queued" ? {...r,status:a.decision} : r)};
    case "toggle": return {...state,checked:state.checked.includes(a.id) ? state.checked.filter(id=>id!==a.id) : [...state.checked,a.id]};
  }
}
