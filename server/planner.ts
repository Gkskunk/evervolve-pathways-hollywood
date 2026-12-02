import type { IntakeFormData, TriageResult, HollywoodResource, ImmediateNeed, BarrierFlag, LocationZone, Urgency } from "../shared/schema";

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

function runNavigatorAgent(triage: TriageResult, hollywoodResources: HollywoodResource[]): HollywoodResource[] {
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
  const emergency = {action:"For immediate physical danger or a medical emergency, call 911",phone:"911",estimatedTime:"Emergency services",whatToSay:"Describe the emergency and your location.",fallback:"Ask someone nearby to call if you cannot.",quickWin:true};
  const firstSteps = [referral];
  if (resources[0]?.id === "didi-hirsch-988") firstSteps.unshift({...referral, action:"Call or text 988 for crisis support",phone:"988",whatToSay:"I would like to speak with a crisis counselor.",fallback:"Call 911 for immediate physical danger or a medical emergency."});
  if (triage.topNeeds.includes("medical") || triage.topNeeds.includes("safety_from_violence")) firstSteps.unshift(emergency);
  const contacts = resources.filter(r => r.id !== "lahsa" && r.phone).slice(0, 4).map(r => ({ action: `Contact ${r.name} before traveling`, location: r.address, phone: r.phone, estimatedTime: "Confirm with provider", whatToSay: `"Hi, I use the name ${triage.alias}. What services are available today, and what do I need for intake?"`, fallback: "If unavailable, ask 211 LA about alternatives.", quickWin: true }));
  return {
    plan48h: { sections: [
      { title: "Start with current information", steps: firstSteps },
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

  const topResource = resources.find(r => r.phone);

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

export function buildPlan(data: IntakeFormData, directory: HollywoodResource[]) {
  const triage = runTriageAgent(data);
  const resources = runNavigatorAgent(triage, directory);
  const plans = generateActionPlan(triage, resources);
  const scripts = generateScripts(triage, resources);
  return { triage, resources, ...plans, ...scripts };
}
