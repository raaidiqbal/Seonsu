import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "../db";
import { auditEvents, checkIns, exerciseCompletions, milestoneCompletions, recoveryPrograms, users } from "../db/schema";
import { canAdvance, evaluateResponse, recoveryScore, type CheckIn } from "../lib/domain";
import { protocol } from "../lib/protocol";
import type { ApiUser } from "./auth";

const day = (offset = 0) => { const date = new Date(); date.setUTCDate(date.getUTCDate() + offset); return date.toISOString().slice(0, 10); };

export async function getOrCreateRecovery(user: ApiUser) {
  const db = getDb();
  await db.insert(users).values({ id: user.id, email: user.email, displayName: user.displayName }).onConflictDoUpdate({ target: users.id, set: { email: user.email, displayName: user.displayName, updatedAt: new Date().toISOString() } });
  let program = await db.query.recoveryPrograms.findFirst({ where: eq(recoveryPrograms.userId, user.id) });
  if (!program) {
    const programId = crypto.randomUUID();
    await db.insert(recoveryPrograms).values({ id: programId, userId: user.id, protocolId: protocol.id, protocolVersion: protocol.version, injury: "Lateral ankle sprain", side: "Right", sport: "Basketball", phaseIndex: 1, startedAt: day(-8) });
    const seeds = [
      { entryDate: day(-7), pain: 4, swelling: "same", confidence: 4, note: "Walking is easier." },
      { entryDate: day(-5), pain: 3, swelling: "less", confidence: 5, note: "Stairs felt steadier." },
      { entryDate: day(-3), pain: 3, swelling: "less", confidence: 6, note: "No next-morning increase." },
      { entryDate: day(-1), pain: 2, swelling: "less", confidence: 7, note: "Brisk walk felt good." },
    ] as const;
    await db.insert(checkIns).values(seeds.map((seed) => ({ ...seed, programId, responseLevel: evaluateResponse(seed).level })));
    await db.insert(exerciseCompletions).values({ programId, exerciseId: "mobility", completedDate: day() });
    await db.insert(milestoneCompletions).values({ programId, phaseIndex: 1, milestoneIndex: 0, completed: true });
    await db.insert(auditEvents).values({ programId, actorId: user.id, eventType: "program.created", metadataJson: JSON.stringify({ protocolId: protocol.id, version: protocol.version }) });
    program = await db.query.recoveryPrograms.findFirst({ where: eq(recoveryPrograms.userId, user.id) });
  }
  if (!program) throw new Error("Recovery program could not be initialized");
  return program;
}

export async function snapshot(user: ApiUser) {
  const db = getDb();
  const program = await getOrCreateRecovery(user);
  const [responses, completions, milestones] = await Promise.all([
    db.select().from(checkIns).where(eq(checkIns.programId, program.id)).orderBy(asc(checkIns.entryDate)),
    db.select().from(exerciseCompletions).where(eq(exerciseCompletions.programId, program.id)).orderBy(desc(exerciseCompletions.completedDate)),
    db.select().from(milestoneCompletions).where(eq(milestoneCompletions.programId, program.id)),
  ]);
  const normalized = responses.map((row) => ({ entryDate: row.entryDate, pain: row.pain, swelling: row.swelling as CheckIn["swelling"], confidence: row.confidence, note: row.note, responseLevel: row.responseLevel as CheckIn["responseLevel"] }));
  return { user: { displayName: user.displayName, email: user.email }, program, protocol, checkIns: normalized, completions, milestones, recoveryScore: recoveryScore(normalized), serverTime: new Date().toISOString() };
}

export async function saveCheckIn(user: ApiUser, input: { entryDate: string; pain: number; swelling: CheckIn["swelling"]; confidence: number; note: string }) {
  const db = getDb(); const program = await getOrCreateRecovery(user); const result = evaluateResponse(input); const now = new Date().toISOString();
  await db.insert(checkIns).values({ ...input, programId: program.id, responseLevel: result.level }).onConflictDoUpdate({ target: [checkIns.programId, checkIns.entryDate], set: { pain: input.pain, swelling: input.swelling, confidence: input.confidence, note: input.note, responseLevel: result.level, updatedAt: now } });
  await db.insert(auditEvents).values({ programId: program.id, actorId: user.id, eventType: "check_in.saved", metadataJson: JSON.stringify({ entryDate: input.entryDate, responseLevel: result.level }) });
  return { ...(await snapshot(user)), evaluation: result };
}

export async function setExercise(user: ApiUser, exerciseId: string, completed: boolean, completedDate: string) {
  const db = getDb(); const program = await getOrCreateRecovery(user); const phase = protocol.phases[program.phaseIndex];
  if (!phase.exercises.some((item) => item.id === exerciseId)) throw new Error("Exercise does not belong to the active phase");
  if (completed) await db.insert(exerciseCompletions).values({ programId: program.id, exerciseId, completedDate }).onConflictDoNothing();
  else await db.delete(exerciseCompletions).where(and(eq(exerciseCompletions.programId, program.id), eq(exerciseCompletions.exerciseId, exerciseId), eq(exerciseCompletions.completedDate, completedDate)));
  await db.insert(auditEvents).values({ programId: program.id, actorId: user.id, eventType: completed ? "exercise.completed" : "exercise.reopened", metadataJson: JSON.stringify({ exerciseId, completedDate }) });
  return snapshot(user);
}

export async function setMilestone(user: ApiUser, milestoneIndex: number, completed: boolean) {
  const db = getDb(); const program = await getOrCreateRecovery(user); const phase = protocol.phases[program.phaseIndex];
  if (!phase.milestones[milestoneIndex]) throw new Error("Milestone does not belong to the active phase");
  await db.insert(milestoneCompletions).values({ programId: program.id, phaseIndex: program.phaseIndex, milestoneIndex, completed }).onConflictDoUpdate({ target: [milestoneCompletions.programId, milestoneCompletions.phaseIndex, milestoneCompletions.milestoneIndex], set: { completed, updatedAt: new Date().toISOString() } });
  await db.insert(auditEvents).values({ programId: program.id, actorId: user.id, eventType: "milestone.updated", metadataJson: JSON.stringify({ phaseIndex: program.phaseIndex, milestoneIndex, completed }) });
  return snapshot(user);
}

export async function advancePhase(user: ApiUser) {
  const db = getDb(); const current = await snapshot(user); const { program } = current;
  if (program.phaseIndex >= protocol.phases.length - 1) throw new Error("Program is already in the final phase");
  const checks = protocol.phases[program.phaseIndex].milestones.map((_, index) => current.milestones.some((row) => row.phaseIndex === program.phaseIndex && row.milestoneIndex === index && row.completed));
  const latest = current.checkIns.at(-1);
  if (!canAdvance(checks, latest)) throw new Error("Progression gate is not satisfied");
  await db.update(recoveryPrograms).set({ phaseIndex: program.phaseIndex + 1, updatedAt: new Date().toISOString() }).where(eq(recoveryPrograms.id, program.id));
  await db.insert(auditEvents).values({ programId: program.id, actorId: user.id, eventType: "phase.advanced", metadataJson: JSON.stringify({ from: program.phaseIndex, to: program.phaseIndex + 1 }) });
  return snapshot(user);
}
