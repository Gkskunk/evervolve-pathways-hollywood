pyenv: cannot rehash: /Users/gregkerr/.pyenv/shims isn't writable
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session tracking for intake flows
export const sessions = sqliteTable("sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  alias: text("alias").notNull(),
  location: text("location"),
  locationZone: text("location_zone"),
  immediateNeeds: text("immediate_needs"), // JSON array
  barriers: text("barriers"), // JSON array
  urgency: text("urgency"), // immediate | today | this_week
  topNeeds: text("top_needs"), // JSON array (ranked)
  flags: text("flags"), // JSON array
  triageComplete: integer("triage_complete", { mode: "boolean" }).default(false),
  createdAt: text("created_at").default("now"),
});

export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
});

export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessions.$inferSelect;

// Action plan storage
export const actionPlans = sqliteTable("action_plans", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id").notNull(),
  plan48h: text("plan_48h"), // JSON
  plan14d: text("plan_14d"), // JSON
  resources: text("resources"), // JSON array of matched resources
  userScript: text("user_script"),
  phoneCard: text("phone_card"),
  outreachSummary: text("outreach_summary"),
  createdAt: text("created_at").default("now"),
});

export const insertActionPlanSchema = createInsertSchema(actionPlans).omit({
  id: true,
  createdAt: true,
});

export type InsertActionPlan = z.infer<typeof insertActionPlanSchema>;
export type ActionPlan = typeof actionPlans.$inferSelect;

// Shared types for the intake wizard
export const immediateNeedsOptions = [
  "shelter_tonight",
  "food_now",
  "shower",
  "clothing",
  "ID_documents",
  "phone_charging",
  "medical",
  "mental_health",
  "substance_use_support",
  "safety_from_violence",
  "pet_care",
  "partner_housing_together",
] as const;

export const barrierFlags = [
  "no_ID",
  "probation_or_parole",
  "warrant",
  "domestic_violence",
  "pet",
  "couple",
  "medical_condition",
  "substance_use",
  "mental_health",
  "youth_under_25",
  "veteran",
  "lgbtq",
] as const;

export const locationZones = [
  "central_hollywood",
  "east_hollywood",
  "west_hollywood_adjacent",
  "los_feliz_border",
  "other",
] as const;

export type ImmediateNeed = (typeof immediateNeedsOptions)[number];
export type BarrierFlag = (typeof barrierFlags)[number];
export type LocationZone = (typeof locationZones)[number];
export type Urgency = "immediate" | "today" | "this_week";

// Resource type from JSON
export interface HollywoodResource {
  id: string;
  sourceUrl?: string;
  checkedAt?: string | null;
  verified?: boolean;
  name: string;
  type: string[];
  address: string;
  phone: string;
  hotline?: string;
  hours?: string;
  eligibility?: string;
  services_offered?: string[];
  notes?: string;
  geo?: { lat: number; lng: number };
  service_area?: string;
  priority_flags?: string[];
}

// Triage object
export interface TriageResult {
  urgency: Urgency;
  flags: BarrierFlag[];
  topNeeds: ImmediateNeed[];
  locationZone: LocationZone;
  alias: string;
  location: string;
}

// Intake form data
export const intakeFormSchema = z.object({
  alias: z.string().trim().min(1, "Please share a name or nickname").max(80),
  location: z.string().trim().min(1, "Please share where you are").max(300),
  immediateNeeds: z.array(z.enum(immediateNeedsOptions)).min(1, "Please select at least one need").max(12),
  barriers: z.array(z.enum(barrierFlags)).max(12).optional().default([]),
});

export type IntakeFormData = z.infer<typeof intakeFormSchema>;
