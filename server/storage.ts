import { sessions, actionPlans, type Session, type InsertSession, type ActionPlan, type InsertActionPlan } from "@shared/schema";
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq } from "drizzle-orm";

const sqlite = new Database("sqlite.db");
const db = drizzle(sqlite);

export interface IStorage {
  createSession(data: InsertSession): Session;
  getSession(id: number): Session | undefined;
  updateSession(id: number, data: Partial<InsertSession>): Session | undefined;
  createActionPlan(data: InsertActionPlan): ActionPlan;
  getActionPlanBySession(sessionId: number): ActionPlan | undefined;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    // Create tables if they don't exist
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        alias TEXT NOT NULL,
        location TEXT,
        location_zone TEXT,
        immediate_needs TEXT,
        barriers TEXT,
        urgency TEXT,
        top_needs TEXT,
        flags TEXT,
        triage_complete INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS action_plans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER NOT NULL,
        plan_48h TEXT,
        plan_14d TEXT,
        resources TEXT,
        user_script TEXT,
        phone_card TEXT,
        outreach_summary TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      );
    `);
  }

  createSession(data: InsertSession): Session {
    return db.insert(sessions).values(data).returning().get()!;
  }

  getSession(id: number): Session | undefined {
    return db.select().from(sessions).where(eq(sessions.id, id)).get();
  }

  updateSession(id: number, data: Partial<InsertSession>): Session | undefined {
    return db.update(sessions).set(data).where(eq(sessions.id, id)).returning().get();
  }

  createActionPlan(data: InsertActionPlan): ActionPlan {
    return db.insert(actionPlans).values(data).returning().get()!;
  }

  getActionPlanBySession(sessionId: number): ActionPlan | undefined {
    return db.select().from(actionPlans).where(eq(actionPlans.sessionId, sessionId)).get();
  }
}

export const storage = new DatabaseStorage();
