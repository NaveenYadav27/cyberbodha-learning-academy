import { useCallback, useEffect, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Filter,
  Lock,
  LogOut,
  Mail,
  MessageSquarePlus,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  addCrmFollowUpFn,
  getCrmLeadDetailFn,
  getCrmSessionFn,
  listCrmAuditLogsFn,
  listCrmLeadsFn,
  loginCrmFn,
  logoutCrmFn,
  updateCrmLeadFn,
} from "@/lib/crm/crm-actions";
import {
  CRM_PRIORITIES,
  CRM_STAGES,
  FOLLOW_UP_CHANNELS,
  type CrmAuditLogRecord,
  type CrmFollowUpRecord,
  type CrmLeadRecord,
  type CrmLeadSummary,
  type CrmPriority,
  type CrmRole,
  type CrmSessionUser,
  type CrmStage,
  type FollowUpChannel,
} from "@/lib/crm/crm-types";
import { PortalLayout } from "./PortalLayout";

const STAGE_LABELS: Record<CrmStage, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  follow_up: "Follow-Up",
  enrolled: "Enrolled",
  closed_lost: "Closed Lost",
};

const STAGE_BADGE_CLASSES: Record<CrmStage, string> = {
  new: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  contacted: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
  qualified: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  follow_up: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  enrolled: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  closed_lost: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
};

const PRIORITY_BADGE_CLASSES: Record<CrmPriority, string> = {
  low: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
  normal: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  high: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  urgent: "bg-rose-500/15 text-rose-400 border-rose-500/30",
};

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function AdmissionsCrmWorkspace() {
  const [sessionChecked, setSessionChecked] = useState(false);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [user, setUser] = useState<CrmSessionUser | null>(null);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginPending, setLoginPending] = useState(false);

  const [activeTab, setActiveTab] = useState<"leads" | "audit">("leads");

  const [leads, setLeads] = useState<CrmLeadRecord[]>([]);
  const [summary, setSummary] = useState<CrmLeadSummary>({
    total: 0,
    newCount: 0,
    followUpCount: 0,
    enrolledCount: 0,
    unassignedCount: 0,
  });
  const [counselors, setCounselors] = useState<Array<{ id: string; name: string; role: CrmRole }>>(
    [],
  );
  const [crmSchemaReady, setCrmSchemaReady] = useState(true);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadsError, setLeadsError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<"all" | CrmStage>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | CrmPriority>("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");

  const [selectedLead, setSelectedLead] = useState<CrmLeadRecord | null>(null);
  const [followUps, setFollowUps] = useState<CrmFollowUpRecord[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [mutationPending, setMutationPending] = useState(false);
  const [mutationMessage, setMutationMessage] = useState<string | null>(null);

  const [editStage, setEditStage] = useState<CrmStage>("new");
  const [editPriority, setEditPriority] = useState<CrmPriority>("normal");
  const [editAssignee, setEditAssignee] = useState<string>("unassigned");
  const [editNextFollowUp, setEditNextFollowUp] = useState<string>("");

  const [followUpChannel, setFollowUpChannel] = useState<FollowUpChannel>("phone");
  const [followUpOutcome, setFollowUpOutcome] = useState("");
  const [followUpNote, setFollowUpNote] = useState("");
  const [followUpNextDate, setFollowUpNextDate] = useState("");

  const [auditLogs, setAuditLogs] = useState<CrmAuditLogRecord[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const canMutate = user?.role === "admissions_admin" || user?.role === "admissions_counselor";
  const canAudit = user?.role === "admissions_admin" || user?.role === "admissions_auditor";

  const checkSession = useCallback(async () => {
    const res = await getCrmSessionFn();
    if (res.ok) {
      setUser(res.data.user);
      setAuthConfigured(res.data.authConfigured);
    }
    setSessionChecked(true);
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  const loadLeads = useCallback(async () => {
    if (!user) return;
    setLeadsLoading(true);
    setLeadsError(null);
    const res = await listCrmLeadsFn({
      data: {
        search: search.trim(),
        stage: stageFilter,
        priority: priorityFilter,
        assignedTo: assigneeFilter,
        courseSlug: "all",
        limit: 50,
        offset: 0,
      },
    });
    if (res.ok) {
      setLeads(res.data.leads);
      setSummary(res.data.summary);
      setCrmSchemaReady(res.data.crmSchemaReady);
      setCounselors(res.data.counselors);
    } else {
      setLeadsError(res.error.message);
      if (res.error.code === "unauthenticated") {
        setUser(null);
      }
    }
    setLeadsLoading(false);
  }, [user, search, stageFilter, priorityFilter, assigneeFilter]);

  const loadAuditLogs = useCallback(async () => {
    if (!user || !canAudit) return;
    setAuditLoading(true);
    const res = await listCrmAuditLogsFn({ data: { limit: 50, offset: 0 } });
    if (res.ok) {
      setAuditLogs(res.data.logs);
    }
    setAuditLoading(false);
  }, [user, canAudit]);

  useEffect(() => {
    if (user) {
      void loadLeads();
    }
  }, [user, loadLeads]);

  useEffect(() => {
    if (user && activeTab === "audit" && canAudit) {
      void loadAuditLogs();
    }
  }, [user, activeTab, canAudit, loadAuditLogs]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginPending(true);
    setLoginError(null);
    try {
      const res = await loginCrmFn({
        data: { email: loginEmail, password: loginPassword },
      });
      if (res.ok) {
        setUser(res.data.user);
        setLoginPassword("");
      } else {
        setLoginError(res.error.message);
      }
    } catch {
      setLoginError("Unable to sign in. Please check your credentials.");
    } finally {
      setLoginPending(false);
    }
  }

  async function handleLogout() {
    await logoutCrmFn();
    setUser(null);
    setLeads([]);
    setSelectedLead(null);
  }

  async function openLeadDetail(lead: CrmLeadRecord) {
    setSelectedLead(lead);
    setEditStage(lead.stage);
    setEditPriority(lead.priority);
    setEditAssignee(lead.assignedTo ?? "unassigned");
    setEditNextFollowUp(lead.nextFollowUpAt ? lead.nextFollowUpAt.slice(0, 16) : "");
    setMutationMessage(null);
    setDetailLoading(true);
    const res = await getCrmLeadDetailFn({ data: { leadId: lead.id } });
    if (res.ok) {
      setSelectedLead(res.data.lead);
      setFollowUps(res.data.followUps);
    }
    setDetailLoading(false);
  }

  async function handleSaveLeadChanges() {
    if (!selectedLead || !canMutate) return;
    setMutationPending(true);
    setMutationMessage(null);
    const res = await updateCrmLeadFn({
      data: {
        leadId: selectedLead.id,
        stage: editStage,
        priority: editPriority,
        assignedTo: editAssignee === "unassigned" ? null : editAssignee,
        nextFollowUpAt: editNextFollowUp ? new Date(editNextFollowUp).toISOString() : null,
      },
    });
    if (res.ok) {
      setSelectedLead(res.data.lead);
      setMutationMessage("Lead record updated and audited.");
      await loadLeads();
    } else {
      setMutationMessage(res.error.message);
    }
    setMutationPending(false);
  }

  async function handleAddFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedLead || !canMutate || !followUpNote.trim()) return;
    setMutationPending(true);
    setMutationMessage(null);
    const res = await addCrmFollowUpFn({
      data: {
        leadId: selectedLead.id,
        channel: followUpChannel,
        outcome: followUpOutcome.trim(),
        note: followUpNote.trim(),
        nextFollowUpAt: followUpNextDate ? new Date(followUpNextDate).toISOString() : undefined,
        nextStage: editStage,
      },
    });
    if (res.ok) {
      setFollowUps((prev) => [res.data.followUp, ...prev]);
      setFollowUpNote("");
      setFollowUpOutcome("");
      setFollowUpNextDate("");
      setMutationMessage("Follow-up logged and audited.");
      await loadLeads();
    } else {
      setMutationMessage(res.error.message);
    }
    setMutationPending(false);
  }

  return (
    <PortalLayout role="admin">
      <div className="dashboard-content space-y-6">
        <div className="dashboard-heading">
          <div className="min-w-0">
            <p className="dashboard-overline">
              Administration <span className="overline-separator">/</span> Admissions CRM
            </p>
            <h1 className="mt-2 text-[26px] font-semibold leading-tight sm:text-[32px]">
              Admissions &amp; Lead Operations
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Role-gated admissions pipeline backed by CyberBodha lead records with full audit
              logging.
            </p>
          </div>
          {user ? (
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline" className="gap-1.5 px-3 py-1 text-xs">
                <ShieldCheck size={14} className="text-emerald-400" />
                <span>{user.name}</span>
                <span className="text-muted-foreground">({user.role})</span>
              </Badge>
              <Button variant="outline" size="sm" onClick={handleLogout} className="gap-1.5">
                <LogOut size={14} />
                Sign out
              </Button>
            </div>
          ) : null}
        </div>

        {!sessionChecked ? (
          <div className="rounded-xl border border-border bg-card p-8 text-sm text-muted-foreground">
            Verifying admissions session...
          </div>
        ) : !user ? (
          <section className="mx-auto max-w-md rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center gap-2.5 text-foreground">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Lock size={18} />
              </span>
              <div>
                <h2 className="text-lg font-semibold">Admissions CRM Sign-In</h2>
                <p className="text-xs text-muted-foreground">
                  Authorized admissions personnel only
                </p>
              </div>
            </div>

            {!authConfigured ? (
              <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
                Server authentication secrets (`CRM_SESSION_SECRET`, `CRM_USERS_JSON`) are not
                configured in this environment. Access is fail-closed.
              </div>
            ) : null}

            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="crm-email">Work email</Label>
                <Input
                  id="crm-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admissions@cyberbodha.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="crm-password">Password</Label>
                <Input
                  id="crm-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your CRM password"
                />
              </div>
              {loginError ? (
                <p className="text-xs font-medium text-destructive" role="alert">
                  {loginError}
                </p>
              ) : null}
              <Button type="submit" className="w-full" disabled={loginPending}>
                {loginPending ? "Signing in..." : "Sign in to Admissions CRM"}
              </Button>
            </form>
          </section>
        ) : (
          <>
            {!crmSchemaReady ? (
              <div
                className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200"
                role="status"
              >
                <ShieldAlert size={16} className="mt-0.5 shrink-0 text-amber-400" />
                <div>
                  <p className="font-semibold">Backward-compatible read-only mode</p>
                  <p className="mt-1 text-amber-200/80">
                    The database currently contains only the core <code>leads</code> table. Existing
                    leads are displayed safely; apply{" "}
                    <code>migrations/0002_admissions_crm.sql</code> to an isolated/approved database
                    to enable stage updates, counselor assignments, and follow-up persistence.
                  </p>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button
                  variant={activeTab === "leads" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setActiveTab("leads")}
                  className="gap-1.5"
                >
                  <Users size={14} />
                  Leads Pipeline
                </Button>
                {canAudit ? (
                  <Button
                    variant={activeTab === "audit" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setActiveTab("audit")}
                    className="gap-1.5"
                  >
                    <ClipboardList size={14} />
                    Audit Log
                  </Button>
                ) : null}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => (activeTab === "leads" ? loadLeads() : loadAuditLogs())}
                className="gap-1.5"
              >
                <RefreshCw size={14} />
                Refresh
              </Button>
            </div>

            {activeTab === "leads" ? (
              <>
                <section className="stats-grid" aria-label="Admissions pipeline summary">
                  <article className="stat-panel">
                    <p className="text-xs font-medium text-muted-foreground">Total Enquiries</p>
                    <p className="mt-2 text-[25px] font-semibold">{summary.total}</p>
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      {summary.unassignedCount} unassigned
                    </p>
                  </article>
                  <article className="stat-panel">
                    <p className="text-xs font-medium text-muted-foreground">New Leads</p>
                    <p className="mt-2 text-[25px] font-semibold">{summary.newCount}</p>
                    <p className="mt-2 text-[11px] text-muted-foreground">Awaiting first touch</p>
                  </article>
                  <article className="stat-panel">
                    <p className="text-xs font-medium text-muted-foreground">In Follow-Up</p>
                    <p className="mt-2 text-[25px] font-semibold">{summary.followUpCount}</p>
                    <p className="mt-2 text-[11px] text-muted-foreground">Active counseling</p>
                  </article>
                  <article className="stat-panel">
                    <p className="text-xs font-medium text-muted-foreground">Enrolled</p>
                    <p className="mt-2 text-[25px] font-semibold">{summary.enrolledCount}</p>
                    <p className="mt-2 text-[11px] text-muted-foreground">Converted learners</p>
                  </article>
                </section>

                <section className="rounded-xl border border-border bg-card p-4">
                  <div className="grid gap-3 md:grid-cols-4">
                    <div className="relative md:col-span-2">
                      <Search
                        size={15}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      />
                      <Input
                        aria-label="Search leads"
                        placeholder="Search by name, email, phone, or course..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                    <Select
                      value={stageFilter}
                      onValueChange={(val) => setStageFilter(val as "all" | CrmStage)}
                    >
                      <SelectTrigger aria-label="Filter by stage">
                        <Filter size={14} className="mr-1.5 text-muted-foreground" />
                        <SelectValue placeholder="Stage" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All stages</SelectItem>
                        {CRM_STAGES.map((stage) => (
                          <SelectItem key={stage} value={stage}>
                            {STAGE_LABELS[stage]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={assigneeFilter} onValueChange={(val) => setAssigneeFilter(val)}>
                      <SelectTrigger aria-label="Filter by assignee">
                        <UserCheck size={14} className="mr-1.5 text-muted-foreground" />
                        <SelectValue placeholder="Assignee" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All assignees</SelectItem>
                        <SelectItem value="unassigned">Unassigned</SelectItem>
                        {counselors.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {leadsError ? (
                    <div className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                      {leadsError}
                    </div>
                  ) : null}

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-border text-xs text-muted-foreground">
                          <th className="pb-2.5 font-medium">Applicant</th>
                          <th className="pb-2.5 font-medium">Program / Course</th>
                          <th className="pb-2.5 font-medium">Stage</th>
                          <th className="pb-2.5 font-medium">Priority</th>
                          <th className="pb-2.5 font-medium">Assigned To</th>
                          <th className="pb-2.5 font-medium">Next Follow-Up</th>
                          <th className="pb-2.5 text-right font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {leadsLoading ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="py-8 text-center text-xs text-muted-foreground"
                            >
                              Loading admissions pipeline...
                            </td>
                          </tr>
                        ) : leads.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="py-8 text-center text-xs text-muted-foreground"
                            >
                              No leads match the current filters.
                            </td>
                          </tr>
                        ) : (
                          leads.map((lead) => {
                            const assigneeName =
                              counselors.find((c) => c.id === lead.assignedTo)?.name ??
                              lead.assignedTo ??
                              "Unassigned";
                            return (
                              <tr key={lead.id} className="hover:bg-muted/30">
                                <td className="py-3 pr-3">
                                  <p className="font-semibold text-foreground">{lead.fullName}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {lead.email} · {lead.phone}
                                  </p>
                                </td>
                                <td className="py-3 pr-3">
                                  <p className="font-medium text-foreground">{lead.courseSlug}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {lead.preferredFormat || lead.sourceContext}
                                  </p>
                                </td>
                                <td className="py-3 pr-3">
                                  <Badge
                                    variant="outline"
                                    className={STAGE_BADGE_CLASSES[lead.stage]}
                                  >
                                    {STAGE_LABELS[lead.stage]}
                                  </Badge>
                                </td>
                                <td className="py-3 pr-3">
                                  <Badge
                                    variant="outline"
                                    className={PRIORITY_BADGE_CLASSES[lead.priority]}
                                  >
                                    {lead.priority}
                                  </Badge>
                                </td>
                                <td className="py-3 pr-3 text-xs text-muted-foreground">
                                  {assigneeName}
                                </td>
                                <td className="py-3 pr-3 text-xs text-muted-foreground">
                                  {formatDateTime(lead.nextFollowUpAt)}
                                </td>
                                <td className="py-3 text-right">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => openLeadDetail(lead)}
                                  >
                                    Manage
                                  </Button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            ) : (
              <section className="rounded-xl border border-border bg-card p-4">
                <h2 className="text-base font-semibold">Admissions CRM Audit Log</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Immutable server-recorded trail of authentication, lead views, updates, and
                  follow-ups.
                </p>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="pb-2 font-medium">Timestamp</th>
                        <th className="pb-2 font-medium">Actor</th>
                        <th className="pb-2 font-medium">Role</th>
                        <th className="pb-2 font-medium">Action</th>
                        <th className="pb-2 font-medium">Target</th>
                        <th className="pb-2 font-medium">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {auditLoading ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-muted-foreground">
                            Loading audit logs...
                          </td>
                        </tr>
                      ) : auditLogs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-muted-foreground">
                            No audit entries recorded yet.
                          </td>
                        </tr>
                      ) : (
                        auditLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="py-2.5 pr-3 text-muted-foreground">
                              {formatDateTime(log.createdAt)}
                            </td>
                            <td className="py-2.5 pr-3 font-medium">{log.actorId}</td>
                            <td className="py-2.5 pr-3">{log.actorRole}</td>
                            <td className="py-2.5 pr-3 font-mono">{log.action}</td>
                            <td className="py-2.5 pr-3 font-mono">{log.targetId}</td>
                            <td className="py-2.5 font-mono text-muted-foreground">
                              {JSON.stringify(log.metadata)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </div>

      <Sheet open={Boolean(selectedLead)} onOpenChange={(open) => !open && setSelectedLead(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {selectedLead ? (
            <>
              <SheetHeader>
                <SheetTitle>{selectedLead.fullName}</SheetTitle>
                <SheetDescription>
                  Submitted {formatDateTime(selectedLead.createdAt)} · Course:{" "}
                  {selectedLead.courseSlug}
                </SheetDescription>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                <div className="rounded-lg border border-border bg-muted/20 p-4 text-xs space-y-2">
                  <div className="flex items-center gap-2">
                    <Mail size={14} className="text-muted-foreground" />
                    <span>{selectedLead.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone size={14} className="text-muted-foreground" />
                    <span>{selectedLead.phone}</span>
                  </div>
                  {selectedLead.learningObjective ? (
                    <p className="pt-1 text-muted-foreground">
                      <strong className="text-foreground">Objective:</strong>{" "}
                      {selectedLead.learningObjective}
                    </p>
                  ) : null}
                  {selectedLead.message ? (
                    <p className="text-muted-foreground">
                      <strong className="text-foreground">Message:</strong> {selectedLead.message}
                    </p>
                  ) : null}
                  <p className="text-muted-foreground">
                    <strong className="text-foreground">Source:</strong>{" "}
                    {selectedLead.sourceContext}
                  </p>
                </div>

                <div className="space-y-4 rounded-lg border border-border p-4">
                  <h3 className="text-sm font-semibold">Pipeline &amp; Assignment</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Stage</Label>
                      <Select
                        disabled={!canMutate || !crmSchemaReady}
                        value={editStage}
                        onValueChange={(v) => setEditStage(v as CrmStage)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CRM_STAGES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {STAGE_LABELS[s]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Priority</Label>
                      <Select
                        disabled={!canMutate || !crmSchemaReady}
                        value={editPriority}
                        onValueChange={(v) => setEditPriority(v as CrmPriority)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CRM_PRIORITIES.map((p) => (
                            <SelectItem key={p} value={p}>
                              {p}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Assigned Counselor</Label>
                      <Select
                        disabled={!canMutate || !crmSchemaReady}
                        value={editAssignee}
                        onValueChange={setEditAssignee}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unassigned">Unassigned</SelectItem>
                          {counselors.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="crm-next-followup">Next Follow-Up</Label>
                      <Input
                        id="crm-next-followup"
                        type="datetime-local"
                        disabled={!canMutate || !crmSchemaReady}
                        value={editNextFollowUp}
                        onChange={(e) => setEditNextFollowUp(e.target.value)}
                      />
                    </div>
                  </div>
                  {canMutate && crmSchemaReady ? (
                    <Button
                      size="sm"
                      onClick={handleSaveLeadChanges}
                      disabled={mutationPending}
                      className="gap-1.5"
                    >
                      <CheckCircle2 size={14} />
                      Save Lead State
                    </Button>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Read-only mode ({!crmSchemaReady ? "CRM tables pending" : "auditor role"}).
                    </p>
                  )}
                </div>

                {canMutate && crmSchemaReady ? (
                  <form
                    onSubmit={handleAddFollowUp}
                    className="space-y-3 rounded-lg border border-border p-4"
                  >
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                      <MessageSquarePlus size={15} />
                      Log Follow-Up Activity
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>Channel</Label>
                        <Select
                          value={followUpChannel}
                          onValueChange={(v) => setFollowUpChannel(v as FollowUpChannel)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {FOLLOW_UP_CHANNELS.map((ch) => (
                              <SelectItem key={ch} value={ch}>
                                {ch}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="crm-followup-outcome">Outcome</Label>
                        <Input
                          id="crm-followup-outcome"
                          placeholder="e.g. Interested in weekend cohort"
                          value={followUpOutcome}
                          onChange={(e) => setFollowUpOutcome(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="crm-followup-note">Notes</Label>
                      <Textarea
                        id="crm-followup-note"
                        required
                        rows={3}
                        placeholder="Summarize conversation, objections, and next steps..."
                        value={followUpNote}
                        onChange={(e) => setFollowUpNote(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="crm-followup-next">Schedule Next Follow-Up (optional)</Label>
                      <Input
                        id="crm-followup-next"
                        type="datetime-local"
                        value={followUpNextDate}
                        onChange={(e) => setFollowUpNextDate(e.target.value)}
                      />
                    </div>
                    <Button type="submit" size="sm" disabled={mutationPending}>
                      Log Follow-Up
                    </Button>
                  </form>
                ) : null}

                {mutationMessage ? (
                  <p className="text-xs font-medium text-emerald-400" role="status">
                    {mutationMessage}
                  </p>
                ) : null}

                <div className="space-y-3">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                    <CalendarClock size={15} />
                    Follow-Up Timeline
                  </h3>
                  {detailLoading ? (
                    <p className="text-xs text-muted-foreground">Loading timeline...</p>
                  ) : followUps.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No follow-up notes logged yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {followUps.map((f) => (
                        <div key={f.id} className="rounded-lg border border-border/70 p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-foreground">
                              {f.authorName} · {f.channel}
                            </span>
                            <span className="text-muted-foreground">
                              {formatDateTime(f.createdAt)}
                            </span>
                          </div>
                          {f.outcome ? (
                            <p className="mt-1 font-medium text-primary">{f.outcome}</p>
                          ) : null}
                          <p className="mt-1 text-muted-foreground">{f.note}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </PortalLayout>
  );
}
