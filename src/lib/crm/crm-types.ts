import { z } from "zod";

export const CRM_ROLES = [
  "admissions_admin",
  "admissions_counselor",
  "admissions_auditor",
] as const;

export type CrmRole = (typeof CRM_ROLES)[number];

export const CRM_STAGES = [
  "new",
  "contacted",
  "qualified",
  "follow_up",
  "enrolled",
  "closed_lost",
] as const;

export type CrmStage = (typeof CRM_STAGES)[number];

export const CRM_PRIORITIES = ["low", "normal", "high", "urgent"] as const;

export type CrmPriority = (typeof CRM_PRIORITIES)[number];

export const FOLLOW_UP_CHANNELS = ["phone", "whatsapp", "email", "meeting", "note"] as const;

export type FollowUpChannel = (typeof FOLLOW_UP_CHANNELS)[number];

export interface CrmSessionUser {
  id: string;
  email: string;
  name: string;
  role: CrmRole;
}

export interface CrmLeadRecord {
  id: string;
  createdAt: string;
  fullName: string;
  email: string;
  phone: string;
  courseSlug: string;
  learningObjective: string;
  preferredFormat: string;
  message: string;
  sourceContext: string;
  pageUrl: string;
  referrer: string;
  legacyStatus: string;
  stage: CrmStage;
  priority: CrmPriority;
  assignedTo: string | null;
  nextFollowUpAt: string | null;
  tags: string[];
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface CrmFollowUpRecord {
  id: string;
  leadId: string;
  createdAt: string;
  authorId: string;
  authorName: string;
  channel: FollowUpChannel;
  outcome: string;
  note: string;
  nextFollowUpAt: string | null;
}

export interface CrmAuditLogRecord {
  id: string;
  createdAt: string;
  actorId: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, string | number | boolean | null>;
}

export interface CrmLeadSummary {
  total: number;
  newCount: number;
  followUpCount: number;
  enrolledCount: number;
  unassignedCount: number;
}

export interface CrmLeadsListResponse {
  leads: CrmLeadRecord[];
  total: number;
  summary: CrmLeadSummary;
  crmSchemaReady: boolean;
  counselors: Array<{ id: string; name: string; role: CrmRole }>;
}

export interface CrmLeadDetailResponse {
  lead: CrmLeadRecord;
  followUps: CrmFollowUpRecord[];
  crmSchemaReady: boolean;
}

export const crmLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(200),
  password: z.string().min(1, "Password is required").max(256),
});

export const crmLeadFilterSchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  stage: z
    .enum(["all", ...CRM_STAGES])
    .optional()
    .default("all"),
  priority: z
    .enum(["all", ...CRM_PRIORITIES])
    .optional()
    .default("all"),
  assignedTo: z.string().trim().max(120).optional().default("all"),
  courseSlug: z.string().trim().max(120).optional().default("all"),
  limit: z.number().int().min(1).max(100).optional().default(25),
  offset: z.number().int().min(0).max(10000).optional().default(0),
});

export type CrmLeadFilterInput = z.infer<typeof crmLeadFilterSchema>;

export const crmUpdateLeadSchema = z.object({
  leadId: z.string().trim().min(1).max(120),
  stage: z.enum(CRM_STAGES).optional(),
  priority: z.enum(CRM_PRIORITIES).optional(),
  assignedTo: z.string().trim().max(120).nullable().optional(),
  nextFollowUpAt: z.string().trim().max(64).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
});

export type CrmUpdateLeadInput = z.infer<typeof crmUpdateLeadSchema>;

export const crmAddFollowUpSchema = z.object({
  leadId: z.string().trim().min(1).max(120),
  channel: z.enum(FOLLOW_UP_CHANNELS),
  outcome: z.string().trim().max(120).default(""),
  note: z.string().trim().min(2, "Follow-up note is required").max(2000),
  nextFollowUpAt: z.string().trim().max(64).nullable().optional(),
  nextStage: z.enum(CRM_STAGES).optional(),
});

export type CrmAddFollowUpInput = z.infer<typeof crmAddFollowUpSchema>;

export const crmAuditFilterSchema = z.object({
  limit: z.number().int().min(1).max(100).optional().default(50),
  offset: z.number().int().min(0).max(10000).optional().default(0),
  targetId: z.string().trim().max(120).optional(),
});
