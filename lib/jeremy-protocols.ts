import { protocol as legacyProtocol } from "./protocol.ts";

// Version 2.0 is transcribed from Jeremy's supplied Seonsu prototype.
// Keep the original doses, exercise IDs and evidence classifications stable.
// All versions are educational drafts awaiting independent clinical review.
export const PROTOCOL_VERSION = "2.0";
export const LEGACY_PROTOCOL_VERSION = "1.0";
export const PROTOCOL_REVIEW_NOTICE = "These are educational draft plans. Exercise source labels reflect the draft author's research classifications, not independent verification or clinical approval. A qualified clinician should confirm eligibility, exercise doses, progression and return-to-sport decisions.";

export type EvidenceLevel = "S" | "C" | "U";
export type Sport = typeof SPORTS[number];
export type Age = typeof AGES[number];
export type Duration = typeof DURATIONS[number]["id"];
export type InjuryId = keyof typeof TEMPLATES;
export type SourceId = keyof typeof SOURCES;

export type DurationNotice = { tone: "green" | "amber" | "red"; text: string };

export interface JeremyExercise {
  id: string;
  name: string;
  dose: string;
  cue: string;
  ev?: EvidenceLevel;
  src?: string;
}

interface PhaseTemplate {
  name: string;
  goal: string;
  weeks: string;
  note?: string;
  gate?: boolean;
  exercises: JeremyExercise[];
  exit: string[];
}

export interface JeremyPhase extends PhaseTemplate {
  id: string;
}

interface ProtocolTemplate {
  title: string;
  summary: string;
  sources: SourceId[];
  outcome?: string;
  rule?: string;
  screen?: string;
  phases: PhaseTemplate[];
}

export interface JeremyProtocol extends Omit<ProtocolTemplate, "phases"> {
  id: string;
  version: string;
  reviewStatus: "draft";
  phases: JeremyPhase[];
}

export const SPORTS = [
  "Basketball", "Soccer", "Running", "Volleyball", "Tennis",
  "Weightlifting", "Climbing", "Archery", "General fitness",
] as const;

export const AGES = ["Under 18", "18–24", "25–34", "35–44", "45–54", "55+"] as const;

export const DURATIONS = [
  { id: "lt1w", label: "Less than 1 week" },
  { id: "1-2w", label: "1–2 weeks" },
  { id: "2-6w", label: "2–6 weeks" },
  { id: "6-12w", label: "6–12 weeks" },
  { id: "3-6m", label: "3–6 months" },
  { id: "6m+", label: "Over 6 months" },
] as const;
export const durLabel = (id: string | null | undefined): string | null => DURATIONS.find((duration) => duration.id === id)?.label ?? null;

const ACUTE_TYPE = ["anklesprain", "wristsprain", "thumbsprain", "hiptight"];

// What the "how long have you had it" answer changes: a context note, never a new plan
export function durationNote(profile: { injury: string; duration?: string | null }): DurationNotice | null {
  const d = profile.duration;
  if (!d) return null;
  const inj = profile.injury;
  const acute = ACUTE_TYPE.includes(inj);
  const long = d === "6-12w" || d === "3-6m" || d === "6m+";
  if (d === "lt1w") {
    return acute
      ? { tone: "amber", text: "This is a fresh injury, so the first phase matters most. Do not skip protection or start later phases early. If you cannot put weight on it, the joint looks out of shape, or swelling keeps growing, see a clinician." }
      : { tone: "green", text: "This looks like a recent flare. Start at Phase 1 and let pain settle before adding load." };
  }
  if (long && acute) {
    return { tone: "red", text: "Pain from a sprain or strain that is still there after 6 weeks or more is not the usual course, and a missed injury is possible. Get it examined by a clinician. This app is general wellness guidance and cannot tell the difference." };
  }
  if (long && inj === "patellar") {
    return { tone: "green", text: "Long-standing tendon pain is the case this plan is built for. Published programs run 12 weeks or more, so expect progress over months, not days." };
  }
  if (long && inj === "cuff") {
    return { tone: "amber", text: "Shoulder pain for 6+ weeks usually deserves an exam. Trials of exercise for this ran 5–12 weeks. Night pain, weakness or a shoulder that will not lift are reasons to see a clinician." };
  }
  if (long && inj === "kneegen") {
    return { tone: "green", text: "Knee pain that lingers after PT is common. Expect this plan to need several weeks, and tell your PT if it is not improving." };
  }
  return { tone: "green", text: "You have had this for " + (durLabel(d) || "a while").toLowerCase() + ". Start at Phase 1 and move up only when the milestones are checked." };
}

export const AREAS = [
  {
    id: "knee", label: "Knee",
    injuries: [
      { id: "patellar", label: "Patellar tendinitis (jumper's knee)" },
      { id: "kneegen", label: "General knee pain after PT discharge" },
    ],
  },
  {
    id: "ankle", label: "Ankle",
    injuries: [{ id: "anklesprain", label: "Ankle sprain (rolled ankle)" }],
  },
  {
    id: "wrist", label: "Wrist & hand",
    injuries: [
      { id: "wristsprain", label: "Wrist sprain" },
      { id: "thumbsprain", label: "Thumb sprain" },
    ],
  },
  {
    id: "hip", label: "Hip",
    injuries: [{ id: "hiptight", label: "Tight hips / mild flexor strain" }],
  },
  {
    id: "shoulder", label: "Shoulder",
    injuries: [{ id: "cuff", label: "Rotator cuff irritation" }],
  },
] as const;

// Sport-specific bridge drills for the final phase
const BRIDGE: Record<Sport, readonly string[]> = {
  Basketball: ["Jump-and-stick landings (both legs, then single leg)", "Defensive slide lengths at 50% → 80%", "Form shooting → live 1-on-0 moves"],
  Soccer: ["Straight-line jogging → striding", "Figure-8 dribbling at half speed", "Cutting drills: 45° cuts before 90° cuts"],
  Running: ["Walk-jog intervals (1:1 min) → continuous 10 min", "Strides at 70% on flat ground", "Add hills and speed only after pain-free flats"],
  Volleyball: ["Approach footwork without jumping", "Block jumps from standing, land quiet", "Controlled hitting lines before live play"],
  Tennis: ["Shadow swings and split-steps", "Mini-court rallies before baseline play", "Serve at 50% → 80% pace"],
  Weightlifting: ["Rebuild pattern with empty bar / light DB", "Add load 10–15% per pain-free week", "Leave 2–3 reps in reserve for two weeks"],
  Climbing: ["Easy vertical routes, open-hand grips", "Avoid dynamic moves and crimps early", "Add overhang and crimp load gradually"],
  Archery: ["Draw with light band, groove scapular control", "Low-poundage bow, short sessions", "Build volume before poundage"],
  "General fitness": ["Return to machines before free weights", "Add one intensity variable per week", "Keep 2 easy days between hard days"],
};

// Evidence tags: S = Sourced (appears in a source that was opened), C = Class supported
// (exercise type supported, dose is a draft), U = Unsourced (no source found, draft only)
export const EV = {
  S: { label: "Sourced", color: "#0B6B50", bg: "#E6F3EE" },
  C: { label: "Class supported", color: "#8A5A0B", bg: "#FAF0DC" },
  U: { label: "Unsourced draft", color: "#6B6F76", bg: "#EEF0ED" },
};

export const SOURCES = {
  udel: { t: "University of Delaware patellar tendinopathy protocol", u: "https://bpb-us-w2.wpmucdn.com/sites.udel.edu/dist/c/3448/files/2016/01/Patellar-Tendinopathy.pdf" },
  jat: { t: "Staged patellar tendinopathy management, J Athl Train 2021 (Table 2)", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9528703/table/i1938-162X-57-7-621-t02" },
  challoumas: { t: "Challoumas et al. 2021, network meta-analysis of loading programs", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8634001" },
  rio: { t: "Rio et al. 2015, isometric loading and tendon pain", u: "https://pubmed.ncbi.nlm.nih.gov/25979840/" },
  kongsgaard: { t: "Kongsgaard et al. 2009, heavy slow resistance trial", u: "https://pubmed.ncbi.nlm.nih.gov/19793213/" },
  mgb: { t: "Mass General Brigham ankle sprain protocol", u: "https://www.massgeneralbrigham.org/content/dam/unified-xwalk/pdf/patient-education/english/rehabilitation-protocol-for-ankle-sprain.pdf" },
  hss: { t: "HSS non-operative ankle sprain guideline", u: "https://www.hss.edu/files/HSSRehabilitationClinicalGuidelines-Ankle-Sprain-Non-operative.pdf" },
  nata: { t: "NATA position statement on ankle sprains", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3718356" },
  paass: { t: "PAASS return-to-sport framework, BJSM 2021", u: "https://pubmed.ncbi.nlm.nih.gov/34158354/" },
  pfp: { t: "JOSPT patellofemoral pain guideline (2019)", u: "https://pubmed.ncbi.nlm.nih.gov/31475628/" },
  afp: { t: "American Family Physician patellofemoral pain summary", u: "https://www.aafp.org/afp/2020/1001/p442.html" },
  grindem: { t: "Grindem et al. 2016, limb symmetry and reinjury (ACL)", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4912389" },
  avery16: { t: "Avery et al. 2016, sports-related wrist and hand injuries", u: "https://josr-online.biomedcentral.com/track/pdf/10.1186/s13018-016-0432-8" },
  avery17: { t: "Avery et al. 2017, thumb collateral ligament injuries", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5344852" },
  merck: { t: "Merck Manual, ulnar collateral ligament sprains", u: "https://www.merckmanuals.com/professional/injuries-poisoning/sprains-and-other-soft-tissue-injuries/ulnar-collateral-ligament-sprains" },
  allina: { t: "Allina Health hand therapy lecture (thumb UCL timeline)", u: "https://account.allinahealth.org/Image/downloadmedia/2713" },
  serner: { t: "Serner et al., criteria-based adductor injury rehab", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6990618" },
  nakamura: { t: "Nakamura et al. 2021, stretch duration and performance", u: "https://pubmed.ncbi.nlm.nih.gov/33671271/" },
  lafrance: { t: "Lafrance et al., JOSPT 2024, exercise for rotator cuff-related shoulder pain", u: "https://asht.org/sites/asht/files/images/Research/Research%20Updates/2025/lafrance-et-al-2024-the-efficacy-of-exercise-therapy-for-rotator-cuff-related-shoulder-pain-according-to-the-fitt.pdf" },
  kuhn: { t: "Kuhn 2009, evidence-based impingement protocol", u: "https://pubmed.ncbi.nlm.nih.gov/18835532/" },
  wikstrom: { t: "Wikstrom et al. 2020, ankle return-to-sport criteria", u: "https://pubmed.ncbi.nlm.nih.gov/31141438/" },
  legacyJOSPT: { t: "APTA/JOSPT lateral ankle sprain clinical practice guideline", u: "https://www.orthopt.org/uploads/content_files/files/jospt.2021.0302.pdf" },
  legacyNIAMS: { t: "NIAMS sports injury overview", u: "https://www.niams.nih.gov/health-topics/sports-injuries" },
};

export const RTS_METHOD =
  "Draft return-to-sport method: raise sport participation in steps (about 25% → 50% → 75% → 100% of normal), " +
  "increase volume before intensity, and complete a full training session pain-free before full play. " +
  "Testing hopping, agility and sport-specific movement is the one point experts agree on. " +
  "The specific drills below are unsourced examples and require injury-specific clinician review.";

const TEMPLATES = {
  patellar: {
    title: "Patellar tendinitis protocol",
    summary: "Tendons respond to load, not rest. This plan follows the staged programs used by university sports medicine clinics: isometrics for pain, then heavy slow strength, then jumping, then sport.",
    sources: ["udel", "jat", "challoumas", "rio", "kongsgaard"],
    outcome: "Track the VISA-P questionnaire (a validated tendon score) every 4 weeks.",
    rule: "Pain may reach 3/10 during exercise but must be back to your baseline by the next morning. If it isn't, repeat the previous phase's load for 3 days. (Delaware allows up to 5/10; this app is more conservative.)",
    phases: [
      {
        name: "Calm + isometrics",
        goal: "Reduce pain, keep the tendon loaded",
        weeks: "2–4 weeks",
        note: "Keep sport at 25% or less of normal and swap jumping for cycling during this phase.",
        exercises: [
          { id: "p1a", name: "Wall sit isometric", dose: "5 × 45 sec hold, daily", cue: "Knees 45–90°, pain ≤3/10 during hold", ev: "S", src: "Delaware: wall sits at 45–90°, 5 × 45 s daily" },
          { id: "p1b", name: "Spanish squat isometric (band behind knees)", dose: "5 × 45 sec, daily", cue: "Torso upright, push knees into band", ev: "S", src: "Delaware: Spanish squats, 5 × 45 s" },
          { id: "p1c", name: "Straight-leg raises", dose: "3 × 12 each leg", cue: "Lock the knee, slow up and down", ev: "C", src: "Quad activation in the J Athl Train staged model; dose is a draft" },
          { id: "p1d", name: "Standing calf raises", dose: "3 × 15", cue: "Full range, 2 sec down", ev: "U", src: "No patellar tendinopathy source lists it" },
        ],
        exit: ["Pain with squatting is under 5/10 and settles by next morning", "Wall sit 45 sec is comfortable", "Daily pain at or below 3/10 for a full week"],
      },
      {
        name: "Heavy slow strength",
        goal: "Rebuild tendon capacity with heavy, slow load",
        weeks: "4–6 weeks",
        note: "Every other day, not daily. Add load each week as the reps you can do drop from 15 toward 6. Keep sport under 50%.",
        exercises: [
          { id: "p2a", name: "Heavy slow squat or leg press (3 sec down, 3 sec up)", dose: "3–4 sets, 15 reps → 6 reps as load rises", cue: "Choose a weight where the last rep is hard; every other day", ev: "S", src: "Delaware and Kongsgaard: HSR 3–4 sets, 15RM → 6RM, 3 s/3 s" },
          { id: "p2b", name: "Leg extension isometric holds at 60° (or Spanish squat)", dose: "5 × 30–45 sec", cue: "Use on days when the tendon is sore", ev: "S", src: "J Athl Train model: isometric holds in weeks 2–6; Rio 2015" },
          { id: "p2c", name: "Tempo goblet squat (no machine option)", dose: "4 × 8, 3 sec down, 3 sec up", cue: "Heels down, knee tracks over toes", ev: "C", src: "Home version of heavy slow resistance; no load target" },
          { id: "p2d", name: "Romanian deadlift (light)", dose: "3 × 10", cue: "Hips back, soft knees", ev: "U", src: "No patellar tendinopathy source lists it" },
        ],
        exit: ["Reached about 6 reps at heavy load with pain ≤3/10", "No pain increase the next morning after sessions", "Decline squat is under 5/10 pain"],
      },
      {
        name: "Rebuild + spring",
        goal: "Add range, then fast elastic loading",
        weeks: "4–6 weeks",
        note: "Keep sport under 75%. Start with submaximal jumping and build to maximal.",
        exercises: [
          { id: "p3a", name: "Single-leg decline squat (about 25° board)", dose: "3 × 8 → 3 × 15 each", cue: "Only into mild discomfort ≤3/10", ev: "S", src: "Delaware: decline squat 3 × 15; J Athl Train: 25° decline" },
          { id: "p3b", name: "Split squats and step-downs", dose: "3 × 8 → 3 × 15 each", cue: "Front shin fairly vertical, slow lowering", ev: "S", src: "Delaware: add split squats and step-downs, sets to 3 × 15" },
          { id: "p3c", name: "Double-leg pogo hops", dose: "3 × 20 sec", cue: "Quiet, springy, minimal knee bend", ev: "C", src: "Plyometrics before return to sport; no dose given" },
          { id: "p3d", name: "Box jump-downs, stick landing", dose: "3 × 6", cue: "Land soft, hips back, chest up", ev: "C", src: "Same" },
          { id: "p3e", name: "Skipping / A-skips", dose: "3 × 20 m", cue: "Tall posture, rhythm over height", ev: "C", src: "Same" },
          { id: "p3f", name: "Keep 2 strength lifts from Phase 2", dose: "2 × 8", cue: "Maintain, don't chase PRs", ev: "U", src: "Not in sources" },
        ],
        exit: ["Decline squat 3 × 15 under 3/10", "20 pogo hops pain-free", "24 hr after jump day: pain back to baseline"],
      },
      {
        name: "Return to sport",
        goal: "Bridge from gym back to play",
        weeks: "2–4 weeks",
        gate: true,
        note: RTS_METHOD,
        exercises: [
          { id: "p4a", name: "Sport bridge drill 1", dose: "2–3× / week", cue: "" },
          { id: "p4b", name: "Sport bridge drill 2", dose: "2–3× / week", cue: "" },
          { id: "p4c", name: "Sport bridge drill 3", dose: "Progress weekly", cue: "" },
          { id: "p4d", name: "Maintenance: Spanish squat isometric", dose: "3 × 30 sec pre-activity", cue: "Isometrics reduced pain for at least 45 min in trials", ev: "C", src: "Rio 2015; the dose is a draft" },
        ],
        exit: ["Full practice at 100% with pain at or near 0–1/10", "No swelling or morning stiffness the day after", "You trust the knee — hesitation is data"],
      },
    ],
  },
  kneegen: {
    title: "Post-PT knee rebuild",
    summary: "You finished clinic PT — this bridges the gap they leave. It follows the patellofemoral pain guideline (hip plus knee exercise, higher volume), because the pain label itself names no diagnosis. If your pain is not around the kneecap, ask a clinician before relying on it.",
    sources: ["pfp", "afp", "grindem"],
    outcome: "Compare single-leg hop distance between legs every 2 weeks.",
    phases: [
      {
        name: "Hip + knee strength",
        goal: "Rebuild the hip and thigh muscles that control the knee",
        weeks: "2–3 weeks",
        note: "The guideline favors combined hip and knee exercise at higher volume, about 3 sets of 30 or more reps, 3 times per week as tolerated.",
        exercises: [
          { id: "k1a", name: "Goblet squat or squat to box", dose: "3 × 15–30, 3× / week", cue: "Pain-free depth only", ev: "C", src: "Squats listed; guideline summary suggests high reps" },
          { id: "k1b", name: "Step-ups (knee-height box) or step-downs", dose: "3 × 12–15 each", cue: "Drive through whole foot, no push-off", ev: "C", src: "Step-downs and lunges listed in the guideline summary" },
          { id: "k1e", name: "Side-lying hip abduction + banded side steps", dose: "3 × 15–30 each", cue: "Slow, no torso lean, feel the side of the hip", ev: "C", src: "Hip muscles at the back and side of the hip recommended with knee work" },
          { id: "k1c", name: "Hamstring bridge walkouts", dose: "3 × 8", cue: "Slow heel walkouts", ev: "U", src: "Not in sources (back-of-thigh work, not hip-targeted)" },
          { id: "k1d", name: "Single-leg balance, eyes busy", dose: "3 × 30 sec", cue: "Toss a ball or turn your head", ev: "U", src: "Not in sources for the knee" },
        ],
        exit: ["Step-ups equal effort both legs", "Hip side-lying work feels strong, no cramping", "Zero swelling after sessions"],
      },
      {
        name: "Spring + change of direction",
        goal: "Prepare tissue for sport forces",
        weeks: "2–4 weeks",
        exercises: [
          { id: "k2a", name: "Pogo hops → single-leg hops", dose: "3 × 15 sec", cue: "Quiet landings", ev: "U", src: "No source for non-surgical knee pain" },
          { id: "k2b", name: "Lateral bounds, stick landing", dose: "3 × 6 each", cue: "Hold 2 sec on landing", ev: "U", src: "Same" },
          { id: "k2c", name: "45° cuts at 60% speed", dose: "3 × 5 each side", cue: "Cut off the outside leg", ev: "U", src: "Same" },
          { id: "k2d", name: "Keep 2 strength lifts", dose: "2 × 8", cue: "Maintain load", ev: "U", src: "Same" },
        ],
        exit: [
          "Single-leg hop distance about 90% of the other leg (a rule of thumb borrowed from ACL research, not proof of safety)",
          "Cuts feel symmetrical",
          "No pain > 2/10 during or next day",
        ],
      },
      {
        name: "Return to sport",
        goal: "Graded exposure to real play",
        weeks: "2–3 weeks",
        gate: true,
        note: RTS_METHOD,
        exercises: [
          { id: "k3a", name: "Sport bridge drill 1", dose: "2–3× / week", cue: "" },
          { id: "k3b", name: "Sport bridge drill 2", dose: "2–3× / week", cue: "" },
          { id: "k3c", name: "Sport bridge drill 3", dose: "Progress weekly", cue: "" },
        ],
        exit: ["Full-speed practice pain-free", "No reactive swelling", "Confidence: no guarding or favoring"],
      },
    ],
  },
  anklesprain: {
    title: "Ankle sprain protocol",
    summary: "This plan follows hospital sports-medicine protocols: protect, rebuild strength and balance, then hop and cut, and consider measured tests with a qualified clinician before returning to sport.",
    sources: ["mgb", "hss", "nata", "paass", "wikstrom"],
    outcome: "Use a patient-reported ankle score such as CAIT or FAAM at the start and before return to sport.",
    rule: "Sharp pain, inability to bear weight, or a joint that gives way means stop and see a clinician.",
    phases: [
      {
        name: "Protect + motion",
        goal: "Restore range, control swelling",
        weeks: "1–2 weeks",
        exercises: [
          { id: "a1e", name: "Brace or tape for walking and sport", dose: "Whenever on your feet", cue: "Lace-up brace or athletic tape", ev: "S", src: "NATA grade B; brace in every Mass General Brigham phase" },
          { id: "a1a", name: "Ankle alphabet", dose: "2 × full alphabet", cue: "Move from the ankle, not the hip", ev: "S", src: "Mass General Brigham phase 1; no dose given" },
          { id: "a1b", name: "Towel calf stretch", dose: "3 × 30 sec", cue: "Gentle pull, no sharp pain", ev: "C", src: "Calf stretching in phase 2 (MGB); NATA recommends flexibility work" },
          { id: "a1c", name: "Seated calf raises", dose: "3 × 15", cue: "Pain-free range", ev: "S", src: "Seated heel raises, phase 1 (MGB); no dose given" },
          { id: "a1d", name: "Elevation + ankle pumps", dose: "3 × 20", cue: "Above heart level when swollen", ev: "S", src: "Ankle pumps (MGB); elevation (PEACE and LOVE)" },
        ],
        exit: ["Walk without limping", "Swelling clearly reducing", "Up/down ankle motion near equal to other side"],
      },
      {
        name: "Strength + balance",
        goal: "Rebuild the ankle's stabilizers",
        weeks: "3–4 weeks",
        exercises: [
          { id: "a2a", name: "Banded eversion (out) + inversion (in)", dose: "3 × 15 each", cue: "Slow, controlled, band taut", ev: "S", src: "Resisted ankle motions, phase 2 (MGB); no dose given" },
          { id: "a2b", name: "Standing heel raises → single leg", dose: "3 × 12, build to 25 single-leg", cue: "Full range, pause at top", ev: "S", src: "MGB: advance at 25 single-leg raises or equal to other side" },
          { id: "a2c", name: "Single-leg and tandem balance, firm → foam", dose: "4 × 30 sec", cue: "Barefoot if possible", ev: "S", src: "MGB phase 2; balance training grade A (NATA)" },
          { id: "a2d", name: "Heel walks + toe walks", dose: "3 × 15 m each", cue: "Tall posture", ev: "S", src: "HSS sub-acute phase" },
        ],
        exit: [
          "Walking is normal and you stand equally long on each leg",
          "25 single-leg heel raises, or equal to the other side",
          "Star-reach test (reach forward, side, back with the other foot): at least 80% of the other leg",
        ],
      },
      {
        name: "Spring + landing",
        goal: "Teach the ankle to absorb sport forces",
        weeks: "3–4 weeks",
        exercises: [
          { id: "a3a", name: "Double-leg hops in place", dose: "3 × 20", cue: "Quiet, land mid-foot", ev: "S", src: "Double-leg hopping, phase 3 (MGB)" },
          { id: "a3e", name: "Lateral bounds, stick the landing", dose: "3 × 8 each way", cue: "Hold each landing 1 sec", ev: "S", src: "Lateral bounds, phase 3 (MGB)" },
          { id: "a3d", name: "Balance: single-leg with ball toss", dose: "3 × 20 tosses", cue: "Vary directions", ev: "S", src: "Dual-task ball-toss balance, phase 3 (MGB)" },
          { id: "a3c", name: "Jump rope", dose: "3 × 45 sec", cue: "Stay springy", ev: "U", src: "Not in sources" },
        ],
        exit: ["Star-reach at least 80% of the other leg", "No swelling after hop days", "Jogging is pain-free"],
      },
      {
        name: "Return to sport",
        goal: "Cutting, sprinting, live play",
        weeks: "3–6 weeks",
        gate: true,
        note: "Mass General Brigham clears a return at 90% or more of the other leg on a Star/Y-balance reach and on hop tests (single hop for distance, triple hop, 6 m timed hop, crossover hop), with no pain or swelling in sport. " + RTS_METHOD,
        exercises: [
          { id: "a3b", name: "Single-leg hops: forward, side, diagonal", dose: "3 × 8 each", cue: "Stick each landing 1 sec", ev: "S", src: "Single-leg hopping starts in phase 4 (MGB, weeks 11–16)" },
          { id: "a4a", name: "Sport bridge drill 1", dose: "2–3× / week", cue: "" },
          { id: "a4b", name: "Sport bridge drill 2", dose: "2–3× / week", cue: "" },
          { id: "a4c", name: "Sport bridge drill 3", dose: "Progress weekly", cue: "" },
          { id: "a4d", name: "Brace or tape for first weeks back", dose: "During play", cue: "Wean off as confidence returns", ev: "S", src: "NATA grade B for athletes with a past sprain" },
        ],
        exit: [
          "Hop tests at least 90% of the other leg (single, triple, 6 m timed, crossover)",
          "Star-reach at least 90% of the other leg",
          "Full practice with zero next-day swelling and no hesitation in cuts",
        ],
      },
    ],
  },
  wristsprain: {
    title: "Wrist sprain protocol",
    summary: "Progress from pain-free motion to grip strength to weight-bearing. I found no published wrist-sprain rehab protocol with sets and reps, so every dose here is a draft, and the main safety step is ruling out injuries that mimic a sprain.",
    sources: ["avery16"],
    screen: "See a clinician before starting if you fell onto your hand and have pain on the thumb side of the wrist, pain at night, clicking, or pain that is not clearly improving after 1–2 weeks. Scaphoid fractures and ligament tears (scapholunate, TFCC) can feel like a sprain and need different care.",
    phases: [
      {
        name: "Motion",
        goal: "Restore pain-free range",
        weeks: "1–2 weeks",
        exercises: [
          { id: "w1a", name: "Wrist circles + flexion/extension glides", dose: "3 × 15 each", cue: "Only pain-free range", ev: "U", src: "No sprain protocol with dosing found" },
          { id: "w1b", name: "Prayer stretch (gentle)", dose: "3 × 20 sec", cue: "Mild pull, no pinch", ev: "U", src: "Same" },
          { id: "w1c", name: "Tendon glides (fist → hook → straight)", dose: "3 × 10", cue: "Smooth, slow", ev: "U", src: "Same" },
        ],
        exit: ["Full circles pain-free", "Range ~equal to other wrist", "Daily tasks (jar, doorknob) fine"],
      },
      {
        name: "Strength",
        goal: "Rebuild grip and forearm strength",
        weeks: "2–3 weeks",
        exercises: [
          { id: "w2a", name: "Wrist curls + reverse curls (light DB)", dose: "3 × 12 each", cue: "Forearm supported on knee", ev: "U", src: "No sprain protocol with dosing found" },
          { id: "w2b", name: "Grip squeezes (ball or gripper)", dose: "3 × 15", cue: "2 sec squeeze, full release", ev: "U", src: "Same" },
          { id: "w2c", name: "Pronation/supination with hammer or band", dose: "3 × 10 each", cue: "Elbow at side", ev: "U", src: "Same" },
        ],
        exit: ["Grip feels ~90% of other hand", "Light carrying pain-free", "No ache after sessions"],
      },
      {
        name: "Weight-bearing + return",
        goal: "Tolerate load through the hand",
        weeks: "2–3 weeks",
        gate: true,
        note: RTS_METHOD,
        exercises: [
          { id: "w3a", name: "Wall push-up → incline → floor", dose: "3 × 10", cue: "Progress only when pain-free", ev: "U", src: "No sprain protocol with dosing found" },
          { id: "w3b", name: "Quadruped rocking (weight on hands)", dose: "3 × 10", cue: "Shift weight gradually forward", ev: "U", src: "Same" },
          { id: "w3c", name: "Sport bridge drill 1", dose: "2–3× / week", cue: "" },
          { id: "w3d", name: "Sport bridge drill 2", dose: "Progress weekly", cue: "" },
        ],
        exit: ["Floor push-up position pain-free", "Sport-specific grip/impact tolerated", "No swelling or night ache"],
      },
    ],
  },
  thumbsprain: {
    title: "Thumb sprain protocol",
    summary: "This plan assumes a mild or moderate thumb ligament sprain (grade 1–2). Published guidance has you protect the thumb in a splint for 4–6 weeks first, then restore motion, then strengthen from about week 6–8, with sport around week 10–12.",
    sources: ["avery17", "merck", "allina"],
    screen: "See a clinician first if the thumb joint feels loose, gives way when you pinch, or you fell on it with a pop. A complete ligament tear usually needs surgery, and this plan is not for that.",
    phases: [
      {
        name: "Protect",
        goal: "Let the ligament heal while everything else keeps moving",
        weeks: "4–6 weeks",
        note: "If you have already been protecting the thumb, count those weeks. Do not do thumb motion or pinch work in this phase.",
        exercises: [
          { id: "t0a", name: "Wear a thumb spica splint (or rigid tape)", dose: "All day; off only to wash", cue: "Thumb tip and base held still", ev: "S", src: "Avery 2017: grade 1–2 needs 4–6 weeks immobilization; Merck Manual: spica splint 4 weeks" },
          { id: "t0b", name: "Finger, wrist and elbow motion outside the splint", dose: "3 × 10, 2–3× / day", cue: "Move the joints the splint leaves free", ev: "U", src: "No source found; keeps the uninjured joints moving. Dose is a draft" },
        ],
        exit: ["At least 4 weeks protected", "No pain at the base of the thumb at rest", "Thumb joint feels firm, not loose"],
      },
      {
        name: "Motion",
        goal: "Pain-free thumb range after the splint",
        weeks: "1–2 weeks",
        exercises: [
          { id: "t1a", name: "Thumb circles + opposition taps (thumb to each fingertip)", dose: "3 × 10", cue: "Slow and precise", ev: "U", src: "Sequence follows Avery 2017 (motion after immobilization); dose is a draft" },
          { id: "t1b", name: "Thumb extension with light band/rubber band", dose: "3 × 12", cue: "Open hand against band", ev: "U", src: "Same" },
          { id: "t1c", name: "Wrist + thumb glides", dose: "3 × 10", cue: "Pain-free range only", ev: "U", src: "Same" },
        ],
        exit: ["Touch all fingertips without pain", "Morning stiffness gone", "Writing/typing comfortable"],
      },
      {
        name: "Pinch + grip strength",
        goal: "Rebuild the thumb's job: pinching (from about week 6–8)",
        weeks: "3–4 weeks",
        exercises: [
          { id: "t2a", name: "Graded pinch holds (plate or book)", dose: "10–20 reps, 1–2× / day", cue: "Pad of thumb, not the tip", ev: "C", src: "Allina hand-therapy timeline: graded pinch, 10–20 reps, 1–2× per day" },
          { id: "t2b", name: "Putty or stress-ball squeezes", dose: "3 × 15", cue: "Include thumb-side pressure", ev: "C", src: "Putty for graded pinch and grip (hand-therapy lecture)" },
          { id: "t2c", name: "Rice bucket digs (or towel scrunches)", dose: "2 × 60 sec", cue: "All directions", ev: "U", src: "Not in sources" },
        ],
        exit: ["Pinch strength ~90% of other hand", "Jar lids and keys pain-free", "No ache after sessions"],
      },
      {
        name: "Return to activity",
        goal: "Sport and life without thinking about it (about week 10–12)",
        weeks: "1–2 weeks",
        gate: true,
        note: "Hand therapists typically return athletes at about 10–12 weeks, by clinician decision. " + RTS_METHOD,
        exercises: [
          { id: "t3a", name: "Sport bridge drill 1", dose: "2–3× / week", cue: "" },
          { id: "t3b", name: "Sport bridge drill 2", dose: "Progress weekly", cue: "" },
          { id: "t3c", name: "Buddy-tape or splint during play", dose: "During play", cue: "Wean off over 2 weeks", ev: "C", src: "Protection from sideways forces is advised (Avery 2017)" },
        ],
        exit: ["Full grip activities pain-free", "No swelling after sport", "Not guarding the thumb"],
      },
    ],
  },
  hiptight: {
    title: "Tight hips protocol",
    summary: "This is the lowest-evidence plan in the app. I found no trial for 'tight hips', only research on diagnosed groin and thigh strains, so the exercises are drafts and the exit tests are comparisons between your two sides.",
    sources: ["serner", "nakamura"],
    screen: "Sudden pain, a pop, bruising, or a dent in the groin or thigh points to a muscle tear. See a clinician before starting.",
    phases: [
      {
        name: "Mobility + activation",
        goal: "Open range, wake up stabilizers",
        weeks: "1–2 weeks",
        exercises: [
          { id: "h1a", name: "90/90 hip switches", dose: "3 × 8 each side", cue: "Tall spine, move slow", ev: "U", src: "No source found" },
          { id: "h1b", name: "Couch stretch (rear-foot elevated hip flexor)", dose: "3 × 45 sec each", cue: "Squeeze glute of back leg; keep holds under 90 sec", ev: "C", src: "Nakamura 2021: 30–90 s hip flexor holds did not hurt performance" },
          { id: "h1c", name: "Glute bridges", dose: "3 × 12", cue: "Ribs down, full hip extension", ev: "U", src: "No source found" },
          { id: "h1d", name: "Deep squat hold (support if needed)", dose: "3 × 30 sec", cue: "Breathe, push knees out gently", ev: "U", src: "No source found" },
        ],
        exit: ["Deep squat hold comfortable 30 sec", "Hip bend and extension range about equal on both sides", "Morning tightness reduced"],
      },
      {
        name: "Strength through range",
        goal: "Make the new range strong and permanent",
        weeks: "2–4 weeks",
        gate: true,
        note: "Rehab research on groin and thigh strains moves you forward when tests are passed, not when a set number of weeks pass. Use the checks below.",
        exercises: [
          { id: "h2a", name: "Cossack squats", dose: "3 × 6 each side", cue: "Heel down, go only as low as controlled", ev: "U", src: "No source found" },
          { id: "h2b", name: "Split squats (long stance)", dose: "3 × 8 each", cue: "Feel the back-leg hip flexor stretch", ev: "U", src: "No source found" },
          { id: "h2c", name: "Side-lying hip abduction or banded walks", dose: "3 × 12", cue: "Slow, no torso lean", ev: "U", src: "No source found" },
          { id: "h2d", name: "Hip flexor march with band", dose: "3 × 10 each", cue: "Tall posture, knee above hip", ev: "U", src: "No source found" },
        ],
        exit: [
          "Cossack squat smooth on both sides",
          "Single-leg bridge 10 reps on each side, equal effort",
          "Full sport with no hip tightness or low-back ache after",
        ],
      },
    ],
  },
  cuff: {
    title: "Rotator cuff irritation protocol",
    summary: "Calm the cuff, strengthen it with controlled and shoulder-blade exercises, then rebuild overhead capacity before returning to throwing, serving, or pressing. Research favors motor-control and scapular work; no source fixes exact sets and reps.",
    sources: ["lafrance", "kuhn"],
    outcome: "Range-of-motion work daily; strengthening about 3× per week (Kuhn protocol).",
    phases: [
      {
        name: "Calm + activate",
        goal: "Reduce irritation, keep shoulder moving",
        weeks: "1–2 weeks",
        note: "Range-of-motion and stretching daily; strengthening about 3 times per week.",
        exercises: [
          { id: "c1a", name: "Pendulum swings", dose: "2 × 60 sec", cue: "Let arm hang, relax fully", ev: "U", src: "No source found" },
          { id: "c1b", name: "Band external rotations (elbow at side)", dose: "3 × 15", cue: "Towel between elbow and ribs", ev: "C", src: "Trials used 1–3 sets of 4–30 reps (Lafrance 2024)" },
          { id: "c1c", name: "Scapular squeezes / wall slides", dose: "3 × 12", cue: "Down and back, no shrugging", ev: "C", src: "Scapula-focused exercise; evidence uncertain" },
          { id: "c1d", name: "Isometric holds: press out and pull in vs wall", dose: "3 × 20 sec each", cue: "Pain ≤3/10", ev: "U", src: "No source found" },
        ],
        exit: ["Sleep without shoulder waking you", "Reach overhead with ≤2/10 pain", "Daily reaching tasks fine"],
      },
      {
        name: "Strength",
        goal: "Load the cuff and scapula",
        weeks: "2–4 weeks",
        exercises: [
          { id: "c2a", name: "Band ER/IR at 90° (as tolerated)", dose: "3 × 12 each", cue: "Slow, controlled", ev: "C", src: "Motor-control and resisted exercise (Lafrance 2024)" },
          { id: "c2b", name: "Prone Y-T-W raises", dose: "3 × 8 each letter", cue: "Thumbs up, light weight or none", ev: "C", src: "Scapula-focused exercise" },
          { id: "c2c", name: "Rows (band or cable)", dose: "3 × 12", cue: "Squeeze shoulder blades", ev: "C", src: "Scapula-focused exercise" },
          { id: "c2d", name: "Landmine or incline press (light)", dose: "3 × 10", cue: "Pain-free path only", ev: "U", src: "No source found" },
        ],
        exit: ["Overhead reach pain-free", "Press and row without compensation", "No next-day ache"],
      },
      {
        name: "Overhead + return",
        goal: "Rebuild sport-specific shoulder capacity",
        weeks: "2–3 weeks",
        gate: true,
        note: "A 2025 clinical practice guideline has return-to-sport criteria for throwers and overhead athletes that I could not read in full; ask a clinician for them before full-speed throwing. " + RTS_METHOD,
        exercises: [
          { id: "c3a", name: "Overhead press progression (light → moderate)", dose: "3 × 8", cue: "Full lockout, ribs down", ev: "U", src: "No source found" },
          { id: "c3b", name: "Sport bridge drill 1", dose: "2–3× / week", cue: "" },
          { id: "c3c", name: "Sport bridge drill 2", dose: "Progress weekly", cue: "" },
        ],
        exit: ["Full-effort sport motion pain-free", "No soreness lasting past next morning", "Not guarding on fast movements"],
      },
    ],
  },
} satisfies Record<string, ProtocolTemplate>;

function createProtocol(id: InjuryId): JeremyProtocol {
  const template: ProtocolTemplate = TEMPLATES[id];
  return {
    ...template,
    id,
    version: PROTOCOL_VERSION,
    reviewStatus: "draft",
    phases: template.phases.map((phase, index) => ({
      ...phase,
      id: `${id}-phase-${index + 1}`,
    })),
  };
}

// Stable lookup keyed by the injury ID chosen at onboarding.
export const PROTOCOLS: Record<InjuryId, JeremyProtocol> = {
  patellar: createProtocol("patellar"),
  kneegen: createProtocol("kneegen"),
  anklesprain: createProtocol("anklesprain"),
  wristsprain: createProtocol("wristsprain"),
  thumbsprain: createProtocol("thumbsprain"),
  hiptight: createProtocol("hiptight"),
  cuff: createProtocol("cuff"),
};

export function isInjuryId(injury: string): injury is InjuryId {
  return Object.prototype.hasOwnProperty.call(PROTOCOLS, injury);
}

/** Substitute only the bridge placeholders that occur in the source plan. */
export function withBridge(protocol: JeremyProtocol, sport: string): JeremyProtocol {
  const drills = Object.prototype.hasOwnProperty.call(BRIDGE, sport)
    ? BRIDGE[sport as Sport]
    : BRIDGE["General fitness"];

  return {
    ...protocol,
    sources: [...protocol.sources],
    phases: protocol.phases.map((phase) => ({
      ...phase,
      exit: [...phase.exit],
      exercises: phase.exercises.map((exercise) => {
        const match = /^Sport bridge drill (\d)$/.exec(exercise.name);
        if (!match) return { ...exercise };

        return {
          ...exercise,
          name: drills[Number(match[1]) - 1] ?? drills[0],
          cue: "Draft drill for clinician review. Stop if pain rises above 3/10.",
          ev: "U",
          src: "No published source for this sport drill. It has not been reviewed for this injury.",
        };
      }),
    })),
  };
}

/** Preserve the original version for historical programs and completion IDs. */
export function getLegacyProtocol(): JeremyProtocol {
  return {
    id: legacyProtocol.id,
    version: LEGACY_PROTOCOL_VERSION,
    title: legacyProtocol.title,
    summary: "Original ankle recovery prototype preserved for existing records.",
    reviewStatus: "draft",
    sources: ["legacyJOSPT", "legacyNIAMS"],
    phases: legacyProtocol.phases.map((phase, index) => ({
      id: phase.id,
      name: phase.title,
      goal: phase.goal,
      weeks: phase.window,
      gate: index === legacyProtocol.phases.length - 1,
      exercises: phase.exercises.map((exercise) => ({
        id: exercise.id,
        name: exercise.name,
        dose: exercise.dose,
        cue: `${exercise.detail}. ${exercise.how}`,
        ev: "U",
        src: "The original prototype cited sources at protocol level; individual exercises were not classified.",
      })),
      exit: [...phase.milestones],
    })),
  };
}

/** Resolve the stored plan version. Unknown version IDs must not silently upgrade. */
export function getProtocol(injury: string, sport: string, version = injury === "lateral-ankle-v1" ? LEGACY_PROTOCOL_VERSION : PROTOCOL_VERSION): JeremyProtocol | null {
  if (injury === "lateral-ankle-v1" && version === LEGACY_PROTOCOL_VERSION) {
    return getLegacyProtocol();
  }
  if (version !== PROTOCOL_VERSION || !isInjuryId(injury)) return null;
  return withBridge(PROTOCOLS[injury], sport);
}

