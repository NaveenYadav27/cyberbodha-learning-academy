-- CyberBodha Admissions CRM — Additive, Backward-Compatible Overlay Schema
-- NEVER alters, truncates, drops, or renames the existing `leads` table.
-- Apply to isolated staging/dev D1 first:
--   wrangler d1 execute cyberbodha-leads-staging --remote --file=./migrations/0002_admissions_crm.sql
-- Production application requires explicit owner approval and backup verification.

CREATE TABLE IF NOT EXISTS crm_lead_state (
  lead_id TEXT PRIMARY KEY,
  stage TEXT NOT NULL DEFAULT 'new',
  priority TEXT NOT NULL DEFAULT 'normal',
  assigned_to TEXT DEFAULT NULL,
  next_follow_up_at TEXT DEFAULT NULL,
  tags_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_crm_lead_state_stage ON crm_lead_state (stage);
CREATE INDEX IF NOT EXISTS idx_crm_lead_state_assigned_to ON crm_lead_state (assigned_to);
CREATE INDEX IF NOT EXISTS idx_crm_lead_state_next_follow_up ON crm_lead_state (next_follow_up_at);

CREATE TABLE IF NOT EXISTS crm_follow_ups (
  id TEXT PRIMARY KEY,
  lead_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  channel TEXT NOT NULL,
  outcome TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL,
  next_follow_up_at TEXT DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_crm_follow_ups_lead_created ON crm_follow_ups (lead_id, created_at DESC);

CREATE TABLE IF NOT EXISTS crm_audit_logs (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_crm_audit_logs_created_at ON crm_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_crm_audit_logs_target_id ON crm_audit_logs (target_id);
CREATE INDEX IF NOT EXISTS idx_crm_audit_logs_actor_id ON crm_audit_logs (actor_id);
