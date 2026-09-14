export type Exercise = { id: string; name: string; dose: string; minutes: number; tag: string; detail: string; how: string };
export type ProtocolPhase = { id: string; short: string; title: string; window: string; goal: string; exercises: Exercise[]; milestones: string[] };

export const protocol = {
  id: "lateral-ankle-v1",
  title: "Lateral ankle recovery",
  version: "1.0",
  phases: [
    { id: "settle", short: "Settle", title: "Settle symptoms + restore motion", window: "Days 1–7", goal: "Walk comfortably and restore ankle motion.", exercises: [
      { id: "ankle-pumps", name: "Ankle pumps", dose: "2 × 20", minutes: 3, tag: "Mobility", detail: "Smooth range · elevated if swollen", how: "Move the foot slowly up and down through a comfortable range." },
      { id: "alphabet", name: "Ankle alphabet", dose: "1 round", minutes: 4, tag: "Mobility", detail: "Small letters · move from ankle", how: "Trace the alphabet with your toes while keeping the knee still." },
      { id: "seated-calf", name: "Seated calf raise", dose: "3 × 15", minutes: 5, tag: "Strength", detail: "Pause at the top", how: "Lift the heel, pause, and lower with control." },
    ], milestones: ["Walk without a visible limp", "Swelling is stable or decreasing", "Ankle motion is improving"] },
    { id: "rebuild", short: "Rebuild", title: "Rebuild strength + balance", window: "Weeks 2–3", goal: "Recover the ankle’s force and control.", exercises: [
      { id: "mobility", name: "Knee-to-wall mobility", dose: "3 × 10", minutes: 5, tag: "Mobility", detail: "Heel stays down", how: "Drive the knee toward the wall while keeping the heel planted." },
      { id: "calf", name: "Standing calf raise", dose: "3 × 12", minutes: 6, tag: "Strength", detail: "2 sec up · 2 sec down", how: "Rise through the big toe, pause, then lower slowly." },
      { id: "balance", name: "Single-leg balance", dose: "4 × 30 sec", minutes: 4, tag: "Control", detail: "Barefoot · near support", how: "Stand tall near a counter with the arch active and knee soft." },
      { id: "band", name: "Banded ankle eversion", dose: "3 × 15", minutes: 5, tag: "Strength", detail: "Light band · full control", how: "Turn the forefoot outward without rotating the knee or hip." },
    ], milestones: ["15 controlled single-leg calf raises", "30 sec single-leg balance with minimal sway", "Brisk 10-minute walk without a symptom increase"] },
    { id: "spring", short: "Spring", title: "Restore spring + landing", window: "Weeks 3–5", goal: "Prepare the ankle for running, jumping and landing.", exercises: [
      { id: "pogos", name: "Double-leg pogo hops", dose: "3 × 20", minutes: 5, tag: "Spring", detail: "Quiet contacts · small height", how: "Bounce from the ankles with soft, quiet contacts." },
      { id: "hop-stick", name: "Forward hop + stick", dose: "3 × 6", minutes: 7, tag: "Control", detail: "Hold landing 2 sec", how: "Hop a short distance, land quietly, and own the position." },
      { id: "jump-rope", name: "Easy jump rope", dose: "3 × 45 sec", minutes: 5, tag: "Capacity", detail: "Relaxed rhythm", how: "Use a low, even bounce. Build duration before speed." },
    ], milestones: ["20 pogo hops without pain or apprehension", "Hop-and-stick control looks similar side to side", "No swelling increase the following morning"] },
    { id: "return", short: "Return", title: "Return to basketball", window: "Weeks 4–6+", goal: "Rehearse basketball demands before live play.", exercises: [
      { id: "run-build", name: "Jog → stride build-ups", dose: "6 × 20 m", minutes: 8, tag: "Run", detail: "50% → 80% speed", how: "Increase speed gradually while keeping the stride relaxed." },
      { id: "slides", name: "Defensive slide lengths", dose: "4 × court width", minutes: 7, tag: "Court", detail: "Controlled cuts", how: "Stay low and plant without the ankle collapsing inward." },
      { id: "cut", name: "45° cut progression", dose: "3 × 4 each side", minutes: 8, tag: "Court", detail: "Planned before reactive", how: "Start planned, then add speed before reactive decisions." },
    ], milestones: ["Full-speed planned cuts without hesitation", "Full practice without next-day swelling", "Confidence is at least 8/10"] },
  ] satisfies ProtocolPhase[],
  evidence: [
    { label: "APTA/JOSPT lateral ankle sprain clinical practice guideline", url: "https://www.orthopt.org/uploads/content_files/files/jospt.2021.0302.pdf" },
    { label: "NIAMS sports injury overview", url: "https://www.niams.nih.gov/health-topics/sports-injuries" },
  ],
};
