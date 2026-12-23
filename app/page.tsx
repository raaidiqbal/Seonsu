import "./homepage.css";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Check,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  Footprints,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";

const phases = [
  { number: "01", label: "Settle", state: "complete" },
  { number: "02", label: "Rebuild", state: "current" },
  { number: "03", label: "Spring", state: "locked" },
  { number: "04", label: "Return", state: "locked" },
];

const session = [
  { name: "Knee-to-wall mobility", dose: "3 × 10", tag: "Mobility", done: true },
  { name: "Standing calf raise", dose: "3 × 12", tag: "Strength", done: false },
  { name: "Single-leg balance", dose: "4 × 30 sec", tag: "Control", done: false },
];

const steps = [
  {
    number: "01",
    title: "Start with the right protocol",
    copy: "Choose a tightly defined injury pathway with clear safety exclusions—not a generic list of stretches.",
  },
  {
    number: "02",
    title: "Do today’s work",
    copy: "Every session tells you what to do, how much to do, and what good form should feel like.",
  },
  {
    number: "03",
    title: "Log the response",
    copy: "Pain, swelling, confidence, and completed work become a recovery history you can actually read.",
  },
  {
    number: "04",
    title: "Earn the return",
    copy: "Progression gates connect rehab to running, cutting, jumping, and the demands of your sport.",
  },
];

export default function Home() {
  return (
    <div className="home-page">
      <header className="home-nav">
        <div className="home-shell flex h-[76px] items-center justify-between">
          <Link href="/" className="home-brand" aria-label="Seonsu home">
            <span className="home-brand-mark">선</span>
            <span>
              <b>SEONSU</b>
              <small>RETURN WITH PROOF</small>
            </span>
          </Link>
          <nav className="hidden items-center gap-8 md:flex" aria-label="Primary navigation">
            <a href="#why">Why Seonsu</a>
            <a href="#how">How it works</a>
            <a href="#protocol">The protocol</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/dashboard#account" className="home-sign-in">Sign in</Link>
            <Link href="/dashboard" className="nav-cta">
              Open the demo <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="home-hero">
          <div className="home-shell relative grid min-h-[760px] items-center gap-16 py-20 lg:grid-cols-[minmax(0,0.92fr)_minmax(520px,1.08fr)] lg:py-24">
            <div className="hero-copy">
              <div className="hero-kicker"><span /> STRUCTURED RECOVERY FOR RECREATIONAL ATHLETES</div>
              <h1>Don’t guess your way back.</h1>
              <p className="hero-lede">
                Explore structured recovery with seven draft injury protocols, nine sport options, and daily progress tracking.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/dashboard" className="hero-primary">
                  Explore the recovery plan <ArrowRight className="size-5" />
                </Link>
                <a href="#how" className="hero-secondary">See how it works</a>
              </div>
              <div className="hero-proof">
                <span><ShieldCheck className="size-4" /> Versioned protocols</span>
                <span><ClipboardCheck className="size-4" /> Daily response tracking</span>
                <span><Target className="size-4" /> Return-to-sport gates</span>
              </div>
            </div>

            <div className="hero-product" aria-label="Preview of the Seonsu recovery dashboard">
              <div className="product-glow" />
              <div className="product-window">
                <div className="product-topbar">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 place-items-center rounded-lg bg-[#c7ff62] font-black text-[#091712]">선</span>
                    <span className="text-sm font-black tracking-[-0.02em]">SEONSU</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-white/55"><span className="status-dot" /> Synced <b className="ml-1 grid size-8 place-items-center rounded-full bg-white text-[#091712]">JM</b></div>
                </div>
                <div className="product-phases">
                  {phases.map((phase) => (
                    <div key={phase.number} className={`product-phase ${phase.state}`}>
                      <span>{phase.number}</span><b>{phase.label}</b>
                      {phase.state === "complete" ? <Check className="size-3.5" /> : phase.state === "locked" ? <LockKeyhole className="size-3" /> : null}
                    </div>
                  ))}
                </div>
                <div className="product-body">
                  <div>
                    <p className="product-eyebrow">SAMPLE DASHBOARD · PHASE 2 OF 4</p>
                    <h2>Build an ankle<br />you can trust.</h2>
                    <p className="product-copy">Controlled strength and balance. Finish the work, then log how the ankle responds.</p>
                    <div className="session-card">
                      <div className="session-head"><span><b>Today’s session</b><small>About 24 minutes</small></span><strong>25%</strong></div>
                      {session.map((exercise, index) => (
                        <div key={exercise.name} className={`session-row ${exercise.done ? "done" : ""}`}>
                          <span className="session-number">0{index + 1}</span>
                          <span className="session-check">{exercise.done ? <Check className="size-3" /> : null}</span>
                          <span className="min-w-0"><b>{exercise.name}</b><small>{exercise.dose} · {exercise.tag}</small></span>
                          <ChevronRight className="ml-auto size-4 text-[#89978f]" />
                        </div>
                      ))}
                    </div>
                  </div>
                  <aside>
                    <div className="signal-preview">
                      <div className="flex items-center justify-between"><span>RECOVERY SIGNAL</span><TrendingUp className="size-4" /></div>
                      <strong>82</strong>
                      <p>ON TRACK</p>
                      <svg viewBox="0 0 220 54" role="img" aria-label="Recovery score trending upward"><path d="M0 44 C24 41,35 47,58 35 S98 38,118 27 S158 30,179 17 S205 17,220 8" /></svg>
                    </div>
                    <div className="response-preview"><span>PAIN DURING SESSION</span><strong>2<small>/10</small></strong><div><i style={{ width: "20%" }} /></div></div>
                  </aside>
                </div>
              </div>
              <div className="floating-note"><Activity className="size-4" /><span><b>Response logged</b><small>No next-morning increase</small></span></div>
            </div>
          </div>
          <div className="home-rail" aria-hidden="true">
            <div>REHAB WITH DIRECTION</div><span>선수</span><div>RETURN WITH PROOF</div><span>선수</span><div>REHAB WITH DIRECTION</div>
          </div>
        </section>

        <section id="why" className="home-section bg-[#f3f6f1]">
          <div className="home-shell">
            <div className="section-intro grid gap-10 lg:grid-cols-[0.7fr_1.3fr]">
              <p className="section-label">THE GAP</p>
              <div>
                <h2>Too hurt to ignore it.<br />Not hurt enough to book an appointment.</h2>
                <p>That middle ground is where recovery plans usually disappear. Search results give you exercises; Seonsu gives those exercises an order, a dose, a progression rule, and a destination.</p>
              </div>
            </div>
            <div className="gap-comparison">
              <div className="noise-panel">
                <span className="panel-label">WITHOUT A PLAN</span>
                <div className="noise-stack">
                  <div><span>VIDEO</span><b>“Do these 3 ankle exercises”</b><small>8:42 · no progression criteria</small></div>
                  <div><span>FORUM</span><b>“Just rest it for two weeks”</b><small>47 conflicting replies</small></div>
                  <div><span>ARTICLE</span><b>“Stretch and strengthen”</b><small>No sets, sequence, or return path</small></div>
                </div>
              </div>
              <div className="plan-panel">
                <span className="panel-label">WITH SEONSU</span>
                <div className="plan-line"><span>01</span><div><b>Today’s exact session</b><small>Exercises, dosage, order, and form cues</small></div><Check /></div>
                <div className="plan-line"><span>02</span><div><b>A response rule</b><small>Know when to continue, hold, or seek care</small></div><Check /></div>
                <div className="plan-line"><span>03</span><div><b>A route back to sport</b><small>Objective gates before speed and intensity</small></div><Check /></div>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="home-section bg-white">
          <div className="home-shell grid gap-16 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="how-sticky">
              <p className="section-label">HOW IT WORKS</p>
              <h2>One recovery story.<br />Four clear moves.</h2>
              <p>Seonsu stays simple on purpose. The protocol is fixed; your completed work and symptom response determine what happens next.</p>
              <Link href="/dashboard" className="inline-link">Walk through the demo <ArrowRight className="size-4" /></Link>
            </div>
            <div className="step-list">
              {steps.map((step, index) => (
                <article key={step.number} className="step-row">
                  <span>{step.number}</span>
                  <div><h3>{step.title}</h3><p>{step.copy}</p></div>
                  <div className="step-icon">{index === 0 ? <Footprints /> : index === 1 ? <ClipboardCheck /> : index === 2 ? <Activity /> : <Target />}</div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="protocol" className="protocol-section">
          <div className="home-shell">
            <div className="protocol-head grid gap-10 lg:grid-cols-[1.05fr_0.95fr]">
              <div>
                <p className="section-label text-[#c7ff62]">THE PROTOCOL BACKBONE</p>
                <h2>Consistent by design.<br />Personal through progress.</h2>
              </div>
              <p>Seven draft pathways cover the knee, ankle, wrist and hand, hip, and shoulder. The plan stays fixed to its assigned version, with sport-specific drills where provided and progress tracked over time.</p>
            </div>
            <div className="protocol-grid">
              <div className="protocol-map">
                <div className="protocol-map-head"><span>EXAMPLE · LATERAL ANKLE RECOVERY</span><b>PREVIEW</b></div>
                {[
                  ["01", "Settle symptoms + restore motion", "Walk comfortably · swelling stable"],
                  ["02", "Rebuild strength + balance", "Calf capacity · dynamic control"],
                  ["03", "Restore spring + landing", "Hop · land · absorb force"],
                  ["04", "Return to basketball", "Run · cut · complete practice"],
                ].map(([number, title, gate], index) => (
                  <div className="protocol-map-row" key={number}>
                    <span>{number}</span><div><b>{title}</b><small>{gate}</small></div><em>{index === 0 ? "COMPLETE" : index === 1 ? "CURRENT" : "LOCKED"}</em>
                  </div>
                ))}
              </div>
              <div className="protocol-principles">
                <article><Sparkles /><div><h3>Stay consistent</h3><p>Track logged-day streaks, including check-ins on rest days, and revisit your own recorded progress.</p></div></article>
                <article><ShieldCheck /><div><h3>Safety is part of the product</h3><p>Red flags and worsening responses point the athlete toward professional evaluation.</p></div></article>
                <article><Target /><div><h3>Dates do not unlock sport</h3><p>Milestones and sport-specific tests matter more than simply waiting for the calendar.</p></div></article>
              </div>
            </div>
          </div>
        </section>

        <section className="safety-section">
          <div className="home-shell grid items-center gap-10 lg:grid-cols-[1fr_auto]">
            <div className="flex items-start gap-5">
              <span className="safety-icon"><CircleAlert /></span>
              <div><p className="section-label">KNOW WHEN SELF-MANAGEMENT STOPS</p><h2>A good plan includes an exit.</h2><p>Seonsu is educational recovery guidance—not diagnosis or medical care. Inability to bear weight, deformity, numbness, major swelling, or rapidly worsening symptoms should prompt professional evaluation.</p></div>
            </div>
            <Link href="/dashboard" className="dark-cta">See the safety model <ArrowRight /></Link>
          </div>
        </section>

        <section className="final-cta">
          <div className="home-shell text-center">
            <p className="section-label text-[#087451]">YOUR NEXT SESSION IS CLEAR</p>
            <h2>From “I tweaked something”<br />to “I’m ready again.”</h2>
            <p>Explore the sample recovery experience. The protocols are educational drafts awaiting clinician review. Please use fictional information in the demo.</p>
            <Link href="/dashboard" className="hero-primary mt-8">Open the Seonsu demo <ArrowRight /></Link>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-shell grid gap-8 py-10 md:grid-cols-[1fr_auto] md:items-end">
          <div><div className="home-brand"><span className="home-brand-mark">선</span><span><b>SEONSU</b><small>RETURN WITH PROOF</small></span></div><p>Structured recovery for recreational athletes.</p></div>
          <div className="footer-meta"><span>Educational prototype · Not medical advice</span><span>© 2026 Seonsu</span></div>
        </div>
      </footer>
    </div>
  );
}
