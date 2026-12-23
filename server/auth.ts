import { env } from "cloudflare:workers";
import { and, eq, gt } from "drizzle-orm";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { getDb } from "../db";
import { sessions, users } from "../db/schema";

export type ApiUser = { id: string; email: string; displayName: string };

const SESSION_COOKIE = "__Host-seonsu-session";
const STATE_COOKIE = "__Host-seonsu-oauth-state";
const VERIFIER_COOKIE = "__Host-seonsu-oauth-verifier";
const NONCE_COOKIE = "__Host-seonsu-oauth-nonce";
const RETURN_TO_COOKIE = "__Host-seonsu-oauth-return";
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const DEMO_SESSION_SECONDS = 60 * 60 * 24 * 7;
const TRANSACTION_SECONDS = 60 * 10;
const GOOGLE_AUTHORIZATION_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export async function requireApiUser(request: Request): Promise<ApiUser> {
  const sessionUser = await getSessionUser(request);
  if (sessionUser && (!isDemoUser(sessionUser) || env.AUTH_MODE === "demo")) return sessionUser;
  throw new Response(JSON.stringify({ error: "Authentication or demo session required. Reload to continue." }), {
    status: 401, headers: { "content-type": "application/json", "cache-control": "private, no-store" },
  });
}

export function isDemoUser(user: ApiUser): boolean { return user.id.startsWith("demo:"); }

export function googleAuthAvailable(): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

// An anonymous visitor receives a unique server-side account, never a shared record.
// Only GET /recovery can create a demo session; writes require an existing cookie.
export async function getOrStartDemoSession(request: Request): Promise<{ user: ApiUser; headers: Headers }> {
  const headers = new Headers({ "cache-control": "private, no-store" });
  const existing = await getSessionUser(request);
  if (existing && (!isDemoUser(existing) || env.AUTH_MODE === "demo")) return { user: existing, headers };
  if (env.AUTH_MODE !== "demo") return { user: await requireApiUser(request), headers };
  const id = `demo:${crypto.randomUUID()}`;
  const user = { id, email: "", displayName: "Demo Athlete" };
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + DEMO_SESSION_SECONDS * 1000).toISOString();
  const db = getDb();
  await db.batch([
    db.insert(users).values(user),
    db.insert(sessions).values({ id: await sha256(token), userId: id, expiresAt }),
  ]);
  appendCookie(headers, SESSION_COOKIE, token, DEMO_SESSION_SECONDS);
  return { user, headers };
}

export async function getSessionUser(request: Request): Promise<ApiUser | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const db = getDb();
  const sessionId = await sha256(token);
  const session = await db.query.sessions.findFirst({ where: and(eq(sessions.id, sessionId), gt(sessions.expiresAt, new Date().toISOString())) });
  if (!session) return null;
  const user = await db.query.users.findFirst({ where: eq(users.id, session.userId) });
  return user ? { id: user.id, email: user.email, displayName: user.displayName } : null;
}

export async function beginGoogleSignIn(request: Request): Promise<Response> {
  if (!googleAuthAvailable()) return authFailure("Google sign-in is temporarily unavailable.");
  const clientId = requireEnv("GOOGLE_CLIENT_ID", env.GOOGLE_CLIENT_ID);
  const state = randomToken(24);
  const verifier = randomToken(48);
  const nonce = randomToken(24);
  const challenge = base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  const requestUrl = new URL(request.url);
  const returnTo = safeReturnTo(requestUrl.searchParams.get("returnTo"));
  const redirectUri = `${appOrigin(request)}/api/auth/callback/google`;
  const authorizationUrl = new URL(GOOGLE_AUTHORIZATION_ENDPOINT);
  authorizationUrl.search = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: "openid email profile", state, nonce, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account" }).toString();
  const headers = new Headers({ location: authorizationUrl.toString(), "cache-control": "no-store" });
  appendCookie(headers, STATE_COOKIE, state, TRANSACTION_SECONDS);
  appendCookie(headers, VERIFIER_COOKIE, verifier, TRANSACTION_SECONDS);
  appendCookie(headers, NONCE_COOKIE, nonce, TRANSACTION_SECONDS);
  appendCookie(headers, RETURN_TO_COOKIE, encodeURIComponent(returnTo), TRANSACTION_SECONDS);
  return new Response(null, { status: 302, headers });
}

export async function finishGoogleSignIn(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expectedState = readCookie(request, STATE_COOKIE);
  const verifier = readCookie(request, VERIFIER_COOKIE);
  const nonce = readCookie(request, NONCE_COOKIE);
  if (url.searchParams.has("error") && state && expectedState && constantTimeEqual(state, expectedState)) {
    return authFailure("Google sign-in was cancelled or denied. Try again when ready.");
  }
  if (!code || !state || !expectedState || !verifier || !nonce || !constantTimeEqual(state, expectedState)) {
    return authFailure("The sign-in request expired or could not be verified.");
  }

  try {
    const clientId = requireEnv("GOOGLE_CLIENT_ID", env.GOOGLE_CLIENT_ID);
    const clientSecret = requireEnv("GOOGLE_CLIENT_SECRET", env.GOOGLE_CLIENT_SECRET);
    const tokenResponse = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: "POST",
      redirect: "error",
      headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: `${appOrigin(request)}/api/auth/callback/google`, grant_type: "authorization_code", code_verifier: verifier }),
    });
    const tokens = await tokenResponse.json() as { id_token?: string; error?: string };
    if (!tokenResponse.ok || !tokens.id_token) throw new Error(tokens.error ?? "Google rejected the authorization code");
    const { payload } = await jwtVerify(tokens.id_token, GOOGLE_JWKS, { issuer: ["https://accounts.google.com", "accounts.google.com"], audience: clientId, algorithms: ["RS256"], requiredClaims: ["exp", "iat", "sub", "nonce"] });
    if (payload.nonce !== nonce || !payload.sub || typeof payload.email !== "string" || payload.email_verified !== true) throw new Error("Google identity claims were incomplete or invalid");
    const user: ApiUser = { id: `google:${payload.sub}`, email: payload.email, displayName: typeof payload.name === "string" ? payload.name : payload.email };
    const sessionToken = randomToken(32);
    const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000).toISOString();
    const db = getDb();
    const priorToken = readCookie(request, SESSION_COOKIE);
    await db.batch([
      db.insert(users).values({ id: user.id, email: user.email, displayName: user.displayName }).onConflictDoUpdate({ target: users.id, set: { email: user.email, displayName: user.displayName, updatedAt: new Date().toISOString() } }),
      db.insert(sessions).values({ id: await sha256(sessionToken), userId: user.id, expiresAt }),
      ...(priorToken ? [db.delete(sessions).where(eq(sessions.id, await sha256(priorToken)))] : []),
    ]);
    const headers = new Headers({ location: safeReturnTo(decodeCookie(readCookie(request, RETURN_TO_COOKIE))), "cache-control": "no-store" });
    appendCookie(headers, SESSION_COOKIE, sessionToken, SESSION_SECONDS);
    clearOAuthCookies(headers);
    return new Response(null, { status: 302, headers });
  } catch (error) {
    console.error("Google sign-in failed", error instanceof Error ? error.name : "Unknown error");
    return authFailure("Google sign-in could not be completed.");
  }
}

export async function signOut(request: Request): Promise<Response> {
  const token = readCookie(request, SESSION_COOKIE);
  if (token) await getDb().delete(sessions).where(eq(sessions.id, await sha256(token)));
  const headers = new Headers({ "cache-control": "no-store" });
  appendCookie(headers, SESSION_COOKIE, "", 0);
  clearOAuthCookies(headers);
  return new Response(null, { status: 204, headers });
}

function appOrigin(request: Request) { return (env.APP_ORIGIN ?? new URL(request.url).origin).replace(/\/$/, ""); }
function requireEnv(name: string, value?: string) { if (!value) throw new Error(`${name} is not configured`); return value; }
function safeReturnTo(value: string | null) {
  if (!value?.startsWith("/") || value.startsWith("//")) return "/dashboard";
  try {
    const parsed = new URL(value, "https://seonsu.local");
    return parsed.origin === "https://seonsu.local" && ["/", "/dashboard"].includes(parsed.pathname) ? parsed.pathname : "/dashboard";
  } catch { return "/dashboard"; }
}
function decodeCookie(value: string | null) { try { return value ? decodeURIComponent(value) : null; } catch { return null; } }
function randomToken(bytes: number) { const value = new Uint8Array(bytes); crypto.getRandomValues(value); return base64Url(value); }
function base64Url(value: Uint8Array) { let binary = ""; for (const byte of value) binary += String.fromCharCode(byte); return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
async function sha256(value: string) { return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))), (byte) => byte.toString(16).padStart(2, "0")).join(""); }
function constantTimeEqual(left: string, right: string) { if (left.length !== right.length) return false; let result = 0; for (let index = 0; index < left.length; index++) result |= left.charCodeAt(index) ^ right.charCodeAt(index); return result === 0; }
function readCookie(request: Request, name: string) { for (const part of (request.headers.get("cookie") ?? "").split(";")) { const [key, ...rest] = part.trim().split("="); if (key === name) return rest.join("="); } return null; }
function appendCookie(headers: Headers, name: string, value: string, maxAge: number) { headers.append("set-cookie", `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`); }
function clearOAuthCookies(headers: Headers) { for (const name of [STATE_COOKIE, VERIFIER_COOKIE, NONCE_COOKIE, RETURN_TO_COOKIE]) appendCookie(headers, name, "", 0); }
function authFailure(message: string) { const headers = new Headers({ location: `/dashboard?authError=${encodeURIComponent(message)}`, "cache-control": "no-store" }); clearOAuthCookies(headers); return new Response(null, { status: 302, headers }); }
