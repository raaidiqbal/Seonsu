import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "../db";
import { auditEvents, checkIns, exerciseCompletions, milestoneCompletions, recoveryPrograms } from "../db/schema";
import { canAdvance, evaluateResponse, recoveryScore, type CheckIn } from "../lib/domain";
import { AREAS, getProtocol, PROTOCOL_VERSION } from "../lib/jeremy-protocols";
import { googleAuthAvailable, isDemoUser, type ApiUser } from "./auth";
import { ApiProblem } from "./http";

const today = () => new Date().toISOString().slice(0, 10);
type Program = typeof recoveryPrograms.$inferSelect;
type Intake = {
  age: string; sport: string; area: string; injury: string;
  severity: "mild" | "moderate"; duration: string; side: string;
  acknowledged: true;
};

function isSampleProgram(user: ApiUser, program: Program) {
  return isDemoUser(user) || program.sampleData;
}

async function findProgram(user: ApiUser) {
  return getDb().query.recoveryPrograms.findFirst({ where: eq(recoveryPrograms.userId, user.id) });
}

function resolveProtocol(program: Program) {
  const protocol = getProtocol(program.protocolId, program.sport, program.protocolVersion);
  if (!protocol) throw new ApiProblem(409, "This saved protocol version is unavailable.");
  if (!protocol.phases[program.phaseIndex]) throw new ApiProblem(409, "This recovery phase is unavailable.");
  return protocol;
}

function requireDate(date: string, program: Program, currentOnly = false) {
  if (date > today() || date < program.startedAt || (currentOnly && date !== today())) {
    throw new ApiProblem(422, currentOnly ? "Exercises can only be recorded for today (UTC)." : "Choose a date from the program start through today.");
  }
}

async function requireProgram(user: ApiUser) {
  const program = await findProgram(user);
  if (!program) throw new ApiProblem(409, "Create a recovery plan first.");
  if (!isSampleProgram(user, program)) throw new ApiProblem(403, "Historical recovery records are read-only pending clinical review.");
  return program;
}

function requirePhase(program: Program, expected?: number) {
  if (expected !== undefined && expected !== program.phaseIndex) {
    throw new ApiProblem(409, "Your active phase changed. Refresh your plan and try again.");
  }
  return resolveProtocol(program).phases[program.phaseIndex];
}

function profileFrom(program: Program) {
  const legacy = program.protocolId === "lateral-ankle-v1";
  return {
    age: program.age, sport: program.sport, area: program.area ?? (legacy ? "ankle" : null),
    injury: legacy ? "anklesprain" : program.protocolId,
    severity: program.severity, duration: program.duration, startDate: program.startedAt, side: program.side,
  };
}

export async function snapshot(user: ApiUser) {
  const db = getDb();
  const metadata = {
    user: { displayName: user.displayName, email: user.email },
    isDemo: isDemoUser(user), authAvailable: googleAuthAvailable(), serverTime: new Date().toISOString(),
  };
  const program = await findProgram(user);
  if (!program) return { ...metadata, isSample: true, profile: null, program: null, protocol: null, checkIns: [], completions: [], milestones: [], recoveryScore: null, canAdvance: false };
  const protocol = resolveProtocol(program);
  const [responses, completions, milestones] = await Promise.all([
    db.select().from(checkIns).where(eq(checkIns.programId, program.id)).orderBy(asc(checkIns.entryDate)),
    db.select().from(exerciseCompletions).where(eq(exerciseCompletions.programId, program.id)).orderBy(desc(exerciseCompletions.completedDate)),
    db.select().from(milestoneCompletions).where(eq(milestoneCompletions.programId, program.id)),
  ]);
  const normalized = responses.map((row) => ({
    entryDate: row.entryDate, pain: row.pain, swelling: row.swelling as CheckIn["swelling"],
    confidence: row.confidence, note: row.note, responseLevel: row.responseLevel as CheckIn["responseLevel"],
  }));
  const phase = protocol.phases[program.phaseIndex];
  const completedGates = phase.exit.map((_, index) => milestones.some((row) => row.phaseIndex === program.phaseIndex && row.milestoneIndex === index && row.completed));
  const latest = responses.at(-1);
  const fresh = latest?.entryDate === today() && (!program.phaseStartedAt || latest.updatedAt >= program.phaseStartedAt);
  return {
    ...metadata, isSample: isSampleProgram(user, program), profile: profileFrom(program), program, protocol, checkIns: normalized, completions, milestones,
    recoveryScore: normalized.length ? recoveryScore(normalized) : null,
    canAdvance: isSampleProgram(user, program) && program.phaseIndex < protocol.phases.length - 1 && Boolean(fresh) &&
      canAdvance(completedGates, normalized.at(-1)),
  };
}

export async function createRecovery(user: ApiUser, input: Intake) {
  const area = AREAS.find((item) => item.id === input.area);
  const injury = area?.injuries.find((item) => item.id === input.injury);
  const protocol = getProtocol(input.injury, input.sport, PROTOCOL_VERSION);
  if (!injury || !protocol) throw new ApiProblem(422, "Choose an injury from the selected body area.");
  if (input.age === "Under 18") throw new ApiProblem(422, "The demo is intended for adults.");
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  // The user has a unique program. An onboarding retry returns the existing plan.
  await db.insert(recoveryPrograms).values({
    id, userId: user.id, protocolId: protocol.id, protocolVersion: protocol.version,
    injury: injury.label, side: input.side, sport: input.sport, age: input.age,
    area: input.area, severity: input.severity, duration: input.duration, sampleData: true,
    phaseIndex: 0, startedAt: today(), phaseStartedAt: now, createdAt: now, updatedAt: now,
  }).onConflictDoNothing({ target: recoveryPrograms.userId });
  const program = await findProgram(user);
  if (program?.id === id) {
    await db.insert(auditEvents).values({
      programId: id, actorId: user.id, eventType: "program.created",
      metadataJson: JSON.stringify({ protocolId: protocol.id, version: protocol.version }),
    });
  }
  return snapshot(user);
}

export async function saveCheckIn(user: ApiUser, input: { entryDate: string; pain: number; swelling: CheckIn["swelling"]; confidence: number; note: string }) {
  const db = getDb();
  const program = await requireProgram(user);
  requireDate(input.entryDate, program);
  const result = evaluateResponse(input);
  const now = new Date().toISOString();
  await db.batch([
    db.insert(checkIns).values({ ...input, programId: program.id, responseLevel: result.level, createdAt: now, updatedAt: now })
      .onConflictDoUpdate({ target: [checkIns.programId, checkIns.entryDate], set: { pain: input.pain, swelling: input.swelling, confidence: input.confidence, note: input.note, responseLevel: result.level, updatedAt: now } }),
    db.insert(auditEvents).values({ programId: program.id, actorId: user.id, eventType: "check_in.saved", metadataJson: JSON.stringify({ entryDate: input.entryDate, responseLevel: result.level }) }),
  ]);
  return { ...(await snapshot(user)), evaluation: result };
}

export async function setExercise(user: ApiUser, exerciseId: string, completed: boolean, completedDate: string, expectedPhase?: number) {
  const db = getDb();
  const program = await requireProgram(user);
  const phase = requirePhase(program, expectedPhase);
  requireDate(completedDate, program, true);
  if (!phase.exercises.some((item) => item.id === exerciseId)) throw new ApiProblem(409, "Exercise does not belong to the active phase.");
  // Match the phase in the write as well as the read. A stale request does not log against a new phase.
  if (completed) {
    await db.run(sql`INSERT INTO exercise_completions (program_id, exercise_id, completed_date)
      SELECT id, ${exerciseId}, ${completedDate} FROM recovery_programs
      WHERE id = ${program.id} AND user_id = ${user.id} AND phase_index = ${program.phaseIndex}
      ON CONFLICT (program_id, exercise_id, completed_date) DO NOTHING`);
  } else {
    await db.run(sql`DELETE FROM exercise_completions WHERE program_id = ${program.id} AND exercise_id = ${exerciseId}
      AND completed_date = ${completedDate} AND EXISTS (SELECT 1 FROM recovery_programs
        WHERE id = ${program.id} AND phase_index = ${program.phaseIndex})`);
  }
  const latest = await findProgram(user);
  if (latest?.id !== program.id || latest.phaseIndex !== program.phaseIndex) throw new ApiProblem(409, "Your active phase changed. Refresh your plan.");
  await db.insert(auditEvents).values({ programId: program.id, actorId: user.id, eventType: completed ? "exercise.completed" : "exercise.reopened", metadataJson: JSON.stringify({ exerciseId, completedDate }) });
  return snapshot(user);
}

export async function setMilestone(user: ApiUser, milestoneIndex: number, completed: boolean, expectedPhase?: number) {
  const db = getDb();
  const program = await requireProgram(user);
  const phase = requirePhase(program, expectedPhase);
  if (!phase.exit[milestoneIndex]) throw new ApiProblem(409, "Milestone does not belong to the active phase.");
  const now = new Date().toISOString();
  const result = await db.run(sql`INSERT INTO milestone_completions (program_id, phase_index, milestone_index, completed, updated_at)
    SELECT id, phase_index, ${milestoneIndex}, ${Number(completed)}, ${now} FROM recovery_programs
    WHERE id = ${program.id} AND user_id = ${user.id} AND phase_index = ${program.phaseIndex}
    ON CONFLICT (program_id, phase_index, milestone_index) DO UPDATE SET completed = excluded.completed, updated_at = excluded.updated_at`);
  if (!result.meta.changes) throw new ApiProblem(409, "Your active phase changed. Refresh your plan.");
  await db.insert(auditEvents).values({ programId: program.id, actorId: user.id, eventType: "milestone.updated", metadataJson: JSON.stringify({ phaseIndex: program.phaseIndex, milestoneIndex, completed }) });
  return snapshot(user);
}

export async function advancePhase(user: ApiUser, expectedPhase: number) {
  const db = getDb();
  const program = await requireProgram(user);
  const phase = requirePhase(program, expectedPhase);
  const protocol = resolveProtocol(program);
  if (program.phaseIndex >= protocol.phases.length - 1) throw new ApiProblem(409, "Program is already in the final phase.");
  if (!phase.exit.length) throw new ApiProblem(409, "This phase has no progression criteria.");
  const now = new Date().toISOString();
  // Verify every gate and a fresh acceptable response atomically with the phase update.
  const result = await db.run(sql`UPDATE recovery_programs SET phase_index = phase_index + 1, phase_started_at = ${now}, updated_at = ${now}
    WHERE id = ${program.id} AND user_id = ${user.id} AND phase_index = ${expectedPhase}
    AND (SELECT COUNT(*) FROM milestone_completions WHERE program_id = ${program.id}
      AND phase_index = ${expectedPhase} AND completed = 1 AND milestone_index >= 0 AND milestone_index < ${phase.exit.length}) = ${phase.exit.length}
    AND EXISTS (SELECT 1 FROM check_ins WHERE program_id = ${program.id} AND entry_date = ${today()}
      AND pain <= 3 AND swelling != 'more' AND confidence >= 7 AND updated_at >= COALESCE(recovery_programs.phase_started_at, ''))`);
  if (!result.meta.changes) throw new ApiProblem(409, "Progression gate is not satisfied. Complete the milestones and record a qualifying response today.");
  await db.insert(auditEvents).values({ programId: program.id, actorId: user.id, eventType: "phase.advanced", metadataJson: JSON.stringify({ from: expectedPhase, to: expectedPhase + 1 }) });
  return snapshot(user);
}

export async function updateDuration(user: ApiUser, duration: string) {
  const program = await requireProgram(user);
  await getDb().update(recoveryPrograms).set({ duration, updatedAt: new Date().toISOString() }).where(and(eq(recoveryPrograms.id, program.id), eq(recoveryPrograms.userId, user.id)));
  return snapshot(user);
}

export async function resetDemo(user: ApiUser) {
  const program = await findProgram(user);
  if (!program) return snapshot(user);
  if (!isSampleProgram(user, program)) throw new ApiProblem(403, "Historical recovery records cannot be reset.");
  await getDb().delete(recoveryPrograms).where(and(eq(recoveryPrograms.id, program.id), eq(recoveryPrograms.userId, user.id)));
  return snapshot(user);
}
