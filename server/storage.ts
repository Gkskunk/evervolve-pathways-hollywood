pyenv: cannot rehash: /Users/gregkerr/.pyenv/shims isn't writable
import { sessions, actionPlans, type Session, type InsertSession, type ActionPlan, type InsertActionPlan } from "@shared/schema";
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq } from "drizzle-orm";
import { randomBytes, createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const dbFile = process.env.DB_PATH || ".data/hollywood.db";
fs.mkdirSync(path.dirname(dbFile), { recursive: true });
const sqlite = new Database(dbFile);
sqlite.pragma("journal_mode = WAL");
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
      CREATE TABLE IF NOT EXISTS session_access (
        session_id INTEGER PRIMARY KEY,
        owner_hash TEXT NOT NULL,
        progress TEXT NOT NULL DEFAULT '{}',
        expires_at INTEGER NOT NULL DEFAULT 0
      );
    `);
    const columns = sqlite.prepare("PRAGMA table_info(session_access)").all() as { name: string }[];
    if (!columns.some(column => column.name === "expires_at")) sqlite.exec("ALTER TABLE session_access ADD COLUMN expires_at INTEGER NOT NULL DEFAULT 0");
    sqlite.prepare("UPDATE session_access SET expires_at=? WHERE expires_at=0").run(Date.now() + 30 * 86400000);
  }

  createSession(data: InsertSession): Session {
    return db.insert(sessions).values({ ...data, createdAt: new Date().toISOString() }).returning().get()!;
  }

  getSession(id: number): Session | undefined {
    return db.select().from(sessions).where(eq(sessions.id, id)).get();
  }

  updateSession(id: number, data: Partial<InsertSession>): Session | undefined {
    return db.update(sessions).set(data).where(eq(sessions.id, id)).returning().get();
  }

  createActionPlan(data: InsertActionPlan): ActionPlan {
    return db.insert(actionPlans).values({ ...data, createdAt: new Date().toISOString() }).returning().get()!;
  }

  getActionPlanBySession(sessionId: number): ActionPlan | undefined {
    return db.select().from(actionPlans).where(eq(actionPlans.sessionId, sessionId)).get();
  }

  bindOwner(sessionId: number, token: string) {
    sqlite.prepare("INSERT INTO session_access(session_id,owner_hash,expires_at) VALUES(?,?,?)").run(sessionId, ownerHash(token), Date.now() + 30 * 86400000);
  }
  owns(sessionId: number, token: string) {
    return !!token && !!sqlite.prepare("SELECT 1 FROM session_access WHERE session_id=? AND owner_hash=? AND expires_at>?").get(sessionId, ownerHash(token), Date.now());
  }
  listOwned(token: string) {
    return sqlite.prepare("SELECT s.id,s.alias,s.created_at,s.urgency FROM sessions s JOIN session_access a ON a.session_id=s.id WHERE a.owner_hash=? AND a.expires_at>? ORDER BY s.id DESC").all(ownerHash(token), Date.now());
  }
  progress(sessionId: number) {
    const row = sqlite.prepare("SELECT progress FROM session_access WHERE session_id=?").get(sessionId) as { progress: string } | undefined;
    return JSON.parse(row?.progress || "{}");
  }
  setProgress(sessionId: number, progress: Record<string, boolean>) {
    sqlite.prepare("UPDATE session_access SET progress=? WHERE session_id=?").run(JSON.stringify(progress), sessionId);
  }
  deleteOwned(sessionId: number) {
    sqlite.transaction(() => {
      sqlite.prepare("DELETE FROM action_plans WHERE session_id=?").run(sessionId);
      sqlite.prepare("DELETE FROM session_access WHERE session_id=?").run(sessionId);
      sqlite.prepare("DELETE FROM sessions WHERE id=?").run(sessionId);
    })();
  }
}

export const newOwnerToken = () => randomBytes(32).toString("base64url");
const ownerHash = (token: string) => createHash("sha256").update(token).digest("hex");

export const storage = new DatabaseStorage();
