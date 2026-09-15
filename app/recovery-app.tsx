"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, ChevronRight, Clipboard, Cloud, Database, HeartPulse, LoaderCircle, LockKeyhole, LogOut, ShieldCheck, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import type { CheckIn, Swelling } from "@/lib/domain";
import type { ProtocolPhase } from "@/lib/protocol";

type Snapshot = {
  user: { displayName: string; email: string };
  program: { id: string; injury: string; side: string; sport: string; phaseIndex: number; startedAt: string; protocolVersion: string };
  protocol: { id: string; title: string; version: string; phases: ProtocolPhase[]; evidence: { label: string; url: string }[] };
  checkIns: CheckIn[];
  completions: { exerciseId: string; completedDate: string }[];
  milestones: { phaseIndex: number; milestoneIndex: number; completed: boolean }[];
  recoveryScore: number;
  serverTime: string;
  evaluation?: { level: string; label: string; message: string };
};

type WebMcpTool = { name: string; title: string; description: string; inputSchema: Record<string, unknown>; annotations: Record<string, boolean>; execute: (input: { exerciseIds?: string[] }) => Promise<unknown> };
type WebMcpContext = { registerTool: (tool: WebMcpTool) => Promise<void> | void };

const today = () => new Date().toISOString().slice(0, 10);

async function requestSnapshot(path: string, init?: RequestInit): Promise<Snapshot> {
  const response = await fetch(path, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const payload = await response.json().catch(() => ({})) as Snapshot & { error?: string };
  if (response.status === 401) throw new AuthRequiredError();
  if (!response.ok) throw new Error(payload.error ?? "The recovery service is unavailable.");
  return payload;
}

class AuthRequiredError extends Error {}

export function RecoveryApp() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [error, setError] = useState("");
  const [authRequired, setAuthRequired] = useState(false);
  const [busy, setBusy] = useState("");
  const [pain, setPain] = useState(2);
  const [confidence, setConfidence] = useState(7);
  const [swelling, setSwelling] = useState<Swelling>("less");
  const [note, setNote] = useState("");

  useEffect(() => { requestSnapshot("/api/v1/recovery").then(setData).catch((cause: Error) => cause instanceof AuthRequiredError ? setAuthRequired(true) : setError(cause.message)); }, []);
  useEffect(() => {
    const context = (document as Document & { modelContext?: WebMcpContext }).modelContext;
    if (!context) return;
    Promise.resolve(context.registerTool({ name: "read_recovery_status", title: "Read recovery status", description: "Read the signed-in athlete's current phase, recovery score, and latest response.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true, untrustedContentHint: false }, execute: async () => { const current = await requestSnapshot("/api/v1/recovery"); return { phase: current.protocol.phases[current.program.phaseIndex].title, recoveryScore: current.recoveryScore, latestResponse: current.checkIns.at(-1) ?? null }; } })).catch(() => {});
    Promise.resolve(context.registerTool({ name: "complete_exercises", title: "Complete exercises", description: "Mark exercise IDs complete for today's signed-in recovery session.", inputSchema: { type: "object", properties: { exerciseIds: { type: "array", items: { type: "string" }, minItems: 1 } }, required: ["exerciseIds"], additionalProperties: false }, annotations: { readOnlyHint: false, untrustedContentHint: false }, execute: async ({ exerciseIds = [] }) => { let current: Snapshot | null = null; for (const exerciseId of exerciseIds) current = await requestSnapshot("/api/v1/recovery/exercises", { method: "PATCH", body: JSON.stringify({ exerciseId, completed: true, completedDate: today() }) }); if (current) setData(current); return { completed: exerciseIds }; } })).catch(() => {});
  }, []);
  const phase = data?.protocol.phases[data.program.phaseIndex];
  const done = useMemo(() => new Set(data?.completions.filter((item) => item.completedDate === today()).map((item) => item.exerciseId) ?? []), [data]);
  const checks = phase?.milestones.map((_, index) => data?.milestones.some((item) => item.phaseIndex === data.program.phaseIndex && item.milestoneIndex === index && item.completed) ?? false) ?? [];
  const latest = data?.checkIns.at(-1);
  const gatePassed = checks.length > 0 && checks.every(Boolean) && Boolean(latest && latest.pain <= 3 && latest.swelling !== "more" && latest.confidence >= 7);

  async function mutate(key: string, path: string, init: RequestInit, success: string) {
    setBusy(key);
    try { const next = await requestSnapshot(path, init); setData(next); toast.success(success); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Request failed"); }
    finally { setBusy(""); }
  }

  if (authRequired) return <SignIn />;
  if (error) return <main className="center-state"><div><ShieldCheck /><h1>Recovery service unavailable</h1><p>{error}</p><Button onClick={() => location.reload()}>Try again</Button></div></main>;
  if (!data || !phase) return <main className="center-state"><LoaderCircle className="spin" /><p>Connecting to your recovery record…</p></main>;

  const totalMinutes = phase.exercises.reduce((sum, item) => sum + item.minutes, 0);
  const displayName = data.user.displayName.includes("@") ? data.user.displayName.split("@")[0] : data.user.displayName;

  return <div className="site-frame">
    <header className="topbar"><div className="shell topbar-inner"><div className="brand"><span className="brand-mark">선</span><span><b>SEONSU</b><small>RETURN WITH PROOF</small></span></div><div className="identity"><Cloud size={15}/><span>Synced</span><b>{displayName.slice(0, 2).toUpperCase()}</b><button type="button" aria-label="Sign out" title="Sign out" onClick={() => fetch("/api/auth/logout", { method: "POST" }).finally(() => location.reload())}><LogOut size={15}/></button></div></div></header>
    <div className="phasebar"><div className="shell phases">{data.protocol.phases.map((item, index) => <div key={item.id} className={`phase-chip ${index < data.program.phaseIndex ? "complete" : index === data.program.phaseIndex ? "active" : "locked"}`}><span>0{index + 1}</span><b>{item.short}</b>{index < data.program.phaseIndex ? <Check size={15}/> : index > data.program.phaseIndex ? <LockKeyhole size={13}/> : null}</div>)}</div></div>
    <Tabs defaultValue="today" className="shell app-shell">
      <TabsList className="main-tabs"><TabsTrigger value="today">Today</TabsTrigger><TabsTrigger value="protocol">Protocol</TabsTrigger><TabsTrigger value="progress">Progress</TabsTrigger><TabsTrigger value="report">Report</TabsTrigger></TabsList>
      <TabsContent value="today"><div className="dashboard"><section><div className="hero-row"><div><p className="eyebrow">PHASE {data.program.phaseIndex + 1} OF {data.protocol.phases.length} · {data.program.sport.toUpperCase()}</p><h1>Build an ankle<br/>you can trust.</h1><p className="lede">{phase.goal} Finish the work, then log how the ankle responds.</p></div><div className="session-count"><small>SESSION</small><strong>{done.size}/{phase.exercises.length}</strong></div></div>
        <section className="workout-card"><div className="card-head"><div><h2>Today’s session</h2><p>About {totalMinutes} minutes</p></div><div className="progress-block"><Progress value={done.size / phase.exercises.length * 100}/><b>{Math.round(done.size / phase.exercises.length * 100)}%</b></div></div>{phase.exercises.map((exercise, index) => <div className={`exercise-row ${done.has(exercise.id) ? "done" : ""}`} key={exercise.id}><span className="ordinal">0{index + 1}</span><Checkbox aria-label={`Mark ${exercise.name} complete`} checked={done.has(exercise.id)} disabled={busy === exercise.id} onCheckedChange={(checked) => mutate(exercise.id, "/api/v1/recovery/exercises", { method: "PATCH", body: JSON.stringify({ exerciseId: exercise.id, completed: checked === true, completedDate: today() }) }, checked ? "Exercise completed" : "Exercise reopened")}/><div><div className="exercise-title">{exercise.name}<span>{exercise.tag}</span></div><p><b>{exercise.dose}</b> · {exercise.detail}</p></div><Dialog><DialogTrigger asChild><Button variant="outline" size="icon" aria-label={`View ${exercise.name} instructions`}><ArrowUpRight size={16}/></Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>{exercise.name}</DialogTitle><DialogDescription>{exercise.tag} · {exercise.dose}</DialogDescription></DialogHeader><p>{exercise.how}</p><div className="danger-note">Use a comfortable range. Stop for sharp pain, instability, numbness, or rapidly worsening symptoms.</div></DialogContent></Dialog></div>)}</section></section>
        <aside className="right-column"><section className="signal-card"><div className="signal-head"><span>RECOVERY SIGNAL</span><TrendingUp size={20}/></div><div className="score"><strong>{data.recoveryScore}</strong><span>{data.recoveryScore >= 75 ? "ON TRACK" : "HOLD"}</span></div><p>{data.recoveryScore >= 75 ? "Trending in the right direction" : "Keep watching the response"}</p><MiniChart values={data.checkIns.map((item) => item.pain)}/><div className="cloud-proof"><Database size={15}/><span>Backed by durable cloud history</span></div></section>
        <section className="response-card"><h2><HeartPulse size={19}/> How did it respond?</h2><Metric label="Pain during session" value={pain} suffix="/10"><Slider value={[pain]} min={0} max={10} step={1} onValueChange={([value]) => setPain(value)}/></Metric><div className="field"><label>Swelling since yesterday</label><div className="segments">{(["less", "same", "more"] as const).map((value) => <button type="button" className={swelling === value ? "active" : ""} onClick={() => setSwelling(value)} key={value}>{value}</button>)}</div></div><Metric label="Movement confidence" value={confidence} suffix="/10"><Slider value={[confidence]} min={0} max={10} step={1} onValueChange={([value]) => setConfidence(value)}/></Metric><textarea value={note} maxLength={180} onChange={(event) => setNote(event.target.value)} placeholder="Optional note"/><Button disabled={busy === "checkin"} onClick={() => mutate("checkin", "/api/v1/recovery/check-ins", { method: "POST", body: JSON.stringify({ entryDate: today(), pain, swelling, confidence, note }) }, "Today’s response is securely saved")}>{busy === "checkin" ? <LoaderCircle className="spin"/> : null} Save today’s response <ChevronRight/></Button>{data.evaluation ? <div className={`evaluation ${data.evaluation.level}`}><b>{data.evaluation.label}.</b> {data.evaluation.message}</div> : null}</section>
        <p className="safety-line"><b>Stop and get care</b> for inability to bear weight, new numbness, major swelling or deformity, or symptoms that are rapidly worsening.</p></aside></div></TabsContent>
      <TabsContent value="protocol"><PageHead eyebrow={`PROTOCOL ${data.protocol.version}`} title={<>A path with gates,<br/>not guesses.</>} copy="The protocol is stable. Your response and objective milestones decide when you move forward."/><div className="protocol-list">{data.protocol.phases.map((item, index) => <section key={item.id} className={`protocol-card ${index === data.program.phaseIndex ? "current" : ""}`}><div className="protocol-summary"><span>PHASE 0{index + 1}</span><div><h3>{item.title}</h3><p>{item.window} · {item.goal}</p></div><b>{index < data.program.phaseIndex ? "Complete" : index === data.program.phaseIndex ? "Current" : "Locked"}</b></div>{index === data.program.phaseIndex ? <div className="gate"><p className="eyebrow">PROGRESSION GATE</p>{item.milestones.map((label, milestoneIndex) => <label key={label}><Checkbox checked={checks[milestoneIndex]} disabled={busy === `milestone-${milestoneIndex}`} onCheckedChange={(checked) => mutate(`milestone-${milestoneIndex}`, "/api/v1/recovery/milestones", { method: "PATCH", body: JSON.stringify({ milestoneIndex, completed: checked === true }) }, "Milestone updated")}/><span>{label}</span></label>)}<div className="gate-note">{gatePassed ? "Gate passed. Your latest response meets the symptom and confidence rules." : "Complete every milestone and log pain ≤3, no increased swelling, and confidence ≥7."}</div>{index < data.protocol.phases.length - 1 ? <Button disabled={!gatePassed || busy === "advance"} onClick={() => mutate("advance", "/api/v1/recovery/advance", { method: "POST", body: "{}" }, `Advanced to ${data.protocol.phases[index + 1].short}`)}>{gatePassed ? `Advance to ${data.protocol.phases[index + 1].short}` : "Progression locked"}</Button> : null}</div> : null}</section>)}</div><section className="evidence-card"><p className="eyebrow">EVIDENCE LAYER</p><h2>Why this protocol exists</h2><p>Published guidance is translated into a versioned, inspectable protocol. Exercise choices still require clinical review before real-world release.</p>{data.protocol.evidence.map((item) => <a href={item.url} key={item.url} target="_blank" rel="noreferrer"><span>{item.label}</span><ArrowUpRight size={16}/></a>)}</section></TabsContent>
      <TabsContent value="progress"><PageHead eyebrow="YOUR SIGNALS" title="Progress you can see." copy="Symptoms, adherence, and confidence become one readable recovery story."/><div className="stats"><Stat label="Recovery signal" value={String(data.recoveryScore)}/><Stat label="Sessions logged" value={String(new Set(data.completions.map((item) => item.completedDate)).size)}/><Stat label="Average pain" value={`${(data.checkIns.reduce((sum, item) => sum + item.pain, 0) / Math.max(1, data.checkIns.length)).toFixed(1)}/10`}/></div><section className="history-card"><p className="eyebrow">RECENT HISTORY</p>{[...data.checkIns].reverse().map((item) => <div className="history-row" key={item.entryDate}><b>{new Date(`${item.entryDate}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</b><span>{item.note || "Response logged"}<small>Swelling {item.swelling} · confidence {item.confidence}/10</small></span><strong>{item.pain}/10 pain</strong></div>)}</section></TabsContent>
      <TabsContent value="report"><PageHead eyebrow="SHAREABLE SUMMARY" title={<>Bring context<br/>to the conversation.</>} copy="A concise recovery history for a physical therapist, physician, athletic trainer, or coach."/><div className="report-layout"><article className="report-sheet"><div className="report-brand"><b>선수 SEONSU</b><span>RECOVERY SUMMARY</span></div><div className="report-grid"><ReportDatum label="Athlete" value={`${displayName} · ${data.program.sport}`}/><ReportDatum label="Program" value={data.protocol.title}/><ReportDatum label="Current phase" value={`${data.program.phaseIndex + 1} · ${phase.short}`}/><ReportDatum label="Recovery signal" value={`${data.recoveryScore}/100`}/></div><ReportSection title="Current objective" value={phase.goal}/><ReportSection title="Latest response" value={latest ? `${latest.entryDate} · pain ${latest.pain}/10 · swelling ${latest.swelling} · confidence ${latest.confidence}/10` : "No response logged."}/><ReportSection title="Data provenance" value={`Authenticated athlete entry · Protocol ${data.program.protocolVersion} · Server record ${data.program.id.slice(0, 8)}`}/><ReportSection title="Important note" value="This is an athlete-entered wellness summary, not a medical record, diagnosis, or clearance for sport."/></article><aside className="report-actions"><Clipboard/><h2>Ready to share</h2><p>Copy a clean summary for an appointment or print it as a PDF.</p><Button onClick={() => navigator.clipboard.writeText(`SEONSU RECOVERY SUMMARY\nAthlete: ${displayName}\nProgram: ${data.protocol.title}\nPhase: ${phase.title}\nRecovery signal: ${data.recoveryScore}/100\nLatest pain: ${latest?.pain ?? "—"}/10`).then(() => toast.success("Summary copied"))}>Copy summary</Button><Button variant="outline" onClick={() => print()}>Print / save PDF</Button></aside></div></TabsContent>
    </Tabs>
    <footer><div className="shell"><span>Seonsu prototype · Protocol {data.protocol.version}</span><span>Educational recovery guidance—not diagnosis or medical care.</span></div></footer><Toaster richColors position="bottom-right"/>
  </div>;
}

function SignIn() {
  const authError = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("authError");
  return <main className="auth-page"><section className="auth-card"><div className="brand auth-brand"><span className="brand-mark">선</span><span><b>SEONSU</b><small>RETURN WITH PROOF</small></span></div><p className="eyebrow">YOUR RECOVERY. YOUR RECORD.</p><h1>Return with proof.</h1><p>Sign in to keep your plan, exercise history, and recovery signals private and available on every device.</p>{authError ? <div className="auth-error">{authError}</div> : null}<a className="google-button" href="/api/auth/google"><GoogleMark/>Continue with Google</a><small>Secure authentication · Seven-day sessions · You can sign out anytime</small></section><aside className="auth-proof"><ShieldCheck/><p>Each athlete gets an isolated recovery record. Google shares your name and email only—Seonsu never receives your password.</p></aside></main>;
}

function GoogleMark() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.6h3.3c1.9-1.8 2.9-4.4 2.9-7.5Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.3l-3.3-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3v2.7A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 14a6 6 0 0 1 0-4V7.3H3A10 10 0 0 0 3 16.7L6.4 14Z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.8A9.7 9.7 0 0 0 3 7.3L6.4 10c.8-2.3 3-4.1 5.6-4.1Z"/></svg>; }

function Metric({ label, value, suffix, children }: { label: string; value: number; suffix: string; children: React.ReactNode }) { return <div className="metric"><div><label>{label}</label><output>{value}<small>{suffix}</small></output></div>{children}</div>; }
function PageHead({ eyebrow, title, copy }: { eyebrow: string; title: React.ReactNode; copy: string }) { return <div className="page-head"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{copy}</p></div>; }
function Stat({ label, value }: { label: string; value: string }) { return <div className="stat"><span>{label}</span><strong>{value}</strong></div>; }
function ReportDatum({ label, value }: { label: string; value: string }) { return <div><small>{label}</small><b>{value}</b></div>; }
function ReportSection({ title, value }: { title: string; value: string }) { return <section><h3>{title}</h3><p>{value}</p></section>; }
function MiniChart({ values }: { values: number[] }) { const recent = values.slice(-7); const points = recent.map((value, index) => `${index * (280 / Math.max(1, recent.length - 1))},${12 + value * 6}`).join(" "); return <svg className="mini-chart" viewBox="0 0 280 80" role="img" aria-label="Recent pain trend"><polyline points={points}/></svg>; }
