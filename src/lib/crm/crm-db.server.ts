import {
  CRM_PRIORITIES,
  CRM_STAGES,
  type CrmAddFollowUpInput,
  type CrmAuditLogRecord,
  type CrmFollowUpRecord,
  type CrmLeadDetailResponse,
  type CrmLeadFilterInput,
  type CrmLeadRecord,
  type CrmLeadsListResponse,
  type CrmLeadSummary,
  type CrmPriority,
  type CrmRole,
  type CrmSessionUser,
  type CrmStage,
  type CrmUpdateLeadInput,
  type FollowUpChannel,
} from "./crm-types";

export interface CrmD1Statement {
  bind(...values: unknown[]): CrmD1Statement;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
}

export interface CrmD1Database {
  prepare(query: string): CrmD1Statement;
}

interface RawJoinedLeadRow {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  phone: string;
  course_slug: string;
  learning_objective: string | null;
  preferred_format: string | null;
  message: string | null;
  source_context: string | null;
  page_url: string | null;
  referrer: string | null;
  status: string;
  crm_stage?: string | null;
  crm_priority?: string | null;
  crm_assigned_to?: string | null;
  crm_next_follow_up_at?: string | null;
  crm_tags_json?: string | null;
  crm_updated_at?: string | null;
  crm_updated_by?: string | null;
}

interface RawFollowUpRow {
  id: string;
  lead_id: string;
  created_at: string;
  author_id: string;
  author_name: string;
  channel: string;
  outcome: string;
  note: string;
  next_follow_up_at: string | null;
}

interface RawAuditRow {
  id: string;
  created_at: string;
  actor_id: string;
  actor_role: string;
  action: string;
  target_type: string;
  target_id: string;
  metadata_json: string;
}

export class CrmDatabaseError extends Error {
  readonly code: "db_not_configured" | "crm_schema_required" | "not_found";

  constructor(code: "db_not_configured" | "crm_schema_required" | "not_found", message: string) {
    super(message);
    this.name = "CrmDatabaseError";
    this.code = code;
  }
}

function isMissingCrmTableError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    msg.includes("no such table") &&
    (msg.includes("crm_lead_state") ||
      msg.includes("crm_follow_ups") ||
      msg.includes("crm_audit_logs"))
  );
}

function normalizeStage(value: string | null | undefined, legacyStatus: string): CrmStage {
  if (value && CRM_STAGES.includes(value as CrmStage)) {
    return value as CrmStage;
  }
  if (CRM_STAGES.includes(legacyStatus as CrmStage)) {
    return legacyStatus as CrmStage;
  }
  return "new";
}

function normalizePriority(value: string | null | undefined): CrmPriority {
  if (value && CRM_PRIORITIES.includes(value as CrmPriority)) {
    return value as CrmPriority;
  }
  return "normal";
}

function parseTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function mapLeadRow(row: RawJoinedLeadRow): CrmLeadRecord {
  return {
    id: row.id,
    createdAt: row.created_at,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    courseSlug: row.course_slug,
    learningObjective: row.learning_objective ?? "",
    preferredFormat: row.preferred_format ?? "",
    message: row.message ?? "",
    sourceContext: row.source_context ?? "website",
    pageUrl: row.page_url ?? "",
    referrer: row.referrer ?? "",
    legacyStatus: row.status,
    stage: normalizeStage(row.crm_stage, row.status),
    priority: normalizePriority(row.crm_priority),
    assignedTo: row.crm_assigned_to ?? null,
    nextFollowUpAt: row.crm_next_follow_up_at ?? null,
    tags: parseTags(row.crm_tags_json),
    updatedAt: row.crm_updated_at ?? null,
    updatedBy: row.crm_updated_by ?? null,
  };
}

function escapeLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function buildLeadWhereClause(
  filter: CrmLeadFilterInput,
  crmSchemaReady: boolean,
): { whereSql: string; params: unknown[] } {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filter.search) {
    const pattern = `%${escapeLikePattern(filter.search)}%`;
    clauses.push(
      "(l.full_name LIKE ? ESCAPE '\\' OR l.email LIKE ? ESCAPE '\\' OR l.phone LIKE ? ESCAPE '\\' OR l.course_slug LIKE ? ESCAPE '\\')",
    );
    params.push(pattern, pattern, pattern, pattern);
  }

  if (filter.courseSlug && filter.courseSlug !== "all") {
    clauses.push("l.course_slug = ?");
    params.push(filter.courseSlug);
  }

  if (crmSchemaReady) {
    if (filter.stage && filter.stage !== "all") {
      clauses.push("COALESCE(s.stage, l.status, 'new') = ?");
      params.push(filter.stage);
    }
    if (filter.priority && filter.priority !== "all") {
      clauses.push("COALESCE(s.priority, 'normal') = ?");
      params.push(filter.priority);
    }
    if (filter.assignedTo && filter.assignedTo !== "all") {
      if (filter.assignedTo === "unassigned") {
        clauses.push("(s.assigned_to IS NULL OR s.assigned_to = '')");
      } else {
        clauses.push("s.assigned_to = ?");
        params.push(filter.assignedTo);
      }
    }
  } else if (filter.stage && filter.stage !== "all") {
    clauses.push("COALESCE(l.status, 'new') = ?");
    params.push(filter.stage);
  }

  return {
    whereSql: clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "",
    params,
  };
}

export async function listCrmLeads(
  db: CrmD1Database,
  filter: CrmLeadFilterInput,
  counselors: Array<{ id: string; name: string; role: CrmRole }>,
): Promise<CrmLeadsListResponse> {
  try {
    const { whereSql, params } = buildLeadWhereClause(filter, true);

    const rowsRes = await db
      .prepare(
        `SELECT
          l.id, l.created_at, l.full_name, l.email, l.phone, l.course_slug,
          l.learning_objective, l.preferred_format, l.message, l.source_context,
          l.page_url, l.referrer, l.status,
          s.stage AS crm_stage,
          s.priority AS crm_priority,
          s.assigned_to AS crm_assigned_to,
          s.next_follow_up_at AS crm_next_follow_up_at,
          s.tags_json AS crm_tags_json,
          s.updated_at AS crm_updated_at,
          s.updated_by AS crm_updated_by
        FROM leads l
        LEFT JOIN crm_lead_state s ON s.lead_id = l.id
        ${whereSql}
        ORDER BY l.created_at DESC
        LIMIT ? OFFSET ?`,
      )
      .bind(...params, filter.limit, filter.offset)
      .all<RawJoinedLeadRow>();

    const countRow = await db
      .prepare(
        `SELECT COUNT(*) AS total
        FROM leads l
        LEFT JOIN crm_lead_state s ON s.lead_id = l.id
        ${whereSql}`,
      )
      .bind(...params)
      .first<{ total: number }>();

    const summaryRow = await db
      .prepare(
        `SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN COALESCE(s.stage, l.status, 'new') = 'new' THEN 1 ELSE 0 END) AS new_count,
          SUM(CASE WHEN COALESCE(s.stage, l.status, 'new') = 'follow_up' THEN 1 ELSE 0 END) AS follow_up_count,
          SUM(CASE WHEN COALESCE(s.stage, l.status, 'new') = 'enrolled' THEN 1 ELSE 0 END) AS enrolled_count,
          SUM(CASE WHEN s.assigned_to IS NULL OR s.assigned_to = '' THEN 1 ELSE 0 END) AS unassigned_count
        FROM leads l
        LEFT JOIN crm_lead_state s ON s.lead_id = l.id`,
      )
      .first<{
        total: number;
        new_count: number | null;
        follow_up_count: number | null;
        enrolled_count: number | null;
        unassigned_count: number | null;
      }>();

    const summary: CrmLeadSummary = {
      total: Number(summaryRow?.total ?? 0),
      newCount: Number(summaryRow?.new_count ?? 0),
      followUpCount: Number(summaryRow?.follow_up_count ?? 0),
      enrolledCount: Number(summaryRow?.enrolled_count ?? 0),
      unassignedCount: Number(summaryRow?.unassigned_count ?? 0),
    };

    return {
      leads: (rowsRes.results ?? []).map(mapLeadRow),
      total: Number(countRow?.total ?? 0),
      summary,
      crmSchemaReady: true,
      counselors,
    };
  } catch (error) {
    if (!isMissingCrmTableError(error)) {
      throw error;
    }

    // Backward-compatible fallback: `leads`-only database without CRM overlay tables yet.
    const { whereSql, params } = buildLeadWhereClause(filter, false);
    const rowsRes = await db
      .prepare(
        `SELECT
          l.id, l.created_at, l.full_name, l.email, l.phone, l.course_slug,
          l.learning_objective, l.preferred_format, l.message, l.source_context,
          l.page_url, l.referrer, l.status
        FROM leads l
        ${whereSql}
        ORDER BY l.created_at DESC
        LIMIT ? OFFSET ?`,
      )
      .bind(...params, filter.limit, filter.offset)
      .all<RawJoinedLeadRow>();

    const countRow = await db
      .prepare(`SELECT COUNT(*) AS total FROM leads l ${whereSql}`)
      .bind(...params)
      .first<{ total: number }>();

    const summaryRow = await db
      .prepare(
        `SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN COALESCE(status, 'new') = 'new' THEN 1 ELSE 0 END) AS new_count,
          SUM(CASE WHEN COALESCE(status, 'new') = 'follow_up' THEN 1 ELSE 0 END) AS follow_up_count,
          SUM(CASE WHEN COALESCE(status, 'new') = 'enrolled' THEN 1 ELSE 0 END) AS enrolled_count
        FROM leads`,
      )
      .first<{
        total: number;
        new_count: number | null;
        follow_up_count: number | null;
        enrolled_count: number | null;
      }>();

    const totalAll = Number(summaryRow?.total ?? 0);

    return {
      leads: (rowsRes.results ?? []).map(mapLeadRow),
      total: Number(countRow?.total ?? 0),
      summary: {
        total: totalAll,
        newCount: Number(summaryRow?.new_count ?? 0),
        followUpCount: Number(summaryRow?.follow_up_count ?? 0),
        enrolledCount: Number(summaryRow?.enrolled_count ?? 0),
        unassignedCount: totalAll,
      },
      crmSchemaReady: false,
      counselors,
    };
  }
}

export async function getCrmLeadDetail(
  db: CrmD1Database,
  leadId: string,
): Promise<CrmLeadDetailResponse> {
  try {
    const row = await db
      .prepare(
        `SELECT
          l.id, l.created_at, l.full_name, l.email, l.phone, l.course_slug,
          l.learning_objective, l.preferred_format, l.message, l.source_context,
          l.page_url, l.referrer, l.status,
          s.stage AS crm_stage,
          s.priority AS crm_priority,
          s.assigned_to AS crm_assigned_to,
          s.next_follow_up_at AS crm_next_follow_up_at,
          s.tags_json AS crm_tags_json,
          s.updated_at AS crm_updated_at,
          s.updated_by AS crm_updated_by
        FROM leads l
        LEFT JOIN crm_lead_state s ON s.lead_id = l.id
        WHERE l.id = ?
        LIMIT 1`,
      )
      .bind(leadId)
      .first<RawJoinedLeadRow>();

    if (!row) {
      throw new CrmDatabaseError("not_found", "Lead record not found.");
    }

    const followUpsRes = await db
      .prepare(
        `SELECT id, lead_id, created_at, author_id, author_name, channel, outcome, note, next_follow_up_at
        FROM crm_follow_ups
        WHERE lead_id = ?
        ORDER BY created_at DESC
        LIMIT 100`,
      )
      .bind(leadId)
      .all<RawFollowUpRow>();

    const followUps: CrmFollowUpRecord[] = (followUpsRes.results ?? []).map((f) => ({
      id: f.id,
      leadId: f.lead_id,
      createdAt: f.created_at,
      authorId: f.author_id,
      authorName: f.author_name,
      channel: f.channel as FollowUpChannel,
      outcome: f.outcome,
      note: f.note,
      nextFollowUpAt: f.next_follow_up_at,
    }));

    return {
      lead: mapLeadRow(row),
      followUps,
      crmSchemaReady: true,
    };
  } catch (error) {
    if (!isMissingCrmTableError(error)) {
      throw error;
    }

    const row = await db
      .prepare(
        `SELECT
          id, created_at, full_name, email, phone, course_slug,
          learning_objective, preferred_format, message, source_context,
          page_url, referrer, status
        FROM leads
        WHERE id = ?
        LIMIT 1`,
      )
      .bind(leadId)
      .first<RawJoinedLeadRow>();

    if (!row) {
      throw new CrmDatabaseError("not_found", "Lead record not found.");
    }

    return {
      lead: mapLeadRow(row),
      followUps: [],
      crmSchemaReady: false,
    };
  }
}

export async function writeCrmAuditLog(
  db: CrmD1Database,
  entry: {
    actorId: string;
    actorRole: string;
    action: string;
    targetType: string;
    targetId: string;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const metadataJson = JSON.stringify(entry.metadata ?? {});

  console.info(
    JSON.stringify({
      event: "crm_audit",
      id,
      createdAt,
      actorId: entry.actorId,
      actorRole: entry.actorRole,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
    }),
  );

  try {
    await db
      .prepare(
        `INSERT INTO crm_audit_logs (
          id, created_at, actor_id, actor_role, action, target_type, target_id, metadata_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        createdAt,
        entry.actorId,
        entry.actorRole,
        entry.action,
        entry.targetType,
        entry.targetId,
        metadataJson,
      )
      .run();
  } catch (error) {
    if (!isMissingCrmTableError(error)) {
      console.error("[cyberbodha-crm] Failed to persist audit log:", error);
    }
  }
}

export async function updateCrmLeadState(
  db: CrmD1Database,
  actor: CrmSessionUser,
  input: CrmUpdateLeadInput,
): Promise<CrmLeadRecord> {
  const existingLead = await db
    .prepare("SELECT id, status FROM leads WHERE id = ? LIMIT 1")
    .bind(input.leadId)
    .first<{ id: string; status: string }>();

  if (!existingLead) {
    throw new CrmDatabaseError("not_found", "Lead record not found.");
  }

  let currentState: {
    stage: string;
    priority: string;
    assigned_to: string | null;
    next_follow_up_at: string | null;
    tags_json: string;
  } | null = null;

  try {
    currentState = await db
      .prepare(
        "SELECT stage, priority, assigned_to, next_follow_up_at, tags_json FROM crm_lead_state WHERE lead_id = ? LIMIT 1",
      )
      .bind(input.leadId)
      .first();
  } catch (error) {
    if (isMissingCrmTableError(error)) {
      throw new CrmDatabaseError(
        "crm_schema_required",
        "CRM overlay tables are not initialized in this database yet.",
      );
    }
    throw error;
  }

  const nextStage = input.stage ?? normalizeStage(currentState?.stage, existingLead.status);
  const nextPriority = input.priority ?? normalizePriority(currentState?.priority);
  const nextAssignedTo =
    input.assignedTo !== undefined ? input.assignedTo : (currentState?.assigned_to ?? null);
  const nextFollowUpAt =
    input.nextFollowUpAt !== undefined
      ? input.nextFollowUpAt
      : (currentState?.next_follow_up_at ?? null);
  const nextTagsJson =
    input.tags !== undefined ? JSON.stringify(input.tags) : (currentState?.tags_json ?? "[]");
  const nowIso = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO crm_lead_state (
        lead_id, stage, priority, assigned_to, next_follow_up_at, tags_json, updated_at, updated_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(lead_id) DO UPDATE SET
        stage = excluded.stage,
        priority = excluded.priority,
        assigned_to = excluded.assigned_to,
        next_follow_up_at = excluded.next_follow_up_at,
        tags_json = excluded.tags_json,
        updated_at = excluded.updated_at,
        updated_by = excluded.updated_by`,
    )
    .bind(
      input.leadId,
      nextStage,
      nextPriority,
      nextAssignedTo,
      nextFollowUpAt,
      nextTagsJson,
      nowIso,
      actor.id,
    )
    .run();

  await writeCrmAuditLog(db, {
    actorId: actor.id,
    actorRole: actor.role,
    action: "crm.lead_updated",
    targetType: "lead",
    targetId: input.leadId,
    metadata: {
      stage: nextStage,
      priority: nextPriority,
      assignedTo: nextAssignedTo,
      nextFollowUpAt,
    },
  });

  const detail = await getCrmLeadDetail(db, input.leadId);
  return detail.lead;
}

export async function addCrmFollowUp(
  db: CrmD1Database,
  actor: CrmSessionUser,
  input: CrmAddFollowUpInput,
): Promise<CrmFollowUpRecord> {
  const existingLead = await db
    .prepare("SELECT id, status FROM leads WHERE id = ? LIMIT 1")
    .bind(input.leadId)
    .first<{ id: string; status: string }>();

  if (!existingLead) {
    throw new CrmDatabaseError("not_found", "Lead record not found.");
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  try {
    await db
      .prepare(
        `INSERT INTO crm_follow_ups (
          id, lead_id, created_at, author_id, author_name, channel, outcome, note, next_follow_up_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        input.leadId,
        createdAt,
        actor.id,
        actor.name,
        input.channel,
        input.outcome,
        input.note,
        input.nextFollowUpAt ?? null,
      )
      .run();
  } catch (error) {
    if (isMissingCrmTableError(error)) {
      throw new CrmDatabaseError(
        "crm_schema_required",
        "CRM overlay tables are not initialized in this database yet.",
      );
    }
    throw error;
  }

  if (input.nextFollowUpAt !== undefined || input.nextStage !== undefined) {
    await updateCrmLeadState(db, actor, {
      leadId: input.leadId,
      stage: input.nextStage,
      nextFollowUpAt: input.nextFollowUpAt,
    });
  }

  await writeCrmAuditLog(db, {
    actorId: actor.id,
    actorRole: actor.role,
    action: "crm.follow_up_added",
    targetType: "lead",
    targetId: input.leadId,
    metadata: {
      followUpId: id,
      channel: input.channel,
      outcome: input.outcome,
      nextStage: input.nextStage ?? null,
    },
  });

  return {
    id,
    leadId: input.leadId,
    createdAt,
    authorId: actor.id,
    authorName: actor.name,
    channel: input.channel,
    outcome: input.outcome,
    note: input.note,
    nextFollowUpAt: input.nextFollowUpAt ?? null,
  };
}

export async function listCrmAuditLogs(
  db: CrmD1Database,
  options: { limit: number; offset: number; targetId?: string | undefined },
): Promise<{ logs: CrmAuditLogRecord[]; crmSchemaReady: boolean }> {
  try {
    const whereClause = options.targetId ? "WHERE target_id = ?" : "";
    const params = options.targetId
      ? [options.targetId, options.limit, options.offset]
      : [options.limit, options.offset];

    const res = await db
      .prepare(
        `SELECT id, created_at, actor_id, actor_role, action, target_type, target_id, metadata_json
        FROM crm_audit_logs
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?`,
      )
      .bind(...params)
      .all<RawAuditRow>();

    const logs: CrmAuditLogRecord[] = (res.results ?? []).map((row) => {
      let metadata: Record<string, string | number | boolean | null> = {};
      try {
        metadata = JSON.parse(row.metadata_json) as Record<
          string,
          string | number | boolean | null
        >;
      } catch {
        metadata = {};
      }
      return {
        id: row.id,
        createdAt: row.created_at,
        actorId: row.actor_id,
        actorRole: row.actor_role,
        action: row.action,
        targetType: row.target_type,
        targetId: row.target_id,
        metadata,
      };
    });

    return { logs, crmSchemaReady: true };
  } catch (error) {
    if (isMissingCrmTableError(error)) {
      return { logs: [], crmSchemaReady: false };
    }
    throw error;
  }
}
