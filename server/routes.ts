import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { intakeFormSchema } from "@shared/schema";
import type { TriageResult, HollywoodResource, ImmediateNeed, BarrierFlag, LocationZone, Urgency } from "@shared/schema";
import { z } from "zod";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Hollywood resources - try multiple paths for dev/prod
function loadResources(): HollywoodResource[] {
  const possiblePaths = [
    path.join(__dirname, "data", "hollywood_resources.json"),
    path.join(process.cwd(), "server", "data", "hollywood_resources.json"),
    path.join(process.cwd(), "data", "hollywood_resources.json"),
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
  const topNeeds = data.immediateNeeds as ImmediateNeed[];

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
    if (r) { matched.push(r); seen.add(id); }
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
    addResource("didi-hirsch-988");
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
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0=Sunday

  // 48-Hour Plan
  const plan48h = {
    sections: [
      {
        title: "Right Now",
        steps: [] as any[],
      },
      {
        title: "Before 5pm Today",
        steps: [] as any[],
      },
      {
        title: "Tonight",
        steps: [] as any[],
      },
      {
        title: "Tomorrow Morning",
        steps: [] as any[],
      },
    ],
  };

  // Build steps based on triage urgency
  if (triage.urgency === "immediate") {
    // Crisis resources first
    const crisisResources = resources.filter(r =>
      r.type.includes("mental_health_crisis") || r.type.includes("suicide_prevention")
    );
    crisisResources.forEach(r => {
      plan48h.sections[0].steps.push({
        action: `Call ${r.name}`,
        location: r.address,
        phone: r.phone,
        estimatedTime: "5 minutes",
        whatToSay: `"Hi, my name is ${triage.alias}. I need help right now. I'm near ${triage.location} in Hollywood."`,
        fallback: "If no answer, call 211 — they are available 24/7.",
        quickWin: true,
      });
    });

    // Shelter resources
    const shelterResources = resources.filter(r =>
      r.type.includes("emergency_shelter") || r.type.includes("shelter_navigation") || r.type.includes("youth_shelter")
    );
    shelterResources.forEach(r => {
      plan48h.sections[0].steps.push({
        action: `Go to ${r.name} for shelter help`,
        location: r.address,
        phone: r.phone,
        estimatedTime: "30-60 minutes",
        whatToSay: `"Hi, I need a safe place to sleep tonight. My name is ${triage.alias}."`,
        fallback: "If full, call 211 and ask for shelter placement near Hollywood.",
        quickWin: false,
      });
    });
  }

  // Food resources
  const foodResources = resources.filter(r =>
    r.type.includes("meals") || r.type.includes("food_now")
  );
  foodResources.forEach(r => {
    const section = triage.topNeeds.includes("food_now") ? 0 : 1;
    plan48h.sections[section].steps.push({
      action: `Get a meal at ${r.name}`,
      location: r.address,
      phone: r.phone,
      estimatedTime: "30 minutes",
      whatToSay: `"Hi, I'd like to get a meal, please."`,
      fallback: "If closed, try another resource on this list or call 211.",
      quickWin: true,
    });
  });

  // Drop-in / services
  const dropInResources = resources.filter(r =>
    r.type.includes("drop-in") || r.type.includes("case_management")
  );
  dropInResources.forEach(r => {
    plan48h.sections[1].steps.push({
      action: `Visit ${r.name} for services`,
      location: r.address,
      phone: r.phone,
      estimatedTime: "1-2 hours",
      whatToSay: `"Hi, I'm looking for help with ${triage.topNeeds.slice(0, 2).join(' and ')}. My name is ${triage.alias}."`,
      fallback: "Call 211 if closed or full.",
      quickWin: false,
    });
  });

  // Tonight section
  plan48h.sections[2].steps.push({
    action: "If you don't have a place to sleep yet, call 211",
    location: "Phone — available 24/7",
    phone: "211",
    estimatedTime: "10 minutes",
    whatToSay: `"I need emergency shelter tonight near Hollywood. My name is ${triage.alias}."`,
    fallback: "You can also go to a hospital emergency room if you feel unsafe.",
    quickWin: true,
  });

  // Tomorrow morning
  plan48h.sections[3].steps.push({
    action: "Go to PATH Hollywood — arrive by 7:30am for shelter number",
    location: "5627 Fernwood Ave, Hollywood, CA 90028",
    phone: "(323) 960-3333",
    estimatedTime: "2 hours",
    whatToSay: `"I'm here for a shelter number and case management. My name is ${triage.alias}."`,
    fallback: "If you miss the 7:30am window, come back next day or call 211.",
    quickWin: false,
  });

  // Sunday food note
  if (dayOfWeek === 6 || dayOfWeek === 0) {
    plan48h.sections[0].steps.push({
      action: "Food on Foot Sunday meal program — Schrader Blvd near Hollywood Blvd",
      location: "Schrader Blvd near Hollywood Blvd",
      phone: "(323) 465-5820",
      estimatedTime: "30 minutes",
      whatToSay: `"I'm here for the Sunday meal."`,
      fallback: "Meals typically served 12pm-1:30pm. Arrive early.",
      quickWin: true,
    });
  }

  // 14-Day Stability Plan
  const plan14d = {
    sections: [
      {
        title: "Days 1-2: Immediate Stability",
        goal: "Find safe shelter and regular meals",
        steps: [
          {
            action: "Get connected to PATH Hollywood for shelter navigation",
            location: "5627 Fernwood Ave, Hollywood, CA 90028",
            phone: "(323) 960-3333",
            goal: "Get a case manager assigned",
            whoCanHelp: "PATH case managers",
          },
          {
            action: "Visit The Center in Hollywood for meals, showers, and clothing",
            location: "1020 N. Cole Ave, Hollywood, CA 90038",
            phone: "(323) 993-7400",
            goal: "Meet your basic needs while working on housing",
            whoCanHelp: "Drop-in staff",
          },
        ],
      },
      {
        title: "Days 3-5: Documents & ID",
        goal: "Get your California ID and important documents",
        steps: [
          {
            action: "Ask your case manager for a letter confirming your housing status",
            location: "Your assigned case management office",
            phone: "Ask your case manager",
            goal: "Get the letter needed for ID fee waiver",
            whoCanHelp: "Case manager at PATH or other assigned agency",
          },
          {
            action: "Go to DMV at 803 N. Cole Ave with the letter — ask for form DL 937 fee waiver",
            location: "803 N. Cole Ave, Hollywood, CA 90038",
            phone: "(800) 777-0133",
            goal: "Get your California ID card at no cost",
            whoCanHelp: "DMV staff — tell them you need the homeless fee waiver",
          },
        ],
      },
      {
        title: "Days 6-10: Case Management Enrollment",
        goal: "Get enrolled in coordinated entry system",
        steps: [
          {
            action: "Complete Coordinated Entry System (CES) assessment with your case manager",
            location: "PATH Hollywood or assigned agency",
            phone: "(323) 960-3333",
            goal: "Get scored and placed on housing waitlist",
            whoCanHelp: "PATH case manager or LAHSA 211",
          },
          {
            action: "Enroll in any available job training or employment programs",
            location: "PATH Hollywood employment services or Food on Foot Jobs program",
            phone: "(323) 960-3333 or (323) 465-5820",
            goal: "Start building income for housing",
            whoCanHelp: "Employment case manager",
          },
        ],
      },
      {
        title: "Days 11-14: Housing Waitlist & Income",
        goal: "Active on housing lists and building stability",
        steps: [
          {
            action: "Follow up on CES score and housing waitlist position",
            location: "Your case management office",
            phone: "Ask your case manager",
            goal: "Know where you stand and what comes next",
            whoCanHelp: "Case manager",
          },
          {
            action: "Apply for General Relief, CalFresh, Medi-Cal if not already enrolled",
            location: "DPSS office or online at benefitscal.com",
            phone: "211 for help with applications",
            goal: "Get income and food benefits while waiting for housing",
            whoCanHelp: "Case manager, 211, DPSS",
          },
        ],
      },
    ],
  };

  return { plan48h, plan14d };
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

export async function registerRoutes(server: Server, app: Express) {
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
    const id = parseInt(req.params.id);
    const session = storage.getSession(id);
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }
    const plan = storage.getActionPlanBySession(id);
    res.json({ session, plan });
  });
}
