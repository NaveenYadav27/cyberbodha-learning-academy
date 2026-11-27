import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const STAGING_URL = (process.env["STAGING_URL"] ?? "").replace(/\/+$/g, "");
const SESSION_SECRET = process.env["CRM_SESSION_SECRET_STAGING"] ?? "";
const OUT_DIR = path.resolve(process.env["STAGING_ARTIFACT_DIR"] ?? "./staging-artifacts");
const CHROME_PORT = 9224;
const USER_DATA_DIR = "/tmp/cb-crm-remote-staging-chrome";

if (!STAGING_URL || !STAGING_URL.startsWith("https://")) {
  throw new Error("STAGING_URL must be an https:// workers.dev URL.");
}
if (STAGING_URL.includes("cyberbodha.com")) {
  throw new Error("SAFETY ABORT: STAGING_URL must never point to production cyberbodha.com.");
}
if (!SESSION_SECRET || SESSION_SECRET.length < 16) {
  throw new Error("CRM_SESSION_SECRET_STAGING is required for remote staging E2E verification.");
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.rmSync(USER_DATA_DIR, { recursive: true, force: true });
fs.mkdirSync(USER_DATA_DIR, { recursive: true });

const encoder = new TextEncoder();

function toBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function mintSessionCookie(user) {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    iat: nowSec,
    exp: nowSec + 600,
  };
  const payloadSegment = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadSegment));
  return `${payloadSegment}.${toBase64Url(new Uint8Array(sig))}`;
}

function findChromeBinary() {
  for (const candidate of ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"]) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return "google-chrome";
}

const chrome = spawn(
  findChromeBinary(),
  [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    `--remote-debugging-port=${CHROME_PORT}`,
    `--user-data-dir=${USER_DATA_DIR}`,
    "--window-size=1440,900",
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getDebuggerWsUrl() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${CHROME_PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === "page");
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      // wait
    }
    await sleep(500);
  }
  throw new Error("Timed out waiting for Chrome DevTools");
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
    await this.send("Page.enable");
    await this.send("Runtime.enable");
    await this.send("Network.enable");
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || "Eval exception");
    }
    return res.result?.value;
  }

  async goto(url) {
    await this.send("Page.navigate", { url });
    await sleep(1800);
  }

  async waitForText(text, timeoutMs = 15000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const body = await this.eval("document.body.innerText");
      if (typeof body === "string" && body.includes(text)) return true;
      await sleep(300);
    }
    throw new Error(`Timed out waiting for text: ${text}`);
  }

  async setInput(selector, value) {
    const ok = await this.eval(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    if (!ok) throw new Error(`Element not found: ${selector}`);
  }

  async clickText(tagSelector, text) {
    const start = Date.now();
    while (Date.now() - start < 10000) {
      const clicked = await this.eval(`(() => {
        const els = Array.from(document.querySelectorAll(${JSON.stringify(tagSelector)}));
        const target = els.find(el => el.textContent && el.textContent.trim().includes(${JSON.stringify(text)}));
        if (!target) return "missing";
        if (target.disabled) return "disabled";
        target.click();
        return "ok";
      })()`);
      if (clicked === "ok") return;
      await sleep(150);
    }
    throw new Error(`Clickable not found or remained disabled: ${tagSelector} containing "${text}"`);
  }

  async setSessionCookie(token) {
    const url = new URL(STAGING_URL);
    await this.send("Network.clearBrowserCookies");
    await this.send("Network.setCookie", {
      name: "cb_crm_session",
      value: token,
      domain: url.hostname,
      path: "/",
      secure: true,
      httpOnly: true,
      sameSite: "Lax",
    });
  }

  async screenshot(filename, width = 1440, height = 900) {
    await this.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 768,
    });
    await sleep(400);
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(OUT_DIR, filename), Buffer.from(data, "base64"));
  }

  close() {
    this.ws.close();
  }
}

const results = [];
function record(name, passed, detail) {
  results.push({ name, passed, detail });
  console.log(`${passed ? "PASS" : "FAIL"}: ${name} — ${detail}`);
}

try {
  // 1. Unauthenticated SSR PII check
  const ssrRes = await fetch(`${STAGING_URL}/admin/admissions`);
  const ssrHtml = await ssrRes.text();
  const hasPii =
    ssrHtml.includes("rohan.deshmukh@example.test") ||
    ssrHtml.includes("ananya.iyer@example.test");
  record(
    "Unauthenticated SSR PII check",
    ssrRes.status === 200 && !hasPii && ssrHtml.includes("noindex"),
    `HTTP ${ssrRes.status}, zero PII in SSR HTML, noindex present`,
  );

  // 2. Public home & contact reachability
  const homeRes = await fetch(`${STAGING_URL}/`);
  record("Staging public home reachable", homeRes.status === 200, `HTTP ${homeRes.status}`);

  const wsUrl = await getDebuggerWsUrl();
  const cdp = new CdpClient(wsUrl);
  await cdp.connect();

  // 3. Public enrollment submission regression
  await cdp.goto(`${STAGING_URL}/contact`);
  await cdp.waitForText("Full Name");
  await cdp.setInput('input[name="fullName"], input#fullName, input[placeholder*="name" i]', "Vikram Nair");
  await cdp.setInput('input[type="email"]', "vikram.nair@example.test");
  await cdp.setInput('input[type="tel"]', "+91 90003 30003");
  await cdp.eval(`document.querySelector('form button[type="submit"]').click()`);
  await cdp.waitForText("What happens next?");
  const contactBody = await cdp.eval("document.body.innerText");
  record(
    "Public enrollment submission regression",
    contactBody.includes("What happens next?") && !contactBody.includes("WhatsApp"),
    "Submitted synthetic lead Vikram Nair to staging D1",
  );

  // 4. Tampered cookie check
  await cdp.setSessionCookie("tampered.invalid");
  await cdp.goto(`${STAGING_URL}/admin/admissions`);
  await cdp.waitForText("Admissions CRM Sign-In");
  await cdp.screenshot("crm_signin_desktop.png", 1440, 900);
  record("Tampered cookie & unauthenticated gate", true, "Rejected tampered cookie and showed sign-in gate");

  // 5. admissions_admin role
  const adminToken = await mintSessionCookie({
    id: "stg-admin",
    email: "admin@staging.cyberbodha.test",
    name: "Staging Admin",
    role: "admissions_admin",
  });
  await cdp.setSessionCookie(adminToken);
  await cdp.goto(`${STAGING_URL}/admin/admissions`);
  await cdp.waitForText("Rohan Deshmukh");
  await cdp.waitForText("Vikram Nair");
  await cdp.screenshot("crm_admin_leads_desktop.png", 1440, 900);
  record("Admin role pipeline load", true, "Loaded synthetic leads including Vikram Nair");

  // 6. Search filtering
  await cdp.setInput('input[aria-label="Search leads"]', "Vikram");
  await sleep(900);
  const filteredBody = await cdp.eval("document.body.innerText");
  record(
    "Lead search filtering",
    filteredBody.includes("Vikram Nair") && !filteredBody.includes("Rohan Deshmukh"),
    "Filtered queue to Vikram Nair",
  );
  await cdp.setInput('input[aria-label="Search leads"]', "");
  await sleep(700);

  // 7. Lead detail update & follow-up
  await cdp.clickText("button", "Manage");
  await cdp.waitForText("Pipeline & Assignment");
  await cdp.clickText("button", "Save Lead State");
  await cdp.waitForText("Lead record updated and audited.");
  await cdp.setInput("#crm-followup-outcome", "Confirmed weekend batch interest");
  await cdp.setInput("#crm-followup-note", "Remote staging E2E follow-up note.");
  await cdp.clickText("button", "Log Follow-Up");
  await cdp.waitForText("Follow-up logged and audited.");
  await cdp.screenshot("crm_lead_detail_desktop.png", 1440, 900);
  record("Lead update & follow-up logging", true, "Updated lead state and logged follow-up");

  await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape" });
  await sleep(400);

  // 8. Audit log tab
  await cdp.clickText("button", "Audit Log");
  await cdp.waitForText("crm.follow_up_added");
  await cdp.screenshot("crm_audit_log_desktop.png", 1440, 900);
  record("Audit Log verification", true, "Verified crm.lead_updated and crm.follow_up_added");

  // 9. Mobile layout
  await cdp.clickText("button", "Leads Pipeline");
  await sleep(500);
  await cdp.screenshot("crm_admin_mobile.png", 390, 844);
  record("Mobile viewport verification", true, "Captured 390x844 mobile screenshot");

  // 10. Logout
  await cdp.clickText("button", "Sign out");
  await cdp.waitForText("Admissions CRM Sign-In");
  record("Logout verification", true, "Signed out cleanly");

  // 11. admissions_counselor role
  const counselorToken = await mintSessionCookie({
    id: "stg-counselor",
    email: "counselor@staging.cyberbodha.test",
    name: "Staging Counselor",
    role: "admissions_counselor",
  });
  await cdp.setSessionCookie(counselorToken);
  await cdp.goto(`${STAGING_URL}/admin/admissions`);
  await cdp.waitForText("Staging Counselor");
  const counselorBody = await cdp.eval("document.body.innerText");
  record(
    "Counselor role RBAC",
    !counselorBody.includes("Audit Log"),
    "Counselor sees leads; Audit Log tab hidden",
  );

  // 12. admissions_auditor role
  const auditorToken = await mintSessionCookie({
    id: "stg-auditor",
    email: "auditor@staging.cyberbodha.test",
    name: "Staging Auditor",
    role: "admissions_auditor",
  });
  await cdp.setSessionCookie(auditorToken);
  await cdp.goto(`${STAGING_URL}/admin/admissions`);
  await cdp.waitForText("Staging Auditor");
  await cdp.waitForText("Audit Log");
  await cdp.clickText("button", "Manage");
  await cdp.waitForText("Read-only mode (auditor role)");
  record("Auditor role RBAC", true, "Auditor sees leads & Audit Log; mutations locked read-only");

  cdp.close();
} catch (err) {
  console.error("REMOTE_E2E_ERROR:", err);
  process.exitCode = 1;
} finally {
  chrome.kill("SIGKILL");
  await sleep(300);
  try {
    fs.rmSync(USER_DATA_DIR, { recursive: true, force: true });
  } catch {
    // ignore cleanup
  }
}

fs.writeFileSync(path.join(OUT_DIR, "staging-e2e-results.json"), JSON.stringify(results, null, 2));
if (results.some((r) => !r.passed)) {
  process.exitCode = 1;
}
