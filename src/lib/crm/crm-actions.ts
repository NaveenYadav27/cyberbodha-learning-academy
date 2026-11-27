import { createServerFn } from "@tanstack/react-start";
import {
  crmAddFollowUpSchema,
  crmAuditFilterSchema,
  crmLeadFilterSchema,
  crmLoginSchema,
  crmUpdateLeadSchema,
  type CrmAuditLogRecord,
  type CrmFollowUpRecord,
  type CrmLeadDetailResponse,
  type CrmLeadRecord,
  type CrmLeadsListResponse,
  type CrmSessionUser,
} from "./crm-types";
import type { CrmD1Database } from "./crm-db.server";

interface CrmWorkerBindings {
  DB?: CrmD1Database;
  CRM_SESSION_SECRET?: string;
  CRM_USERS_JSON?: string;
}

export type CrmActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code:
          | "unauthenticated"
          | "forbidden"
          | "auth_not_configured"
          | "invalid_credentials"
          | "db_not_configured"
          | "crm_schema_required"
          | "not_found"
          | "internal_error";
        message: string;
      };
    };

async function getCrmRuntimeContext(): Promise<{
  db?: CrmD1Database | undefined;
  sessionSecret?: string | undefined;
  usersJson?: string | undefined;
}> {
  let bindings: CrmWorkerBindings | undefined;
  try {
    const specifier = "cloudflare:workers";
    const mod = (await import(/* @vite-ignore */ specifier)) as { env?: CrmWorkerBindings };
    bindings = mod.env;
  } catch {
    bindings = undefined;
  }

  return {
    db: bindings?.DB,
    sessionSecret: bindings?.CRM_SESSION_SECRET ?? process.env["CRM_SESSION_SECRET"],
    usersJson: bindings?.CRM_USERS_JSON ?? process.env["CRM_USERS_JSON"],
  };
}

async function resolveAuthenticatedUser(): Promise<{
  user: CrmSessionUser | null;
  ctx: Awaited<ReturnType<typeof getCrmRuntimeContext>>;
}> {
  const [{ getRequestHeader }, { CRM_SESSION_COOKIE_NAME, parseCookieHeader, verifySessionToken }] =
    await Promise.all([import("@tanstack/react-start/server"), import("./crm-auth.server")]);

  const ctx = await getCrmRuntimeContext();
  if (!ctx.sessionSecret) {
    return { user: null, ctx };
  }

  const cookieHeader = getRequestHeader("cookie");
  const token = parseCookieHeader(cookieHeader, CRM_SESSION_COOKIE_NAME);
  if (!token) {
    return { user: null, ctx };
  }

  const user = await verifySessionToken(token, ctx.sessionSecret);
  return { user, ctx };
}

async function handleCrmError<T>(error: unknown): Promise<CrmActionResult<T>> {
  const [{ setResponseStatus }, { CrmAuthError }, { CrmDatabaseError }] = await Promise.all([
    import("@tanstack/react-start/server"),
    import("./crm-auth.server"),
    import("./crm-db.server"),
  ]);

  if (error instanceof CrmAuthError) {
    setResponseStatus(error.statusCode);
    return { ok: false, error: { code: error.code, message: error.message } };
  }

  if (error instanceof CrmDatabaseError) {
    const status = error.code === "not_found" ? 404 : 503;
    setResponseStatus(status);
    return { ok: false, error: { code: error.code, message: error.message } };
  }

  console.error("[cyberbodha-crm] Unexpected server error:", error);
  setResponseStatus(500);
  return {
    ok: false,
    error: {
      code: "internal_error",
      message: "An unexpected error occurred while processing the CRM request.",
    },
  };
}

export const getCrmSessionFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<CrmActionResult<{ user: CrmSessionUser | null; authConfigured: boolean }>> => {
    try {
      const { parseCrmUsersFromEnv } = await import("./crm-auth.server");
      const { user, ctx } = await resolveAuthenticatedUser();
      const users = parseCrmUsersFromEnv(ctx.usersJson);
      const authConfigured = Boolean(
        ctx.sessionSecret && ctx.sessionSecret.length >= 16 && users.length > 0,
      );
      return { ok: true, data: { user, authConfigured } };
    } catch (error) {
      return handleCrmError(error);
    }
  },
);

export const loginCrmFn = createServerFn({ method: "POST" })
  .validator((input: unknown) => crmLoginSchema.parse(input))
  .handler(async ({ data }): Promise<CrmActionResult<{ user: CrmSessionUser }>> => {
    try {
      const [
        { getRequestProtocol, setResponseHeader, setResponseStatus },
        { authenticateCrmCredentials, buildSessionCookie, createSessionToken },
        { writeCrmAuditLog },
      ] = await Promise.all([
        import("@tanstack/react-start/server"),
        import("./crm-auth.server"),
        import("./crm-db.server"),
      ]);

      const ctx = await getCrmRuntimeContext();
      const user = await authenticateCrmCredentials(data.email, data.password, {
        CRM_SESSION_SECRET: ctx.sessionSecret,
        CRM_USERS_JSON: ctx.usersJson,
      });

      if (!user) {
        if (ctx.db) {
          await writeCrmAuditLog(ctx.db, {
            actorId: data.email.trim().toLowerCase(),
            actorRole: "anonymous",
            action: "auth.login_failed",
            targetType: "session",
            targetId: "crm",
            metadata: { reason: "invalid_credentials" },
          });
        }
        setResponseStatus(401);
        return {
          ok: false,
          error: {
            code: "invalid_credentials",
            message: "Invalid email or password.",
          },
        };
      }

      const token = await createSessionToken(user, ctx.sessionSecret!);
      const isSecure = getRequestProtocol() === "https";
      setResponseHeader("Set-Cookie", buildSessionCookie(token, isSecure));

      if (ctx.db) {
        await writeCrmAuditLog(ctx.db, {
          actorId: user.id,
          actorRole: user.role,
          action: "auth.login_success",
          targetType: "session",
          targetId: user.id,
        });
      }

      return { ok: true, data: { user } };
    } catch (error) {
      return handleCrmError(error);
    }
  });

export const logoutCrmFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<CrmActionResult<{ loggedOut: true }>> => {
    try {
      const [
        { getRequestProtocol, setResponseHeader },
        { buildClearSessionCookie },
        { writeCrmAuditLog },
      ] = await Promise.all([
        import("@tanstack/react-start/server"),
        import("./crm-auth.server"),
        import("./crm-db.server"),
      ]);

      const { user, ctx } = await resolveAuthenticatedUser();
      const isSecure = getRequestProtocol() === "https";
      setResponseHeader("Set-Cookie", buildClearSessionCookie(isSecure));

      if (user && ctx.db) {
        await writeCrmAuditLog(ctx.db, {
          actorId: user.id,
          actorRole: user.role,
          action: "auth.logout",
          targetType: "session",
          targetId: user.id,
        });
      }

      return { ok: true, data: { loggedOut: true } };
    } catch (error) {
      return handleCrmError(error);
    }
  },
);

export const listCrmLeadsFn = createServerFn({ method: "POST" })
  .validator((input: unknown) => crmLeadFilterSchema.parse(input))
  .handler(async ({ data }): Promise<CrmActionResult<CrmLeadsListResponse>> => {
    try {
      const [
        { assertCrmRole, parseCrmUsersFromEnv },
        { CrmDatabaseError, listCrmLeads, writeCrmAuditLog },
      ] = await Promise.all([import("./crm-auth.server"), import("./crm-db.server")]);

      const { user, ctx } = await resolveAuthenticatedUser();
      const actor = assertCrmRole(user, [
        "admissions_admin",
        "admissions_counselor",
        "admissions_auditor",
      ]);

      if (!ctx.db) {
        throw new CrmDatabaseError(
          "db_not_configured",
          "D1 database binding (DB) is not configured in this environment.",
        );
      }

      const counselors = parseCrmUsersFromEnv(ctx.usersJson)
        .filter((u) => u.role === "admissions_admin" || u.role === "admissions_counselor")
        .map((u) => ({ id: u.id, name: u.name, role: u.role }));

      const result = await listCrmLeads(ctx.db, data, counselors);

      await writeCrmAuditLog(ctx.db, {
        actorId: actor.id,
        actorRole: actor.role,
        action: "crm.leads_viewed",
        targetType: "lead_list",
        targetId: "all",
        metadata: {
          stage: data.stage,
          priority: data.priority,
          hasSearch: Boolean(data.search),
          returnedCount: result.leads.length,
        },
      });

      return { ok: true, data: result };
    } catch (error) {
      return handleCrmError(error);
    }
  });

export const getCrmLeadDetailFn = createServerFn({ method: "POST" })
  .validator((input: { leadId: string }) => input)
  .handler(async ({ data }): Promise<CrmActionResult<CrmLeadDetailResponse>> => {
    try {
      const [{ assertCrmRole }, { CrmDatabaseError, getCrmLeadDetail }] = await Promise.all([
        import("./crm-auth.server"),
        import("./crm-db.server"),
      ]);

      const { user, ctx } = await resolveAuthenticatedUser();
      assertCrmRole(user, ["admissions_admin", "admissions_counselor", "admissions_auditor"]);

      if (!ctx.db) {
        throw new CrmDatabaseError(
          "db_not_configured",
          "D1 database binding (DB) is not configured in this environment.",
        );
      }

      const detail = await getCrmLeadDetail(ctx.db, data.leadId);
      return { ok: true, data: detail };
    } catch (error) {
      return handleCrmError(error);
    }
  });

export const updateCrmLeadFn = createServerFn({ method: "POST" })
  .validator((input: unknown) => crmUpdateLeadSchema.parse(input))
  .handler(async ({ data }): Promise<CrmActionResult<{ lead: CrmLeadRecord }>> => {
    try {
      const [{ assertCrmRole }, { CrmDatabaseError, updateCrmLeadState }] = await Promise.all([
        import("./crm-auth.server"),
        import("./crm-db.server"),
      ]);

      const { user, ctx } = await resolveAuthenticatedUser();
      const actor = assertCrmRole(user, ["admissions_admin", "admissions_counselor"]);

      if (!ctx.db) {
        throw new CrmDatabaseError(
          "db_not_configured",
          "D1 database binding (DB) is not configured in this environment.",
        );
      }

      const lead = await updateCrmLeadState(ctx.db, actor, data);
      return { ok: true, data: { lead } };
    } catch (error) {
      return handleCrmError(error);
    }
  });

export const addCrmFollowUpFn = createServerFn({ method: "POST" })
  .validator((input: unknown) => crmAddFollowUpSchema.parse(input))
  .handler(async ({ data }): Promise<CrmActionResult<{ followUp: CrmFollowUpRecord }>> => {
    try {
      const [{ assertCrmRole }, { CrmDatabaseError, addCrmFollowUp }] = await Promise.all([
        import("./crm-auth.server"),
        import("./crm-db.server"),
      ]);

      const { user, ctx } = await resolveAuthenticatedUser();
      const actor = assertCrmRole(user, ["admissions_admin", "admissions_counselor"]);

      if (!ctx.db) {
        throw new CrmDatabaseError(
          "db_not_configured",
          "D1 database binding (DB) is not configured in this environment.",
        );
      }

      const followUp = await addCrmFollowUp(ctx.db, actor, data);
      return { ok: true, data: { followUp } };
    } catch (error) {
      return handleCrmError(error);
    }
  });

export const listCrmAuditLogsFn = createServerFn({ method: "POST" })
  .validator((input: unknown) => crmAuditFilterSchema.parse(input))
  .handler(
    async ({
      data,
    }): Promise<CrmActionResult<{ logs: CrmAuditLogRecord[]; crmSchemaReady: boolean }>> => {
      try {
        const [{ assertCrmRole }, { CrmDatabaseError, listCrmAuditLogs }] = await Promise.all([
          import("./crm-auth.server"),
          import("./crm-db.server"),
        ]);

        const { user, ctx } = await resolveAuthenticatedUser();
        assertCrmRole(user, ["admissions_admin", "admissions_auditor"]);

        if (!ctx.db) {
          throw new CrmDatabaseError(
            "db_not_configured",
            "D1 database binding (DB) is not configured in this environment.",
          );
        }

        const result = await listCrmAuditLogs(ctx.db, data);
        return { ok: true, data: result };
      } catch (error) {
        return handleCrmError(error);
      }
    },
  );
