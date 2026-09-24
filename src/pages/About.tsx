import { Link } from 'react-router-dom'
import { DIETITIAN } from '../lib/dietitian'
import { HeroEntrance, Reveal } from '../components/motion'
import { Card } from '../components/ui'
import { Sparkles } from '../components/Sparkles'
import dietitianImg from '../assets/dietitian.jpg'

const firstName = DIETITIAN.name.split(' ')[0]

const STATS = [
  { label: 'Licence', value: 'IDN · 2024' },
  { label: 'Experience', value: '6+ years' },
]

export function About() {
  return (
    <main>
      <section className="hero about-hero">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="hero-grid-overlay" />

        <div className="container hero-grid about-hero-grid">
          <HeroEntrance delay={0.1}>
            <div className="avatar-frame">
              <img src={dietitianImg} alt={`Portrait of ${DIETITIAN.name}`} />
            </div>
          </HeroEntrance>

          <div>
            <HeroEntrance delay={0.25}>
              <h1>{DIETITIAN.name}</h1>
            </HeroEntrance>
            <HeroEntrance delay={0.35}>
              <p className="lede">
                {DIETITIAN.title}
              </p>
              <p className="muted about-bio">{DIETITIAN.bio}</p>
            </HeroEntrance>
            <HeroEntrance delay={0.5}>
              <div className="hero-actions">
                <a href={`mailto:${DIETITIAN.email}`} className="btn btn-primary btn-lg">
                  <Sparkles />
                  Email {firstName}
                </a>
              </div>
            </HeroEntrance>
          </div>
        </div>
      </section>

      <section className="container page">
        <ul className="grid grid-3 unstyled-list">
          {STATS.map((stat, i) => (
            <Reveal as="li" key={`${stat.label}-${i}`} delay={i * 0.08}>
              <Card flat>
                <div className="muted small">{stat.label}</div>
                <div className="stat">{stat.value}</div>
              </Card>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="container page page-no-pt">
        <div className="grid grid-2 align-start">
          <Reveal>
            <div>
              <h2>Areas of focus</h2>
              <ul className="chip-set unstyled-list mt-20">
                {DIETITIAN.specialties.map((s, i) => (
                  <li className="chip on" key={`${s}-${i}`}>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <div>
              <h2>Credentials</h2>
              <div className="stack mt-20">
                <Card flat title={DIETITIAN.education.degree} subtitle={`${DIETITIAN.education.school} · ${DIETITIAN.education.location} · ${DIETITIAN.education.period}`} />
                <ul className="info-stack unstyled-list">
                  {DIETITIAN.memberships.map((m, i) => (
                    <li className="info-card" key={`${m.name}-${i}`}>
                      <strong>{m.name}</strong>
                      {m.detail && <span> — {m.detail}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="container page page-no-pt">
        <div className="grid grid-2 align-start">
          <div>
            <Reveal>
              <div className="section-title about-section-title">
                <h2>Clinical career</h2>
              </div>
            </Reveal>
            <Reveal>
              <ul className="career-list unstyled-list">
                {DIETITIAN.experience.map((job) => (
                  <li className="career-item" key={`${job.org}-${job.period}`}>
                    <div className="career-body">
                      <div className="career-role">{job.role}</div>
                      <div className="career-org">
                        {job.org} · {job.location}
                      </div>
                    </div>
                    <div className="career-period">{job.period}</div>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <div>
            <Reveal delay={0.1}>
              <div className="section-title about-section-title">
                <h2>Conferences</h2>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <ul className="career-list unstyled-list">
                {DIETITIAN.conferences.map((c, i) => (
                  <li className="career-item" key={`${c.name}-${i}`}>
                    <div className="career-body">
                      <div className="career-role">{c.name}</div>
                      <div className="career-org">{c.location}</div>
                    </div>
                    <div className="career-period">{c.year}</div>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="container page page-no-pt">
        <Reveal>
          <div className="cta-band">
            <h2>Work with a dietitian who builds your plan around you</h2>
            <p>
              Select a plan, complete your clinical assessment, and {firstName} will
              prepare your personalised 7-day meal plan.
            </p>
            <Link to="/pricing" className="btn btn-primary btn-lg">
              <Sparkles />
              Select Your Plan
            </Link>
          </div>
        </Reveal>
      </section>
    </main>
  )
}
