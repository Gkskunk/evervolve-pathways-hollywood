import type { Express, Request } from "express";
import type { Server } from "http";
import { buildPlan } from "./planner";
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

      const {triage, resources, ...content} = buildPlan(data, hollywoodResources);
      const {plan48h, plan14d, ...scripts} = content;
      const plans = {plan48h, plan14d};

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
