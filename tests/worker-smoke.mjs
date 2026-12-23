import assert from "node:assert/strict";

// A disposable demo session per test client, against local or deployed Workers.
// Run with: node tests/worker-smoke.mjs http://127.0.0.1:8787
const base = process.argv[2] ?? "http://127.0.0.1:8787";
const root = "/api/v1/recovery";

async function call(path, { method = "GET", body, cookie, expected = 200 } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  assert.equal(response.status, expected, method + " " + path + " returned " + response.status + ": " + text.slice(0, 300));
  return { data: text ? JSON.parse(text) : null, cookie: response.headers.getSetCookie()[0]?.split(";")[0] };
}

const a = await call(root);
const b = await call(root);
assert.ok(a.cookie && b.cookie && a.cookie !== b.cookie, "Demo clients should get unique sessions");
assert.equal(a.data.isDemo, true);
assert.equal(a.data.profile, null);
assert.equal(b.data.program, null);
const cookie = a.cookie;
const intake = {
  age: "18–24", sport: "Basketball", area: "ankle", injury: "anklesprain",
  severity: "mild", duration: "1-2w", side: "Right", acknowledged: true,
};
try {
  await call(root + "/onboarding", { method: "POST", body: intake, expected: 401 });
  await call(root + "/onboarding", { method: "POST", cookie, body: { ...intake, severity: "severe" }, expected: 422 });
  await call(root + "/onboarding", { method: "POST", cookie, body: { ...intake, age: "Under 18" }, expected: 422 });
  await call(root + "/onboarding", { method: "POST", cookie, body: { ...intake, area: "shoulder" }, expected: 422 });
  const { data: started } = await call(root + "/onboarding", { method: "POST", cookie, body: intake });
  assert.equal(started.program.phaseIndex, 0);
  assert.equal(started.protocol.version, "2.0");
  assert.equal(started.checkIns.length, 0);
  assert.equal(started.completions.length, 0);
  const { data: repeat } = await call(root + "/onboarding", { method: "POST", cookie, body: intake });
  assert.equal(repeat.program.id, started.program.id);
  assert.equal((await call(root, { cookie: b.cookie })).data.program, null);
  const date = started.serverTime.slice(0, 10);
  const phase = started.protocol.phases[0];
  await call(root + "/advance", { method: "POST", cookie, body: { phaseIndex: 0 }, expected: 409 });
  const exercise = { exerciseId: phase.exercises[0].id, completed: true, completedDate: date, phaseIndex: 0 };
  await call(root + "/exercises", { method: "PATCH", cookie, body: { ...exercise, completedDate: "2026-02-30" }, expected: 422 });
  await call(root + "/exercises", { method: "PATCH", cookie, body: { ...exercise, exerciseId: started.protocol.phases[1].exercises[0].id }, expected: 409 });
  for (let i = 0; i < 2; i++) await call(root + "/exercises", { method: "PATCH", cookie, body: exercise });
  assert.equal((await call(root, { cookie })).data.completions.length, 1);
  const check = { entryDate: date, pain: 8, swelling: "more", confidence: 2, note: "Synthetic smoke test" };
  await call(root + "/check-ins", { method: "POST", cookie, body: check });
  for (let i = 0; i < phase.exit.length; i++) {
    await call(root + "/milestones", { method: "PATCH", cookie, body: { milestoneIndex: i, completed: true, phaseIndex: 0 } });
  }
  await call(root + "/advance", { method: "POST", cookie, body: { phaseIndex: 0 }, expected: 409 });
  const { data: ready } = await call(root + "/check-ins", { method: "POST", cookie, body: { ...check, pain: 1, swelling: "less", confidence: 9 } });
  assert.equal(ready.canAdvance, true);
  const { data: advanced } = await call(root + "/advance", { method: "POST", cookie, body: { phaseIndex: 0 } });
  assert.equal(advanced.program.phaseIndex, 1);
  assert.equal(advanced.canAdvance, false);
  await call(root + "/advance", { method: "POST", cookie, body: { phaseIndex: 0 }, expected: 409 });
  await call(root + "/exercises", { method: "PATCH", cookie, body: exercise, expected: 409 });
  await call(root + "/profile", { method: "PATCH", cookie, body: { duration: "2-6w" } });
  const { data: reloaded } = await call(root, { cookie });
  assert.equal(reloaded.profile.duration, "2-6w");
  assert.equal(reloaded.program.phaseIndex, 1);
  assert.equal(reloaded.checkIns.length, 1);
  assert.equal(reloaded.completions.length, 1);
  assert.equal((await call(root, { cookie: b.cookie })).data.program, null);
  console.log("Worker smoke passed: isolated sessions, onboarding, validation, tracking, persistence, phase gates, and retry protection.");
} finally {
  // Only remove the test-created demo program and revoke the test sessions.
  const reset = await call(root + "/reset", { method: "POST", cookie });
  assert.equal(reset.data.program, null);
  for (const session of [cookie, b.cookie]) {
    await call("/api/auth/logout", { method: "POST", cookie: session, expected: 204 });
  }
}
