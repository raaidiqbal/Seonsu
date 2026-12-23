"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Clipboard, Flame, LockKeyhole, ShieldCheck, TrendingUp } from "lucide-react";
import { AGES, AREAS, DURATIONS, EV, SOURCES, SPORTS, PROTOCOL_REVIEW_NOTICE, durLabel, durationNote, type JeremyProtocol, type JeremyExercise } from "@/lib/jeremy-protocols";
import type { CheckIn, Swelling } from "@/lib/domain";
import "./jeremy-recovery.css";

type Profile = {
  age: string | null; sport: string; area: string | null; injury: string;
  severity: string | null; duration: string | null; startDate: string; side: string;
};
type Snapshot = {
  user: { displayName: string; email: string };
  isDemo: boolean; isSample: boolean; authAvailable: boolean; serverTime: string;
  profile: Profile | null; program: { id: string; phaseIndex: number; protocolId: string; protocolVersion: string } | null;
  protocol: JeremyProtocol | null;
  checkIns: CheckIn[];
  completions: { exerciseId: string; completedDate: string }[];
  milestones: { phaseIndex: number; milestoneIndex: number; completed: boolean }[];
  recoveryScore: number | null; canAdvance: boolean;
  evaluation?: { label: string; message: string; level: string };
};
const apiRoot = "/api/v1/recovery";
const utcToday = () => new Date().toISOString().slice(0, 10);
function shortDate(date: string) {
  return new Date(date + "T12:00:00Z").toLocaleDateString(undefined, { timeZone: "UTC", month: "short", day: "numeric" });
}
function shiftDate(date: string, delta: number) {
  const value = new Date(date + "T12:00:00Z");
  value.setUTCDate(value.getUTCDate() + delta);
  return value.toISOString().slice(0, 10);
}
async function request(path = "", method = "GET", body?: unknown): Promise<Snapshot> {
  const response = await fetch(apiRoot + path, {
    method, cache: "no-store", credentials: "same-origin",
    ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  });
  const payload = await response.json().catch(() => ({})) as Snapshot & { error?: string; issues?: { message: string }[] };
  if (!response.ok) throw new Error(payload.issues?.[0]?.message ?? payload.error ?? "Unable to connect to Seonsu.");
  return payload;
}
function Brand() {
  return <Link href="/" className="jr-brand" aria-label="Seonsu home"><span>선수</span><b>SEONSU</b></Link>;
}
function GoogleSignIn({ guestHasPlan = false }: { guestHasPlan?: boolean }) {
  return <a className="jr-secondary jr-google" href="/api/auth/google?returnTo=%2Fdashboard" onClick={event => {
    if (guestHasPlan && !window.confirm("Sign in to your own account? Your temporary guest plan will not be transferred.")) event.preventDefault();
  }}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.6h3.4c1.9-1.8 2.8-4.4 2.8-7.5Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.3l-3.3-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3v2.7A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 14a6 6 0 0 1 0-4V7.3H3a10 10 0 0 0 0 9.4L6.4 14Z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A9.8 9.8 0 0 0 3 7.3L6.4 10A5.9 5.9 0 0 1 12 5.9Z"/></svg>Sign in with Google</a>;
}
function Notice({ children, tone = "neutral", title }: { children: ReactNode; tone?: string; title?: string }) {
  return <div className={"jr-notice " + tone}>{title && <strong>{title}</strong>}<div>{children}</div></div>;
}
function Evidence({ exercise }: { exercise: JeremyExercise }) {
  const badge = exercise.ev && EV[exercise.ev];
  return badge ? <div className="jr-evidence"><span style={{ background: badge.bg, color: badge.color }}>{badge.label}</span>{exercise.src}</div> : null;
}
function Safety() {
  return <Notice tone="danger" title="When to seek professional assessment">Sharp or worsening symptoms, new numbness, joint instability, deformity, inability to bear weight, or a suspected fracture or tear need professional assessment. The prototype is for exploring how the app works.</Notice>;
}
function Context({ protocol, profile }: { protocol: JeremyProtocol; profile: Profile }) {
  const note = durationNote(profile);
  return <>{protocol.screen && <Notice tone="danger" title="Screening information">{protocol.screen}</Notice>}{note && <Notice tone={note.tone === "red" ? "danger" : "amber"} title="Injury duration context">{note.text}</Notice>}</>;
}
const steps = ["Age", "Sport", "Body area", "Injury", "Severity", "Duration", "Review"];
type Intake = { age: string; sport: string; area: string; injury: string; severity: string; duration: string; side: string; acknowledged: boolean };
const emptyIntake: Intake = { age: "", sport: "", area: "", injury: "", severity: "", duration: "", side: "Not sure", acknowledged: false };
function Choices({ options, value, onPick }: { options: readonly ({ id: string; label: string; detail?: string })[]; value: string; onPick: (value: string) => void }) {
  return <div className="jr-choices">{options.map(option => <button key={option.id} type="button" aria-pressed={option.id === value} className={option.id === value ? "selected" : ""} onClick={() => onPick(option.id)}><strong>{option.label}</strong>{option.detail && <small>{option.detail}</small>}</button>)}</div>;
}
function Onboarding({ data, onDone, busy, signOut }: { data: Snapshot; onDone: (input: Intake) => void; busy: boolean; signOut: () => void }) {
  const [index, setIndex] = useState(0);
  const [intake, setIntake] = useState(emptyIntake);
  const area = AREAS.find(item => item.id === intake.area);
  const blocked = (index === 0 && intake.age === "Under 18") || (index === 4 && intake.severity === "severe");
  const valid = [intake.age && intake.age !== "Under 18", intake.sport, intake.area, intake.injury, intake.severity && intake.severity !== "severe", intake.duration, intake.acknowledged][index];
  function put(key: keyof Intake, value: string | boolean) {
    setIntake(previous => ({ ...previous, [key]: value, ...(key === "area" ? { injury: "" } : {}) }));
  }
  const plain = (values: readonly string[]) => values.map(value => ({ id: value, label: value }));
  return <div className="jr-onboard">
    <div className="jr-topbar"><Brand />{!data.isDemo && <button className="jr-secondary" disabled={busy} onClick={signOut}>Sign out</button>}</div>
    <div className="jr-intro"><p className="jr-overline">INTERACTIVE RECOVERY DEMO</p><h1>Build a sample plan.</h1><p>Explore how Seonsu matches a fixed recovery protocol to an injury and sport. Use fictional answers only.</p></div>
    <section className="jr-card jr-account" id="account">{data.isDemo ? <><div><h2>Save your sample plan</h2><p>{data.authAvailable ? "Sign in to access your sample plan across devices. Guest progress is temporary." : "Google sign-in is currently unavailable. You can still explore as a guest."}</p></div>{data.authAvailable && <GoogleSignIn />}</> : <><h2>Signed in</h2><p className="jr-account-name">{data.user.displayName} · {data.user.email}</p><p>Your sample plan will be available when you sign in again.</p></>}</section>
    <>
      <div className="jr-step-rail" aria-label={`Step ${index + 1} of ${steps.length}`}>{steps.map((step, i) => <span key={step} className={i <= index ? "filled" : ""} />)}</div>
      <p className="jr-overline">STEP {index + 1} OF {steps.length} · {steps[index]}</p>
      <section className="jr-card jr-question">
        {index === 0 && <><h2>How old is the sample athlete?</h2><Choices options={plain(AGES)} value={intake.age} onPick={value => put("age", value)} /></>}
        {index === 1 && <><h2>What activity are they returning to?</h2><Choices options={plain(SPORTS)} value={intake.sport} onPick={value => put("sport", value)} /></>}
        {index === 2 && <><h2>Which body area is affected?</h2><Choices options={AREAS} value={intake.area} onPick={value => put("area", value)} /></>}
        {index === 3 && <><h2>Choose an example injury.</h2><Choices options={area?.injuries ?? []} value={intake.injury} onPick={value => put("injury", value)} /><h3>Affected side</h3><Choices options={plain(["Left", "Right", "Both", "Not sure"])} value={intake.side} onPick={value => put("side", value)} /></>}
        {index === 4 && <><h2>How severe are the example symptoms?</h2><Choices options={[
          { id: "mild", label: "Mild", detail: "Most activities are still possible." },
          { id: "moderate", label: "Moderate", detail: "Sport or training is limited." },
          { id: "severe", label: "Severe / not sure", detail: "Significant pain, inability to bear weight, suspected injury requiring assessment." },
        ]} value={intake.severity} onPick={value => put("severity", value)} /></>}
        {index === 5 && <><h2>How long has it been present?</h2><Choices options={DURATIONS} value={intake.duration} onPick={value => put("duration", value)} /></>}
        {index === 6 && <><h2>Review the sample plan</h2><dl className="jr-summary"><dt>Injury</dt><dd>{area?.injuries.find(item => item.id === intake.injury)?.label}</dd><dt>Sport</dt><dd>{intake.sport}</dd><dt>Severity</dt><dd>{intake.severity}</dd><dt>Duration</dt><dd>{durLabel(intake.duration)}</dd><dt>Side</dt><dd>{intake.side}</dd></dl>
          <Notice tone="amber">{PROTOCOL_REVIEW_NOTICE}</Notice>
          <label className="jr-ack"><input type="checkbox" checked={intake.acknowledged} onChange={event => put("acknowledged", event.target.checked)} /> I understand this is an educational demo, and will only enter sample information.</label>
        </>}
        {blocked && <Notice tone="danger">{intake.age === "Under 18" && index === 0 ? "This demo is limited to adult scenarios. Choose an adult sample athlete." : "This scenario requires professional assessment. A plan cannot be created for severe or uncertain injuries."}</Notice>}
        <div className="jr-actions">{index > 0 && <button className="jr-secondary" onClick={() => setIndex(index - 1)} disabled={busy}><ArrowLeft size={16} /> Back</button>}
          <button className="jr-primary" disabled={!valid || blocked || busy} onClick={() => index < steps.length - 1 ? setIndex(index + 1) : onDone(intake)}>{busy ? "Creating…" : index === steps.length - 1 ? "Build sample plan" : "Continue"}<ArrowRight size={17} /></button>
        </div>
      </section>
      <Safety />
    </>
  </div>;
}
type Mutate = (path: string, method: string, body?: unknown) => Promise<boolean>;
type Active = Snapshot & { profile: Profile; program: NonNullable<Snapshot["program"]>; protocol: JeremyProtocol };
type BrowserTool = {
  name: string; title: string; description: string; inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint: boolean; untrustedContentHint: boolean };
  execute: (input: { exerciseIds?: string[] }) => Promise<unknown>;
};
function Daily({ data, phaseIndex, mutate, busy }: { data: Active; phaseIndex: number; mutate: Mutate; busy: boolean }) {
  const [date, setDate] = useState(utcToday);
  const phase = data.protocol.phases[phaseIndex];
  const current = phaseIndex === data.program.phaseIndex;
  const editable = data.isSample && current && date === utcToday();
  const completed = new Set(data.completions.filter(item => item.completedDate === date).map(item => item.exerciseId));
  return <>
    {phaseIndex === 0 && <Context protocol={data.protocol} profile={data.profile} />}
    {!current && <Notice tone="amber" title="Phase preview">Tracking is enabled for the active phase. View the plan for the milestones required to advance.</Notice>}
    <div className="jr-date jr-card"><button className="jr-secondary" disabled={date <= data.profile.startDate} onClick={() => setDate(shiftDate(date, -1))}>← Previous</button><label><span className="jr-muted">{date === utcToday() ? "Today (UTC)" : "Past entry"}</span><input aria-label="Entry date" type="date" min={data.profile.startDate} max={utcToday()} value={date} onChange={e => { if (e.target.value && e.target.value >= data.profile.startDate && e.target.value <= utcToday()) setDate(e.target.value); }} /></label><button className="jr-secondary" disabled={date >= utcToday()} onClick={() => setDate(shiftDate(date, 1))}>Next →</button></div>
    <section className="jr-card">
      <header className="jr-section-header"><div><p className="jr-overline">{date === utcToday() ? "TODAY'S SESSION" : shortDate(date)}</p><h2>{phase.name}</h2><p>{phase.goal}</p></div><b>{phase.exercises.filter(ex => completed.has(ex.id)).length}/{phase.exercises.length}</b></header>
      {phase.note && <Notice tone="amber">{phase.note}</Notice>}
      <div className="jr-exercises">{phase.exercises.map(exercise => {
        const done = completed.has(exercise.id);
        return <div key={exercise.id} className={"jr-exercise" + (done ? " done" : "")}><button aria-label={`${done ? "Unmark" : "Mark complete"} ${exercise.name}`} aria-pressed={done} className="jr-check" disabled={!editable || busy} onClick={() => void mutate("/exercises", "PATCH", { exerciseId: exercise.id, completed: !done, completedDate: date, phaseIndex })}>{done && <Check size={16} />}</button><div><h3>{exercise.name}</h3><p><b>{exercise.dose}</b></p><p>{exercise.cue}</p><Evidence exercise={exercise} /></div></div>;
      })}</div>
      {date !== utcToday() && <p className="jr-muted">Past exercise records are read-only. Check-ins can still be edited.</p>}
    </section>
    <DailyCheckIn key={date} data={data} date={date} mutate={mutate} busy={busy} />
    <Safety />
  </>;
}
function DailyCheckIn({ data, date, mutate, busy }: { data: Active; date: string; mutate: Mutate; busy: boolean }) {
  const existing = data.checkIns.find(item => item.entryDate === date);
  const [pain, setPain] = useState(existing?.pain ?? 3);
  const [swelling, setSwelling] = useState<Swelling>(existing?.swelling ?? "same");
  const [confidence, setConfidence] = useState(existing?.confidence ?? 5);
  const [note, setNote] = useState(existing?.note ?? "");
  const [dirty, setDirty] = useState(!existing);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (await mutate("/check-ins", "POST", { entryDate: date, pain, swelling, confidence, note })) setDirty(false);
  }
  return <form className="jr-card jr-form" onSubmit={save}>
    <h2>How did the sample session feel?</h2>
    <label className="jr-range"><span>Pain <b>{pain}/10</b></span><input aria-label="Pain level" type="range" min={0} max={10} value={pain} disabled={!data.isSample} onChange={e => { setPain(Number(e.target.value)); setDirty(true); }} /></label>
    <label className="jr-field">Swelling<select value={swelling} disabled={!data.isSample} onChange={e => { setSwelling(e.target.value as Swelling); setDirty(true); }}><option value="less">Less</option><option value="same">Same</option><option value="more">More</option></select></label>
    <label className="jr-range"><span>Movement confidence <b>{confidence}/10</b></span><input aria-label="Movement confidence" type="range" min={0} max={10} value={confidence} disabled={!data.isSample} onChange={e => { setConfidence(Number(e.target.value)); setDirty(true); }} /></label>
    <label className="jr-field">Optional fictional note<textarea value={note} maxLength={180} disabled={!data.isSample} placeholder="e.g. today's sample session felt easier" onChange={e => { setNote(e.target.value); setDirty(true); }} /></label>
    <button className="jr-primary" disabled={busy || !data.isSample} type="submit">{busy ? "Saving…" : dirty ? "Save check-in" : "Saved ✓"}</button>
    {(pain >= 7 || swelling === "more") && <Notice tone="danger">This response would block progression and warrant professional guidance.</Notice>}
    {data.evaluation && !dirty && date === utcToday() && <Notice tone={data.evaluation.level === "stop" ? "danger" : "neutral"} title={data.evaluation.label}>{data.evaluation.message}</Notice>}
  </form>;
}
function Plan({ data, mutate, busy, onPhase }: { data: Active; mutate: Mutate; busy: boolean; onPhase: (index: number) => void }) {
  const phaseIndex = data.program.phaseIndex;
  return <>
    <section className="jr-card"><p className="jr-overline">PROTOCOL {data.protocol.version} · DRAFT</p><h2>{data.protocol.title}</h2><p>{data.protocol.summary}</p>{data.protocol.outcome && <p><b>Outcome reference:</b> {data.protocol.outcome}</p>}{data.protocol.rule && <p><b>Draft response rule:</b> {data.protocol.rule}</p>}
    <details><summary>Evidence and research references</summary><p>{PROTOCOL_REVIEW_NOTICE}</p>{Object.entries(EV).map(([key, item]) => <p key={key}><strong>{item.label}</strong>{key === "S" ? " — cited directly in the prototype." : key === "C" ? " — exercise class supported; dose is draft." : " — no source found; illustrative draft."}</p>)}<ul>{data.protocol.sources.map(key => SOURCES[key] && <li key={key}><a target="_blank" rel="noreferrer" href={SOURCES[key].u}>{SOURCES[key].t} ↗</a></li>)}</ul></details></section>
    <Context protocol={data.protocol} profile={data.profile} />
    <section className="jr-card"><label className="jr-field">Injury duration (sample)<select value={data.profile.duration ?? ""} disabled={busy || !data.isSample} onChange={e => { if (e.target.value) void mutate("/profile", "PATCH", { duration: e.target.value }); }}><option value="">Choose duration</option>{DURATIONS.map(value => <option key={value.id} value={value.id}>{value.label}</option>)}</select></label></section>
    {data.protocol.phases.map((phase, index) => {
      const current = index === phaseIndex;
      const completed = index < phaseIndex;
      return <section key={phase.id} className={"jr-card jr-plan-phase" + (current ? " active" : "")}>
        <header className="jr-section-header"><div><p className="jr-overline">PHASE {index + 1} · {completed ? "COMPLETE" : current ? "ACTIVE" : "LOCKED"}</p><h2>{phase.name}</h2><p>{phase.goal}</p></div><span className="jr-muted">{phase.weeks}</span></header>
        <details open={current || undefined}><summary>{phase.exercises.length} exercises</summary><ul>{phase.exercises.map(exercise => <li key={exercise.id}><strong>{exercise.name}</strong> · {exercise.dose}<Evidence exercise={exercise} /></li>)}</ul></details>
        <h3>Milestones</h3><div className="jr-milestones">{phase.exit.map((label, i) => <label key={i}><input type="checkbox" checked={data.milestones.some(item => item.phaseIndex === index && item.milestoneIndex === i && item.completed)} disabled={!current || busy || !data.isSample} onChange={e => void mutate("/milestones", "PATCH", { milestoneIndex: i, completed: e.target.checked, phaseIndex: index })} /><span>{label}</span></label>)}</div>
        {current && index < data.protocol.phases.length - 1 && <><p className="jr-muted">The demo requires every milestone and a qualifying check-in today after starting this phase (pain ≤3, swelling not increased, confidence ≥7).</p><button className="jr-primary" disabled={!data.canAdvance || busy} onClick={async () => { if (await mutate("/advance", "POST", { phaseIndex: index })) onPhase(index + 1); }}>Advance to next phase <ArrowRight size={17} /></button></>}
        {current && index === data.protocol.phases.length - 1 && <Notice tone="amber" title="Final phase">Completing these sample milestones does not establish return-to-sport clearance. A qualified clinician should review actual readiness.</Notice>}
      </section>;
    })}
  </>;
}
function Progress({ data }: { data: Active }) {
  const days = [...new Set([...data.checkIns.map(item => item.entryDate), ...data.completions.map(item => item.completedDate)])].sort((a,b) => b.localeCompare(a));
  const logged = new Set(days);
  let streak = 0;
  let cursor = logged.has(utcToday()) ? utcToday() : shiftDate(utcToday(), -1);
  while (logged.has(cursor)) { streak++; cursor = shiftDate(cursor, -1); }
  const sessionDays = new Set(data.completions.map(item => item.completedDate)).size;
  const recent = data.checkIns.slice(-14);
  const exerciseLookup = new Map(data.protocol.phases.flatMap(phase => phase.exercises).map(exercise => [exercise.id, exercise.name]));
  const weeks = new Map<string, { sessions: number; exercises: number; pain: number; count: number }>();
  for (const date of days) {
    const offset = (new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7;
    const week = shiftDate(date, -offset);
    const row = weeks.get(week) ?? { sessions: 0, exercises: 0, pain: 0, count: 0 };
    const count = data.completions.filter(item => item.completedDate === date).length;
    const check = data.checkIns.find(item => item.entryDate === date);
    if (count) { row.sessions++; row.exercises += count; }
    if (check) { row.pain += check.pain; row.count++; }
    weeks.set(week, row);
  }
  return <>
    <div className="jr-stats"><div><Flame size={19}/><b>{streak}</b><span>Logged-day streak</span></div><div><Clipboard size={19}/><b>{sessionDays}</b><span>Exercise days</span></div><div><TrendingUp size={19}/><b>{data.completions.length}</b><span>Exercises logged</span></div></div>
    <p className="jr-muted">A check-in counts toward the streak, including planned rest days. There is no bonus for extra exercise.</p>
    <section className="jr-card"><h2>Pain trend</h2>{recent.length ? <><div className="jr-trend" role="img" aria-label="Pain scores for recent check-ins">{recent.map(item => <div key={item.entryDate}><b>{item.pain}</b><span style={{ height: Math.max(4, item.pain * 10) + "%" }} /><small>{shortDate(item.entryDate)}</small></div>)}</div><p className="jr-muted">Pain scores from 0–10 · {shortDate(recent[0].entryDate)} – {shortDate(recent[recent.length - 1].entryDate)}</p></> : <p>No check-ins recorded yet.</p>}</section>
    <section className="jr-card"><h2>Weekly summary</h2>{weeks.size ? <div className="jr-week-table"><div><strong>Week of</strong><strong>Days</strong><strong>Exercises</strong><strong>Avg pain</strong></div>{[...weeks.entries()].map(([week, row]) => <div key={week}><span>{shortDate(week)}</span><span>{row.sessions}</span><span>{row.exercises}</span><span>{row.count ? (row.pain / row.count).toFixed(1) + "/10" : "—"}</span></div>)}</div> : <p>Weekly totals appear after your first sample entry.</p>}</section>
    <section className="jr-card"><h2>Saved history</h2>{days.length ? days.map(date => {
      const check = data.checkIns.find(item => item.entryDate === date);
      const rows = data.completions.filter(item => item.completedDate === date);
      return <details key={date}><summary>{shortDate(date)} · {rows.length} exercise{rows.length === 1 ? "" : "s"}{check ? ` · pain ${check.pain}/10` : ""}</summary>{rows.map(item => <p key={item.exerciseId}>✓ {exerciseLookup.get(item.exerciseId) ?? item.exerciseId}</p>)}{check && <p>Swelling: {check.swelling} · Confidence: {check.confidence}/10{check.note && <><br />{check.note}</>}</p>}</details>;
    }) : <p>Nothing logged yet.</p>}</section>
  </>;
}
function Report({ data }: { data: Active }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const phase = data.protocol.phases[data.program.phaseIndex];
  const recent = data.checkIns.slice(-7);
  const text = [
    data.isSample ? "SEONSU — SAMPLE RECOVERY REPORT" : "SEONSU — RECOVERY SUMMARY",
    "Educational prototype · Draft content",
    "",
    `Program: ${data.protocol.title} · Version ${data.protocol.version}`,
    `Activity: ${data.profile.sport} · Side: ${data.profile.side}`,
    `Started: ${data.profile.startDate} · Phase ${data.program.phaseIndex + 1} — ${phase.name}`,
    `Exercise entries: ${data.completions.length}`,
    "", "Current phase milestones",
    ...phase.exit.map((value, i) => `[${data.milestones.some(item => item.phaseIndex === data.program.phaseIndex && item.milestoneIndex === i && item.completed) ? "x" : " "}] ${value}`),
    "", "Recent check-ins",
    ...recent.map(item => `${item.entryDate}: pain ${item.pain}/10, swelling ${item.swelling}, confidence ${item.confidence}/10${item.note ? " — " + item.note : ""}`),
    ...(recent.length ? [] : ["No recorded check-ins."]),
    "", "This summary does not establish a diagnosis, treatment recommendation or clearance for sport.",
  ].join("\n");
  return <section className="jr-card jr-report"><h2>Recovery summary</h2><p>Review, copy, or print the recorded information.</p><pre>{text}</pre><div className="jr-actions"><button className="jr-primary" onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setCopyError(false); } catch { setCopyError(true); } }}>{copied ? "Copied ✓" : "Copy report"}</button><button className="jr-secondary" onClick={() => window.print()}>Print / save PDF</button></div>{copyError && <p role="alert">Clipboard unavailable. Select the report text to copy.</p>}</section>;
}
function isActive(data: Snapshot): data is Active { return Boolean(data.profile && data.program && data.protocol); }
export function JeremyRecoveryApp() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [authError, setAuthError] = useState("");
  const [tab, setTab] = useState("Today");
  const [viewPhase, setViewPhase] = useState<number | null>(null);
  const pending = useRef(false);
  useEffect(() => {
    let cancelled = false;
    const url = new URL(window.location.href);
    const showAuthError = url.searchParams.has("authError");
    if (showAuthError) {
      url.searchParams.delete("authError");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
    request().then(value => { if (!cancelled) setData(value); }).catch(cause => { if (!cancelled) setError(String(cause.message)); }).finally(() => {
      if (!cancelled && showAuthError) setAuthError("Google sign-in could not be completed. Please try again.");
    });
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    const context = (document as Document & { modelContext?: { registerTool: (tool: BrowserTool) => void | Promise<void>; unregisterTool?: (name: string) => void } }).modelContext;
    if (!context) return;
    const tools: BrowserTool[] = [{
      name: "read_recovery_status", title: "Read recovery status",
      description: "Return current recovery phase and recent response from the signed-in or sample record.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true, untrustedContentHint: true },
      execute: async () => {
        const value = await request();
        return isActive(value) ? { phase: value.protocol.phases[value.program.phaseIndex].name, latestResponse: value.checkIns.at(-1) ?? null, isDemo: value.isDemo } : { program: null };
      },
    }, {
      name: "complete_exercises", title: "Complete sample exercises",
      description: "Record specified exercise IDs for the active sample session.",
      inputSchema: { type: "object", properties: { exerciseIds: { type: "array", items: { type: "string" }, minItems: 1 } }, required: ["exerciseIds"], additionalProperties: false },
      annotations: { readOnlyHint: false, untrustedContentHint: false },
      execute: async ({ exerciseIds = [] }) => {
        if (pending.current) throw new Error("A data update is already in progress.");
        pending.current = true;
        setBusy(true);
        try {
          let value = await request();
          if (!isActive(value) || !value.isSample) throw new Error("An active sample plan is required.");
          const phase = value.program.phaseIndex;
          const valid = new Set(value.protocol.phases[phase].exercises.map(exercise => exercise.id));
          if (!exerciseIds.length || exerciseIds.some(id => !valid.has(id))) throw new Error("Choose exercise IDs from the active sample phase.");
          for (const id of new Set(exerciseIds)) {
            value = await request("/exercises", "PATCH", { exerciseId: id, completed: true, completedDate: value.serverTime.slice(0, 10), phaseIndex: phase });
            setData(value);
          }
          return { completed: exerciseIds };
        } finally { pending.current = false; setBusy(false); }
      },
    }];
    for (const tool of tools) Promise.resolve(context.registerTool(tool)).catch(() => {});
    return () => { if (context.unregisterTool) for (const tool of tools) context.unregisterTool(tool.name); };
  }, []);
  const mutate: Mutate = async (path, method, body) => {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true); setError("");
    try { setData(await request(path, method, body)); return true; }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Request failed"); return false; }
    finally { pending.current = false; setBusy(false); }
  };
  async function signOut() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
      if (!response.ok) throw new Error("Could not sign out. Try again.");
      window.location.replace("/dashboard");
    } catch { setError("Could not sign out. Try again."); pending.current = false; setBusy(false); }
  }
  return <div className="jr-app">
    {authError && <div className="jr-shell jr-auth-error jr-error" role="alert">{authError}<button aria-label="Dismiss sign-in error" onClick={() => setAuthError("")}>×</button></div>}
    {!data ? <div className="jr-onboard"><Brand /><Notice title={error ? "Recovery service" : "Connecting to your recovery record…"}>{error ? <><p>{error}</p><button className="jr-secondary" onClick={() => location.reload()}>Try again</button> <GoogleSignIn /></> : "Loading your plan."}</Notice></div> : !isActive(data) ? <>
      {error && <p className="jr-error" role="alert">{error}</p>}
      <Onboarding data={data} busy={busy} signOut={signOut} onDone={input => { void mutate("/onboarding", "POST", input); }} />
    </> : <>
      <header className="jr-header"><div className="jr-shell">
        <div className="jr-topbar"><Brand /><div className="jr-top-actions"><span className="jr-sync"><span /> Synced</span>{data.isSample && <button className="jr-secondary" disabled={busy} onClick={async () => { if (window.confirm("Reset your sample plan and its example records?") && await mutate("/reset", "POST")) { setTab("Today"); setViewPhase(null); } }}>New sample</button>}{data.isDemo ? data.authAvailable && <GoogleSignIn guestHasPlan /> : <button className="jr-secondary" disabled={busy} onClick={signOut}>Sign out</button>}</div></div>
        <div className="jr-header-title"><span>{data.protocol.title} · {data.profile.sport}</span><span className="jr-badge">{data.isSample ? "SAMPLE DATA" : "READ-ONLY"}</span></div>
        <div className="jr-phase-rail" style={{ gridTemplateColumns: `repeat(${data.protocol.phases.length}, minmax(0,1fr))` }}>{data.protocol.phases.map((phase, index) => <button key={phase.id} aria-pressed={(viewPhase ?? data.program.phaseIndex) === index} className={index === data.program.phaseIndex ? "current" : index < data.program.phaseIndex ? "done" : ""} onClick={() => { setTab("Today"); setViewPhase(index); }}><span />{index + 1}. {phase.name}{index > data.program.phaseIndex && <LockKeyhole size={11} />}</button>)}</div>
        <nav className="jr-tabs" aria-label="Recovery sections">{["Today", "Plan", "Progress", "Report"].map(value => <button key={value} aria-current={tab === value ? "page" : undefined} className={tab === value ? "active" : ""} onClick={() => { setTab(value); if (value === "Today") setViewPhase(null); }}>{value}</button>)}</nav>
      </div></header>
      <main className="jr-shell jr-main">
        <Notice tone="amber" title={data.isSample ? "Educational demo · sample information only" : "Educational draft · read-only"}>{PROTOCOL_REVIEW_NOTICE}</Notice>
        {!data.isDemo && <p className="jr-account-name">Signed in as {data.user.displayName}</p>}
        {error && <div className="jr-error" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error">×</button></div>}
        {tab === "Today" && <Daily data={data} phaseIndex={viewPhase ?? data.program.phaseIndex} mutate={mutate} busy={busy} />}
        {tab === "Plan" && <Plan data={data} mutate={mutate} busy={busy} onPhase={index => { setViewPhase(index); }} />}
        {tab === "Progress" && <Progress data={data} />}
        {tab === "Report" && <Report data={data} />}
        <footer className="jr-footer"><ShieldCheck size={16} /> Seonsu · Protocol {data.protocol.version} · Educational prototype</footer>
      </main>
    </>}
  </div>;
}
