export type Swelling = "less" | "same" | "more";
export type CheckIn = { entryDate: string; pain: number; swelling: Swelling; confidence: number; note: string; responseLevel: "on-track" | "caution" | "stop" };

export function evaluateResponse(input: Pick<CheckIn, "pain" | "swelling" | "confidence">) {
  if (input.pain >= 7 || input.swelling === "more") return { level: "stop" as const, label: "Pause and get guidance", message: "Your response crossed a safety threshold. Stop today’s progression and consider professional evaluation." };
  if (input.pain >= 4 || input.swelling === "same" || input.confidence <= 4) return { level: "caution" as const, label: "Hold this level", message: "Repeat or reduce today’s dose. Progress only after symptoms settle." };
  return { level: "on-track" as const, label: "On track", message: "Your response is within the current progression rules. Keep the next session at this level." };
}

export function recoveryScore(checkIns: Pick<CheckIn, "pain" | "swelling" | "confidence">[]) {
  if (!checkIns.length) return 50;
  const recent = checkIns.slice(-5);
  const value = recent.reduce((sum, item) => sum + 100 - item.pain * 7 - (item.swelling === "more" ? 22 : item.swelling === "same" ? 8 : 0) + item.confidence * 2, 0) / recent.length;
  return Math.round(Math.min(100, Math.max(0, value)));
}

export function canAdvance(milestones: boolean[], latest?: Pick<CheckIn, "pain" | "swelling" | "confidence">) {
  return milestones.length > 0 && milestones.every(Boolean) && Boolean(latest && latest.pain <= 3 && latest.swelling !== "more" && latest.confidence >= 7);
}
