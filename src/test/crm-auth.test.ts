import { describe, expect, it } from "vitest";
import {
  authenticateCrmCredentials,
  assertCrmAuthenticated,
  assertCrmRole,
  buildClearSessionCookie,
  buildSessionCookie,
  canMutateLeads,
  canViewAuditLogs,
  canViewLeads,
  createSessionToken,
  CrmAuthError,
  hashCrmPassword,
  parseCookieHeader,
  verifyCrmPassword,
  verifySessionToken,
} from "@/lib/crm/crm-auth.server";
import type { CrmSessionUser } from "@/lib/crm/crm-types";

const TEST_SECRET = "synthetic-test-session-secret-32-chars";

describe("CRM Authentication & RBAC", () => {
  it("hashes and verifies passwords with PBKDF2-SHA256", async () => {
    const hash = await hashCrmPassword("SyntheticPass!2026");
    expect(hash.startsWith("pbkdf2_sha256$")).toBe(true);
    expect(await verifyCrmPassword("SyntheticPass!2026", hash)).toBe(true);
    expect(await verifyCrmPassword("wrong-password", hash)).toBe(false);
    expect(await verifyCrmPassword("SyntheticPass!2026", "invalid-hash")).toBe(false);
  });

  it("creates, verifies, and rejects tampered or expired HMAC session tokens", async () => {
    const user: CrmSessionUser = {
      id: "usr-admin",
      email: "admin@example.test",
      name: "Admin User",
      role: "admissions_admin",
    };

    const nowMs = 1_700_000_000_000;
    const token = await createSessionToken(user, TEST_SECRET, 3600, nowMs);

    const verified = await verifySessionToken(token, TEST_SECRET, nowMs + 1000);
    expect(verified).toEqual(user);

    // Tampered signature
    const [payload, sig = ""] = token.split(".");
    const tampered = `${payload}.${sig.slice(0, -2)}xx`;
    expect(await verifySessionToken(tampered, TEST_SECRET, nowMs + 1000)).toBeNull();

    // Expired token
    expect(await verifySessionToken(token, TEST_SECRET, nowMs + 3600 * 1000 + 5000)).toBeNull();
  });

  it("fails closed when CRM auth secrets are not configured", async () => {
    await expect(
      authenticateCrmCredentials("admin@example.test", "secret", {}),
    ).rejects.toMatchObject({
      statusCode: 503,
      code: "auth_not_configured",
    });
  });

  it("authenticates valid synthetic user and rejects invalid credentials", async () => {
    const hash = await hashCrmPassword("CounselorPass!1");
    const usersJson = JSON.stringify([
      {
        id: "counselor-1",
        email: "counselor@example.test",
        name: "Priya Counselor",
        role: "admissions_counselor",
        passwordHash: hash,
      },
    ]);

    const okUser = await authenticateCrmCredentials("counselor@example.test", "CounselorPass!1", {
      CRM_SESSION_SECRET: TEST_SECRET,
      CRM_USERS_JSON: usersJson,
    });
    expect(okUser).toEqual({
      id: "counselor-1",
      email: "counselor@example.test",
      name: "Priya Counselor",
      role: "admissions_counselor",
    });

    const badUser = await authenticateCrmCredentials("counselor@example.test", "WrongPass", {
      CRM_SESSION_SECRET: TEST_SECRET,
      CRM_USERS_JSON: usersJson,
    });
    expect(badUser).toBeNull();
  });

  it("enforces server-side RBAC across admin, counselor, and auditor roles", () => {
    const admin: CrmSessionUser = {
      id: "a1",
      email: "a@example.test",
      name: "Admin",
      role: "admissions_admin",
    };
    const counselor: CrmSessionUser = {
      id: "c1",
      email: "c@example.test",
      name: "Counselor",
      role: "admissions_counselor",
    };
    const auditor: CrmSessionUser = {
      id: "u1",
      email: "u@example.test",
      name: "Auditor",
      role: "admissions_auditor",
    };

    expect(canViewLeads(admin.role)).toBe(true);
    expect(canViewLeads(counselor.role)).toBe(true);
    expect(canViewLeads(auditor.role)).toBe(true);

    expect(canMutateLeads(admin.role)).toBe(true);
    expect(canMutateLeads(counselor.role)).toBe(true);
    expect(canMutateLeads(auditor.role)).toBe(false);

    expect(canViewAuditLogs(admin.role)).toBe(true);
    expect(canViewAuditLogs(counselor.role)).toBe(false);
    expect(canViewAuditLogs(auditor.role)).toBe(true);

    expect(() => assertCrmAuthenticated(null)).toThrowError(CrmAuthError);
    expect(() => assertCrmRole(auditor, ["admissions_admin", "admissions_counselor"])).toThrowError(
      CrmAuthError,
    );
  });

  it("parses and builds secure HttpOnly session cookies", () => {
    const cookie = buildSessionCookie("tok.sig", true);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Secure");

    const cleared = buildClearSessionCookie(false);
    expect(cleared).toContain("Max-Age=0");

    const parsed = parseCookieHeader(
      "other=1; cb_crm_session=tok.sig; theme=dark",
      "cb_crm_session",
    );
    expect(parsed).toBe("tok.sig");
  });
});
