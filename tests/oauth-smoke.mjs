import assert from "node:assert/strict";
import { createHash } from "node:crypto";

// Checks the redirect and transaction cookies without contacting Google or using an account.
const base = process.argv[2] ?? "http://127.0.0.1:8787";
const callback = process.argv[3] ?? `${base}/api/auth/callback/google`;
const configured = (await (await fetch(`${base}/api/v1/recovery`)).json()).authAvailable;
const login = await fetch(`${base}/api/auth/google?returnTo=https%3A%2F%2Fexample.com`, { redirect: "manual" });
assert.equal(login.status, 302);
if (!configured) {
  assert.match(login.headers.get("location"), /^\/dashboard\?authError=/);
  console.log("OAuth unavailable flow passed; guest access remains available.");
  process.exit(0);
}

const target = new URL(login.headers.get("location"));
assert.equal(target.origin, "https://accounts.google.com");
assert.equal(target.searchParams.get("redirect_uri"), callback);
assert.equal(target.searchParams.get("response_type"), "code");
assert.equal(target.searchParams.get("scope"), "openid email profile");
assert.equal(target.searchParams.get("code_challenge_method"), "S256");
const cookies = login.headers.getSetCookie();
assert.equal(cookies.length, 4);
for (const cookie of cookies) assert.match(cookie, /Path=\/; Max-Age=600; HttpOnly; Secure; SameSite=Lax/);
const values = Object.fromEntries(cookies.map(cookie => cookie.split(";")[0].split("=")));
assert.equal(values["__Host-seonsu-oauth-state"], target.searchParams.get("state"));
assert.equal(values["__Host-seonsu-oauth-nonce"], target.searchParams.get("nonce"));
assert.equal(createHash("sha256").update(values["__Host-seonsu-oauth-verifier"]).digest("base64url"), target.searchParams.get("code_challenge"));
assert.equal(decodeURIComponent(values["__Host-seonsu-oauth-return"]), "/dashboard");

const cookie = cookies.map(value => value.split(";")[0]).join("; ");
const rejected = await fetch(`${base}/api/auth/callback/google?code=unused&state=invalid`, { headers: { cookie }, redirect: "manual" });
assert.equal(rejected.status, 302);
assert.match(rejected.headers.get("location"), /^\/dashboard\?authError=/);
assert.equal(rejected.headers.getSetCookie().length, 4);
assert.ok(rejected.headers.getSetCookie().every(value => value.includes("Max-Age=0")));
const denied = await fetch(`${base}/api/auth/callback/google?error=access_denied&state=${target.searchParams.get("state")}`, { headers: { cookie }, redirect: "manual" });
assert.equal(denied.status, 302);
assert.match(denied.headers.get("location"), /^\/dashboard\?authError=/);
console.log("OAuth transaction passed: redirect URI, scope, PKCE, nonce, state rejection, safe return, and cancellation.");
