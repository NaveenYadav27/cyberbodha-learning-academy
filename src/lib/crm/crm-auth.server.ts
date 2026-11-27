import { CRM_ROLES, type CrmRole, type CrmSessionUser } from "./crm-types";

export const CRM_SESSION_COOKIE_NAME = "cb_crm_session";
export const CRM_SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

const PBKDF2_ITERATIONS = 100_000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface CrmConfiguredUser {
  id: string;
  email: string;
  name: string;
  role: CrmRole;
  passwordHash: string;
}

export interface CrmAuthEnv {
  CRM_SESSION_SECRET?: string | undefined;
  CRM_USERS_JSON?: string | undefined;
}

export class CrmAuthError extends Error {
  readonly statusCode: 401 | 403 | 503;
  readonly code: "unauthenticated" | "forbidden" | "auth_not_configured";

  constructor(
    statusCode: 401 | 403 | 503,
    code: "unauthenticated" | "forbidden" | "auth_not_configured",
    message: string,
  ) {
    super(message);
    this.name = "CrmAuthError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array {
  const padded =
    input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

export async function hashCrmPassword(password: string, saltHex?: string): Promise<string> {
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  if (!salt || salt.length < 8) {
    throw new Error("Invalid salt for password hashing");
  }
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(new Uint8Array(derivedBits))}`;
}

export async function verifyCrmPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") {
    return false;
  }
  const iterations = Number(parts[1]);
  const salt = fromHex(parts[2] ?? "");
  const expected = fromHex(parts[3] ?? "");
  if (!Number.isInteger(iterations) || iterations < 10_000 || !salt || !expected) {
    return false;
  }

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    expected.length * 8,
  );
  return timingSafeEqualBytes(new Uint8Array(derivedBits), expected);
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

interface SessionTokenPayload {
  sub: string;
  email: string;
  name: string;
  role: CrmRole;
  iat: number;
  exp: number;
}

export async function createSessionToken(
  user: CrmSessionUser,
  secret: string,
  ttlSeconds = CRM_SESSION_TTL_SECONDS,
  nowMs = Date.now(),
): Promise<string> {
  if (!secret || secret.length < 16) {
    throw new CrmAuthError(503, "auth_not_configured", "CRM session secret is not configured.");
  }
  const nowSec = Math.floor(nowMs / 1000);
  const payload: SessionTokenPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    iat: nowSec,
    exp: nowSec + ttlSeconds,
  };
  const payloadSegment = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadSegment));
  const sigSegment = toBase64Url(new Uint8Array(signature));
  return `${payloadSegment}.${sigSegment}`;
}

export async function verifySessionToken(
  token: string,
  secret: string,
  nowMs = Date.now(),
): Promise<CrmSessionUser | null> {
  if (!token || !secret || secret.length < 16) {
    return null;
  }
  const segments = token.split(".");
  if (segments.length !== 2) {
    return null;
  }
  const [payloadSegment, sigSegment] = segments;
  if (!payloadSegment || !sigSegment) {
    return null;
  }

  try {
    const key = await importHmacKey(secret);
    const sigBytes = fromBase64Url(sigSegment);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes as BufferSource,
      encoder.encode(payloadSegment),
    );
    if (!valid) {
      return null;
    }

    const parsed = JSON.parse(
      decoder.decode(fromBase64Url(payloadSegment)),
    ) as Partial<SessionTokenPayload>;
    if (
      typeof parsed.sub !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.name !== "string" ||
      typeof parsed.role !== "string" ||
      !CRM_ROLES.includes(parsed.role as CrmRole) ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }

    const nowSec = Math.floor(nowMs / 1000);
    if (parsed.exp <= nowSec) {
      return null;
    }

    return {
      id: parsed.sub,
      email: parsed.email,
      name: parsed.name,
      role: parsed.role as CrmRole,
    };
  } catch {
    return null;
  }
}

export function parseCookieHeader(
  cookieHeader: string | null | undefined,
  name: string,
): string | null {
  if (!cookieHeader) {
    return null;
  }
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      const val = pair.slice(idx + 1).trim();
      return decodeURIComponent(val);
    }
  }
  return null;
}

export function buildSessionCookie(token: string, isSecure: boolean): string {
  const parts = [
    `${CRM_SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${CRM_SESSION_TTL_SECONDS}`,
  ];
  if (isSecure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function buildClearSessionCookie(isSecure: boolean): string {
  const parts = [`${CRM_SESSION_COOKIE_NAME}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (isSecure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function parseCrmUsersFromEnv(rawJson: string | undefined): CrmConfiguredUser[] {
  if (!rawJson) {
    return [];
  }
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is CrmConfiguredUser => {
      if (!item || typeof item !== "object") return false;
      const u = item as Record<string, unknown>;
      return (
        typeof u["id"] === "string" &&
        u["id"].length > 0 &&
        typeof u["email"] === "string" &&
        u["email"].includes("@") &&
        typeof u["name"] === "string" &&
        u["name"].length > 0 &&
        typeof u["role"] === "string" &&
        CRM_ROLES.includes(u["role"] as CrmRole) &&
        typeof u["passwordHash"] === "string" &&
        u["passwordHash"].startsWith("pbkdf2_sha256$")
      );
    });
  } catch {
    return [];
  }
}

export async function authenticateCrmCredentials(
  email: string,
  password: string,
  env: CrmAuthEnv,
): Promise<CrmSessionUser | null> {
  const users = parseCrmUsersFromEnv(env.CRM_USERS_JSON);
  if (!env.CRM_SESSION_SECRET || env.CRM_SESSION_SECRET.length < 16 || users.length === 0) {
    throw new CrmAuthError(
      503,
      "auth_not_configured",
      "Admissions CRM authentication is not configured on this environment.",
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  const matched = users.find((u) => u.email.trim().toLowerCase() === normalizedEmail);
  if (!matched) {
    return null;
  }

  const ok = await verifyCrmPassword(password, matched.passwordHash);
  if (!ok) {
    return null;
  }

  return {
    id: matched.id,
    email: matched.email,
    name: matched.name,
    role: matched.role,
  };
}

export function canViewLeads(role: CrmRole): boolean {
  return CRM_ROLES.includes(role);
}

export function canMutateLeads(role: CrmRole): boolean {
  return role === "admissions_admin" || role === "admissions_counselor";
}

export function canViewAuditLogs(role: CrmRole): boolean {
  return role === "admissions_admin" || role === "admissions_auditor";
}

export function assertCrmAuthenticated(user: CrmSessionUser | null): CrmSessionUser {
  if (!user) {
    throw new CrmAuthError(401, "unauthenticated", "Authentication is required.");
  }
  return user;
}

export function assertCrmRole(
  user: CrmSessionUser | null,
  allowedRoles: readonly CrmRole[],
): CrmSessionUser {
  const authed = assertCrmAuthenticated(user);
  if (!allowedRoles.includes(authed.role)) {
    throw new CrmAuthError(403, "forbidden", "You do not have permission to perform this action.");
  }
  return authed;
}
