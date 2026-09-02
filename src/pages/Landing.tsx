import { Link } from 'react-router-dom'
import { HeroEntrance, Reveal, Stagger, StaggerItem } from '../components/motion'
import { HeroVisual } from '../components/HeroVisual'

const SERVICES = [
  {
    title: 'Personalised Plans',
    body: 'Every plan is built from your measured anthropometrics and medical profile — never generic templates.',
  },
  {
    title: 'Evidence-Based',
    body: 'Standard clinical guidance is embedded into every document: hydration targets, oil limits, and micronutrient anchors.',
  },
  {
    title: 'Clinician-Reviewed',
    body: 'A licensed dietitian maps and validates your 7-day schedule before a precise PDF is generated.',
  },
]

export function Landing() {
  return (
    <main>
      <section className="hero">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        <div className="hero-grid-overlay" />

        <div className="container hero-grid">
          <div>
            <HeroEntrance delay={0.15}>
              <h1>
                Eat Better.{' '}
                <span className="gradient-text-dark">Live Healthier.</span>
              </h1>
            </HeroEntrance>
            <HeroEntrance delay={0.28}>
              <p className="lede">
                Personalised clinical nutrition plans, designed by a licensed
                dietitian and delivered as a precise 7-day meal schedule.
              </p>
            </HeroEntrance>
            <HeroEntrance delay={0.4}>
              <div className="hero-actions">
                <Link to="/pricing" className="btn btn-primary btn-lg">
                  Select Your Plan
                </Link>
                <Link to="/about" className="btn btn-lg btn-secondary">
                  Meet your dietitian
                </Link>
              </div>
            </HeroEntrance>
            <HeroEntrance delay={0.55}>
              <div className="trust-bar">
                <span>
                  <strong>3 meals + snack</strong> daily
                </span>
                <span>
                  <strong>7-day</strong> plan
                </span>
                <span>
                  <strong>Clinician</strong>-reviewed
                </span>
              </div>
            </HeroEntrance>
          </div>

          <HeroEntrance delay={0.35}>
            <HeroVisual />
          </HeroEntrance>
        </div>
      </section>

      <section className="container page">
        <Reveal>
          <div className="section-title" style={{ maxWidth: 560 }}>
            <h2>
              A <span className="gradient-text-dark">deterministic</span> path
              from assessment to plan.
            </h2>
          </div>
        </Reveal>

        <Stagger className="grid grid-3">
          {SERVICES.map((s, i) => (
            <StaggerItem key={s.title}>
              <div className="feature-card">
                <div className="feature-num">{String(i + 1).padStart(2, '0')}</div>
                <h3 style={{ marginTop: 14 }}>{s.title}</h3>
                <p className="muted" style={{ marginTop: 10 }}>
                  {s.body}
                </p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="container page" style={{ paddingTop: 0 }}>
        <Reveal>
          <div className="cta-band">
            <h2>Ready to take control of your nutrition?</h2>
            <p>
              Pay securely, complete a short clinical intake, and your dietitian
              begins building your plan.
            </p>
            <Link to="/pricing" className="btn btn-primary btn-lg">
              Select Your Plan
            </Link>
          </div>
        </Reveal>
      </section>
    </main>
  )
}
