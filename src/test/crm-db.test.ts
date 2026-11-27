// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { describe, expect, it } from "vitest";
import {
  addCrmFollowUp,
  getCrmLeadDetail,
  listCrmAuditLogs,
  listCrmLeads,
  updateCrmLeadState,
  type CrmD1Database,
  type CrmD1Statement,
} from "@/lib/crm/crm-db.server";
import type { CrmSessionUser } from "@/lib/crm/crm-types";

function createSyntheticSqliteDb(includeCrmOverlay: boolean): CrmD1Database {
  const sqlite = new DatabaseSync(":memory:");

  const migration001 = fs.readFileSync(
    path.resolve(process.cwd(), "migrations/0001_leads.sql"),
    "utf8",
  );
  sqlite.exec(migration001);

  if (includeCrmOverlay) {
    const migration002 = fs.readFileSync(
      path.resolve(process.cwd(), "migrations/0002_admissions_crm.sql"),
      "utf8",
    );
    sqlite.exec(migration002);
  }

  const wrapStatement = (query: string, boundValues: unknown[] = []): CrmD1Statement => ({
    bind(...values: unknown[]) {
      return wrapStatement(query, values);
    },
    async all<T = Record<string, unknown>>() {
      const stmt = sqlite.prepare(query);
      const results = stmt.all(...(boundValues as SQLInputValue[])) as T[];
      return { results };
    },
    async first<T = Record<string, unknown>>() {
      const stmt = sqlite.prepare(query);
      const row = stmt.get(...(boundValues as SQLInputValue[])) as T | undefined;
      return row ?? null;
    },
    async run() {
      const stmt = sqlite.prepare(query);
      return stmt.run(...(boundValues as SQLInputValue[]));
    },
  });

  return {
    prepare(query: string) {
      return wrapStatement(query);
    },
  };
}

async function seedSyntheticLeads(db: CrmD1Database) {
  // Exact INSERT shape from src/lib/lead-actions.ts (enrollment regression check)
  const insertSql = `INSERT INTO leads (
    id, created_at, full_name, email, phone, course_slug,
    learning_objective, preferred_format, message, source_context,
    page_url, referrer
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

  await db
    .prepare(insertSql)
    .bind(
      "lead-syn-001",
      "2026-11-20T10:00:00.000Z",
      "Aarav Mehta",
      "aarav.mehta@example.test",
      "+91 90000 11111",
      "ceh-v13-ai-ethical-hacking",
      "Career Transition",
      "Live Weekend Cohort",
      "Interested in upcoming December batch.",
      "Course modal",
      "https://cyberbodha.com/courses/ceh-v13-ai-ethical-hacking",
      "",
    )
    .run();

  await db
    .prepare(insertSql)
    .bind(
      "lead-syn-002",
      "2026-11-21T12:30:00.000Z",
      "Neha Kapoor",
      "neha.kapoor@example.test",
      "+91 90000 22222",
      "soc-analyst-professional",
      "Skill Upgrade",
      "Weekday Evening",
      "Need syllabus details.",
      "Contact page",
      "https://cyberbodha.com/contact",
      "",
    )
    .run();
}

const ADMIN_ACTOR: CrmSessionUser = {
  id: "admin-1",
  email: "admin@example.test",
  name: "Admissions Lead",
  role: "admissions_admin",
};

describe("CRM Database Compatibility & Operations", () => {
  it("reads existing leads safely in backward-compatible mode without CRM overlay tables", async () => {
    const db = createSyntheticSqliteDb(false);
    await seedSyntheticLeads(db);

    const list = await listCrmLeads(
      db,
      {
        search: "",
        stage: "all",
        priority: "all",
        assignedTo: "all",
        courseSlug: "all",
        limit: 25,
        offset: 0,
      },
      [{ id: "admin-1", name: "Admissions Lead", role: "admissions_admin" }],
    );

    expect(list.crmSchemaReady).toBe(false);
    expect(list.total).toBe(2);
    expect(list.leads[0]?.fullName).toBe("Neha Kapoor");
    expect(list.leads[1]?.fullName).toBe("Aarav Mehta");

    const detail = await getCrmLeadDetail(db, "lead-syn-001");
    expect(detail.crmSchemaReady).toBe(false);
    expect(detail.lead.email).toBe("aarav.mehta@example.test");
    expect(detail.followUps).toEqual([]);

    await expect(
      updateCrmLeadState(db, ADMIN_ACTOR, { leadId: "lead-syn-001", stage: "contacted" }),
    ).rejects.toMatchObject({ code: "crm_schema_required" });
  });

  it("supports search, filtering, assignment, follow-ups, and audit logging with overlay tables", async () => {
    const db = createSyntheticSqliteDb(true);
    await seedSyntheticLeads(db);

    // Update lead state (assignment, stage, priority)
    const updated = await updateCrmLeadState(db, ADMIN_ACTOR, {
      leadId: "lead-syn-001",
      stage: "qualified",
      priority: "high",
      assignedTo: "admin-1",
      nextFollowUpAt: "2026-11-28T11:00:00.000Z",
    });
    expect(updated.stage).toBe("qualified");
    expect(updated.priority).toBe("high");
    expect(updated.assignedTo).toBe("admin-1");

    // Add follow-up note
    const followUp = await addCrmFollowUp(db, ADMIN_ACTOR, {
      leadId: "lead-syn-001",
      channel: "phone",
      outcome: "Spoke with candidate; requested brochure",
      note: "Candidate has 2 years IT support experience and wants weekend CEH cohort.",
      nextStage: "follow_up",
      nextFollowUpAt: "2026-11-29T15:00:00.000Z",
    });
    expect(followUp.channel).toBe("phone");

    // Verify search & filtering
    const filtered = await listCrmLeads(
      db,
      {
        search: "Aarav",
        stage: "follow_up",
        priority: "high",
        assignedTo: "admin-1",
        courseSlug: "all",
        limit: 25,
        offset: 0,
      },
      [{ id: "admin-1", name: "Admissions Lead", role: "admissions_admin" }],
    );
    expect(filtered.crmSchemaReady).toBe(true);
    expect(filtered.total).toBe(1);
    expect(filtered.leads[0]?.id).toBe("lead-syn-001");
    expect(filtered.summary.total).toBe(2);
    expect(filtered.summary.followUpCount).toBe(1);
    expect(filtered.summary.unassignedCount).toBe(1);

    // Verify detail timeline
    const detail = await getCrmLeadDetail(db, "lead-syn-001");
    expect(detail.followUps).toHaveLength(1);
    expect(detail.followUps[0]?.note).toContain("weekend CEH cohort");

    // Verify audit logs recorded
    const audits = await listCrmAuditLogs(db, { limit: 20, offset: 0, targetId: "lead-syn-001" });
    expect(audits.crmSchemaReady).toBe(true);
    expect(audits.logs.length).toBeGreaterThanOrEqual(2);
    expect(audits.logs.some((l) => l.action === "crm.follow_up_added")).toBe(true);
    expect(audits.logs.some((l) => l.action === "crm.lead_updated")).toBe(true);
  });
});
