/**
 * Emails a website enquiry to the client through Microsoft Graph.
 *
 * WHY THIS EXISTS. Enquiries used to be forwarded to a form handler run by the
 * client's agency (spectrum-impact.org/saromwebsiteformlive/). That handler
 * disappeared — it answers 404 — and every enquiry since mid-November 2026
 * failed. This sends each one straight to the client's own mailbox instead, so
 * nothing outside their Microsoft 365 can break it again.
 *
 * HOW. Client-credentials OAuth against Microsoft Entra, then Graph `sendMail`
 * from a dedicated shared mailbox. The app registration is restricted by an
 * Exchange application access policy to that one mailbox, so the secret below
 * can send as website@ and as nobody else.
 *
 * Plain `fetch`, no SDK: two HTTP calls do not justify a dependency.
 *
 * CONFIG, all from the environment and never from the repo:
 *   MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET   the app registration
 *   ENQUIRY_SENDER      the shared mailbox the mail is sent AS
 *   ENQUIRY_RECIPIENT   where enquiries land
 * Optional, for tests only: MS_LOGIN_BASE, MS_GRAPH_BASE.
 * The client secret EXPIRES (24 months from creation): when it does, every
 * enquiry fails with `invalid_client` and a new secret is needed — see memory.md.
 */

export type Enquiry = {
  name: string;
  phone: string;
  email: string;
  /** The human label for who they are, e.g. "End User". */
  who: string;
};

type Cfg = {
  tenant: string;
  clientId: string;
  secret: string;
  sender: string;
  recipient: string;
  login: string;
  graph: string;
};

/** The configuration, or null when this deployment has none (local dev, or not yet set up). */
export function mailConfig(): Cfg | null {
  const e = process.env;
  const tenant = e.MS_TENANT_ID;
  const clientId = e.MS_CLIENT_ID;
  const secret = e.MS_CLIENT_SECRET;
  const sender = e.ENQUIRY_SENDER;
  const recipient = e.ENQUIRY_RECIPIENT;
  if (!tenant || !clientId || !secret || !sender || !recipient) return null;
  return {
    tenant,
    clientId,
    secret,
    sender,
    recipient,
    login: e.MS_LOGIN_BASE || "https://login.microsoftonline.com",
    graph: e.MS_GRAPH_BASE || "https://graph.microsoft.com",
  };
}

const TIMEOUT_MS = 12_000;

/* An app-only token lasts about an hour; reuse it rather than ask for one per
   enquiry. A warm instance keeps it, a cold one fetches again — either is fine. */
let cached: { token: string; until: number; key: string } | null = null;

async function token(cfg: Cfg): Promise<string> {
  const key = cfg.tenant + cfg.clientId;
  if (cached && cached.key === key && Date.now() < cached.until) return cached.token;

  const res = await fetch(`${cfg.login}/${cfg.tenant}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.secret,
      scope: "https://graph.microsoft.com/.default",
      grant_type: "client_credentials",
    }).toString(),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => null)) as
    | { access_token?: string; expires_in?: number; error?: string; error_codes?: number[] }
    | null;
  if (!res.ok || !data?.access_token) {
    /* The error CODE, never the response body wholesale and never the secret. */
    throw new Error(`token request failed: ${res.status} ${data?.error ?? "?"} ${(data?.error_codes ?? []).join(",")}`);
  }
  cached = {
    token: data.access_token,
    until: Date.now() + Math.max(60, (data.expires_in ?? 3600) - 120) * 1000,
    key,
  };
  return data.access_token;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** One line, no control characters: a subject must not be able to carry a header break. */
const oneLine = (s: string) => s.replace(/[\r\n\t\u0000-\u001f]+/g, " ").trim().slice(0, 80);

export async function sendEnquiry(cfg: Cfg, q: Enquiry): Promise<void> {
  const access = await token(cfg);

  const rows: [string, string][] = [
    ["Name", q.name],
    ["Phone", q.phone],
    ["Email", q.email],
    ["Who they are", q.who],
  ];
  const html =
    `<p>A new enquiry came in through the Sarom website contact form.</p>` +
    `<table cellpadding="6" style="border-collapse:collapse">` +
    rows.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join("") +
    `</table>` +
    `<p style="color:#666">Reply to this email to answer the visitor directly. ` +
    `Sent automatically by sarom.co.in.</p>`;

  const res = await fetch(`${cfg.graph}/v1.0/users/${encodeURIComponent(cfg.sender)}/sendMail`, {
    method: "POST",
    headers: { authorization: `Bearer ${access}`, "content-type": "application/json" },
    body: JSON.stringify({
      message: {
        subject: `New website enquiry — ${oneLine(q.name)}`,
        body: { contentType: "HTML", content: html },
        toRecipients: [{ emailAddress: { address: cfg.recipient } }],
        /* Reply goes to the visitor, not back to the shared sender mailbox. */
        replyTo: [{ emailAddress: { address: q.email, name: oneLine(q.name) } }],
      },
      /* A shared mailbox would otherwise keep a copy of every enquiry. */
      saveToSentItems: false,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });

  if (res.status !== 202) {
    /* 401 = the token is bad; 403 = it carries the wrong permissions. A cached token
       would keep both alive for up to an hour, so after an admin fixes the
       permissions (a new token is needed to see them) enquiries would go on
       failing. Drop it and the next attempt asks Microsoft again. */
    if (res.status === 401 || res.status === 403) cached = null;
    let code = "?";
    try {
      code = ((await res.json()) as { error?: { code?: string } }).error?.code ?? "?";
    } catch {
      /* no JSON body */
    }
    throw new Error(`sendMail failed: ${res.status} ${code}`);
  }
}
