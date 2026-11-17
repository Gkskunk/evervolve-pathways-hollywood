pyenv: cannot rehash: /Users/gregkerr/.pyenv/shims isn't writable
import type { Express, Request } from "express";
import type { Server } from "http";
import { storage, newOwnerToken } from "./storage";
import { intakeFormSchema } from "@shared/schema";
import type { TriageResult, HollywoodResource, ImmediateNeed, BarrierFlag, LocationZone, Urgency } from "@shared/schema";
import { z } from "zod";
import fs from "fs";
import path from "path";

// Load Hollywood resources - try multiple paths for dev/prod
function loadResources(): HollywoodResource[] {
  const cwd = process.cwd();
  const possiblePaths = [
    path.join(cwd, "server", "data", "hollywood_resources.json"),
    path.join(cwd, "data", "hollywood_resources.json"),
  ];
  for (const p of possiblePaths) {
    try {
      const raw = fs.readFileSync(p, "utf-8");
      console.log(`Loaded resources from ${p}`);
      return JSON.parse(raw);
    } catch { /* try next */ }
  }
  console.error("Failed to load hollywood_resources.json from any path");
  return [];
}

let hollywoodResources: HollywoodResource[] = loadResources();

// Agent logic functions (deterministic, no LLM needed for core routing)

function runTriageAgent(data: { alias: string; location: string; immediateNeeds: string[]; barriers: string[] }): TriageResult {
  const flags = data.barriers as BarrierFlag[];
  const topNeeds = [...data.immediateNeeds] as ImmediateNeed[];

  // Determine urgency
  let urgency: Urgency = "this_week";
  const immediateUrgencyNeeds = ["shelter_tonight", "food_now", "safety_from_violence", "medical", "mental_health"];
  if (topNeeds.some(n => immediateUrgencyNeeds.includes(n))) {
    urgency = "immediate";
  } else if (topNeeds.some(n => ["shower", "clothing", "phone_charging"].includes(n))) {
    urgency = "today";
  }

  // Proactive flag detection
  const enhancedFlags = [...flags];
  // If they mention sleeping outside, flag urgent
  const locationLower = data.location.toLowerCase();
  if (locationLower.includes("outside") || locationLower.includes("street") || locationLower.includes("tent") || locationLower.includes("car")) {
    if (!topNeeds.includes("shelter_tonight")) {
      topNeeds.unshift("shelter_tonight");
    }
    urgency = "immediate";
  }

  // Determine location zone
  let locationZone: LocationZone = "central_hollywood";
  if (locationLower.includes("east") || locationLower.includes("thai town") || locationLower.includes("little armenia")) {
    locationZone = "east_hollywood";
  } else if (locationLower.includes("west hollywood") || locationLower.includes("weho")) {
    locationZone = "west_hollywood_adjacent";
  } else if (locationLower.includes("los feliz") || locationLower.includes("griffith")) {
    locationZone = "los_feliz_border";
  }

  return {
    urgency,
    flags: enhancedFlags,
    topNeeds,
    locationZone,
    alias: data.alias,
    location: data.location,
  };
}

function runNavigatorAgent(triage: TriageResult): HollywoodResource[] {
  const matched: HollywoodResource[] = [];
  const seen = new Set<string>();

  function addResource(id: string) {
    if (seen.has(id)) return;
    const r = hollywoodResources.find(r => r.id === id);
    if (r && r.verified !== false) { matched.push(r); seen.add(id); }
  }

  // Mental health crisis — ALWAYS lead with 988
  if (triage.topNeeds.includes("mental_health") || triage.flags.includes("mental_health")) {
    addResource("didi-hirsch-988");
  }

  // Substance use crisis
  if (triage.topNeeds.includes("substance_use_support") || triage.flags.includes("substance_use")) {
    addResource("didi-hirsch-988");
    addResource("weingart");
  }

  // DV flag — route to 211 confidentially
  if (triage.flags.includes("domestic_violence")) {
    addResource("lahsa");
  }

  // Youth + LGBTQ
  if (triage.flags.includes("youth_under_25") && triage.flags.includes("lgbtq")) {
    addResource("lgbt-center-youth");
    addResource("covenant-house");
  } else if (triage.flags.includes("youth_under_25")) {
    addResource("covenant-house");
    addResource("lgbt-center-youth");
  } else if (triage.flags.includes("lgbtq")) {
    addResource("center-hollywood");
    addResource("lgbt-center-youth");
  }

  // Shelter tonight
  if (triage.topNeeds.includes("shelter_tonight")) {
    addResource("path-hollywood");
    addResource("salvation-army-hollywood");
    addResource("lahsa");
    addResource("lodi-place");
  }

  // Food now
  if (triage.topNeeds.includes("food_now")) {
    addResource("food-on-foot");
    addResource("center-hollywood");
    addResource("salvation-army-hollywood");
    addResource("st-francis");
  }

  // Shower / clothing
  if (triage.topNeeds.includes("shower") || triage.topNeeds.includes("clothing")) {
    addResource("center-hollywood");
    addResource("st-francis");
  }

  // ID documents
  if (triage.topNeeds.includes("ID_documents") || triage.flags.includes("no_ID")) {
    addResource("dmv-hollywood");
    addResource("st-francis");
  }

  // Medical
  if (triage.topNeeds.includes("medical")) {
    addResource("center-hollywood");
    addResource("lahsa");
  }

  // General case management if nothing else matched much
  if (matched.length < 3) {
    addResource("path-hollywood");
    addResource("center-hollywood");
    addResource("lahsa");
  }

  // Always ensure LAHSA 211 is available as a fallback
  addResource("lahsa");

  return matched.slice(0, 7);
}

function generateActionPlan(triage: TriageResult, resources: HollywoodResource[]) {
  const referral = { action: "Contact 211 LA to ask about current shelter and essential-service options", phone: "211", estimatedTime: "Time varies", whatToSay: `"I am near ${triage.location}. I need help with ${triage.topNeeds.join(", ").replace(/_/g, " ")}. What options are currently available?"`, fallback: "Check the official provider source and ask about current service and eligibility requirements.", quickWin: true };
  const contacts = resources.filter(r => r.id !== "lahsa").slice(0, 4).map(r => ({ action: `Contact ${r.name} before traveling`, location: r.address, phone: r.phone, estimatedTime: "Confirm with provider", whatToSay: `"Hi, I use the name ${triage.alias}. What services are available today, and what do I need for intake?"`, fallback: "If unavailable, ask 211 LA about alternatives.", quickWin: true }));
  return {
    plan48h: { sections: [
      { title: "Start with current information", steps: [referral] },
      { title: "Confirm services before travel", steps: contacts },
      { title: "Your next check-in", steps: [{ action: "Write down the provider’s advice, contact name, and next available appointment", whatToSay: "What should I bring, and when should I follow up?", fallback: "Contact 211 LA if an option is unavailable or your needs change." }] }
    ] },
    plan14d: { sections: [
      { title: "Build a connection", goal: "Identify a service navigator", steps: [{ action: "Ask a provider or 211 LA about a case-management or coordinated-entry connection", whoCanHelp: "A provider navigator or 211 LA", goal: "Agree on the next contact or appointment" }] },
      { title: "Prepare for appointments", goal: "Understand requirements", steps: [{ action: "Ask which documents are needed and what alternatives exist if you do not have them", whoCanHelp: "Your provider or case manager", goal: "Prepare the items the provider actually requests" }] },
      { title: "Review your next steps", goal: "Keep the plan current", steps: [{ action: "Check completed steps and update contacts as availability changes", whoCanHelp: "A trusted support person or provider", goal: "Keep an achievable next step, with a backup option" }] }
    ] }
  };
}

function generateScripts(triage: TriageResult, resources: HollywoodResource[]) {
  const topNeedsLabels: Record<string, string> = {
    shelter_tonight: "a safe place to sleep tonight",
    food_now: "food",
    shower: "a shower",
    clothing: "clean clothing",
    ID_documents: "help getting my ID",
    phone_charging: "a place to charge my phone",
    medical: "medical help",
    mental_health: "someone to talk to about how I'm feeling",
    substance_use_support: "help with substance use",
    safety_from_violence: "safety — I don't feel safe",
    pet_care: "help keeping my pet safe with me",
    partner_housing_together: "housing for me and my partner together",
  };

  const needsText = triage.topNeeds
    .slice(0, 2)
    .map(n => topNeedsLabels[n] || n.replace(/_/g, " "))
    .join(" and ");

  const topResource = resources[0];

  const userScript = `Hi, my name is ${triage.alias}. I'm near ${triage.location} in Hollywood. I need help with ${needsText}. I heard you might be able to help me.`;

  const phoneCard = {
    name: triage.alias,
    topNeed: needsText,
    resourceName: topResource?.name || "Call 211",
    resourceAddress: topResource?.address || "Phone available 24/7",
    resourcePhone: topResource?.phone || "211",
  };

  const outreachSummary = {
    alias: triage.alias,
    locationZone: triage.locationZone,
    urgency: triage.urgency,
    topNeeds: triage.topNeeds,
    flags: triage.flags,
    recommendedResources: resources.map(r => ({
      name: r.name,
      address: r.address,
      phone: r.phone,
      types: r.type,
    })),
    generatedAt: new Date().toISOString(),
  };

  return { userScript, phoneCard, outreachSummary };
}

const ownerToken = (req: Request) => (req.headers.cookie || "").split(";").map(s => s.trim()).find(s => s.startsWith("hp_owner="))?.slice(9) || "";

export async function registerRoutes(server: Server, app: Express) {
  app.use("/api", (_req, res, next) => { res.setHeader("Cache-Control", "no-store"); next(); });
  app.get("/api/health", (_req, res) => res.json({ ok: true, environment: "local", planner: "rules-based" }));
  app.get("/api/my-plans", (req, res) => res.json(ownerToken(req) ? storage.listOwned(ownerToken(req)) : []));
  // Get all resources
  app.get("/api/resources", (_req, res) => {
    res.json(hollywoodResources);
  });

  // Get resources by filter
  app.get("/api/resources/filter", (req, res) => {
    const typeFilter = req.query.type as string | undefined;
    const flagFilter = req.query.flag as string | undefined;

    let filtered = hollywoodResources;

    if (typeFilter) {
      const types = typeFilter.split(",");
      filtered = filtered.filter(r => r.type.some(t => types.includes(t)));
    }

    if (flagFilter) {
      const flags = flagFilter.split(",");
      filtered = filtered.filter(r =>
        r.priority_flags?.some(f => flags.includes(f))
      );
    }

    res.json(filtered);
  });

  // Submit intake and get full plan
  app.post("/api/intake", (req, res) => {
    try {
      const data = intakeFormSchema.parse(req.body);

      // Step 1: Triage Agent
      const triage = runTriageAgent(data);

      // Step 2: Navigator Agent
      const resources = runNavigatorAgent(triage);

      // Step 3: Action Plan Agent
      const plans = generateActionPlan(triage, resources);

      // Step 4: Script Agent
      const scripts = generateScripts(triage, resources);

      // Save to database
      const session = storage.createSession({
        alias: data.alias,
        location: data.location,
        locationZone: triage.locationZone,
        immediateNeeds: JSON.stringify(data.immediateNeeds),
        barriers: JSON.stringify(data.barriers),
        urgency: triage.urgency,
        topNeeds: JSON.stringify(triage.topNeeds),
        flags: JSON.stringify(triage.flags),
        triageComplete: true,
      });

      const actionPlan = storage.createActionPlan({
        sessionId: session.id,
        plan48h: JSON.stringify(plans.plan48h),
        plan14d: JSON.stringify(plans.plan14d),
        resources: JSON.stringify(resources),
        userScript: scripts.userScript,
        phoneCard: JSON.stringify(scripts.phoneCard),
        outreachSummary: JSON.stringify(scripts.outreachSummary),
      });

      const token = ownerToken(req) || newOwnerToken();
      storage.bindOwner(session.id, token);
      res.cookie("hp_owner", token, { httpOnly: true, sameSite: "strict", path: "/", maxAge: 30 * 86400000 });
      res.json({
        sessionId: session.id,
        triage,
        resources,
        plan48h: plans.plan48h,
        plan14d: plans.plan14d,
        userScript: scripts.userScript,
        phoneCard: scripts.phoneCard,
        outreachSummary: scripts.outreachSummary,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid intake data", details: error.errors });
      } else {
        console.error("Intake error:", error);
        res.status(500).json({ error: "Something went wrong. Please try again." });
      }
    }
  });

  // Get session by ID
  app.get("/api/session/:id", (req, res) => {
    const id = parseInt(String(req.params.id));
    if (!storage.owns(id, ownerToken(req))) return res.status(404).json({ error: "Saved plan not found in this browser" });
    const session = storage.getSession(id);
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }
    const plan = storage.getActionPlanBySession(id);
    res.json({ session, plan, progress: storage.progress(id) });
  });
  app.patch("/api/session/:id/progress", (req, res) => {
    const id = Number(req.params.id);
    if (!storage.owns(id, ownerToken(req))) return res.status(404).json({ error: "Plan not found" });
    const { key, checked } = req.body;
    if (typeof key !== "string" || !/^\d{1,6}$/.test(key) || typeof checked !== "boolean") return res.status(400).json({ error: "Invalid progress update" });
    const progress = storage.progress(id);
    if (Object.keys(progress).length >= 100 && !(key in progress)) return res.status(400).json({ error: "Progress limit reached" });
    progress[key] = checked; storage.setProgress(id, progress); res.json({ progress });
  });
  app.delete("/api/session/:id", (req, res) => {
    const id = Number(req.params.id);
    if (!storage.owns(id, ownerToken(req))) return res.status(404).json({ error: "Plan not found" });
    storage.deleteOwned(id); res.json({ ok: true });
  });

}
