import { Link } from 'react-router-dom'
import { Reveal } from '../components/motion'
import { DIETITIAN } from '../lib/dietitian'

const CHANNELS = [
  {
    name: 'Instagram',
    handle: '@dietandnutriplus',
    href: 'https://instagram.com/dietandnutriplus',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
      </svg>
    ),
  },
  {
    name: 'Email',
    handle: DIETITIAN.email,
    href: `mailto:${DIETITIAN.email}`,
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
        <polyline points="22,6 12,13 2,6"/>
      </svg>
    ),
  },
  {
    name: 'Phone',
    handle: DIETITIAN.phone,
    href: `tel:${DIETITIAN.phone.replace(/\s/g, '')}`,
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
      </svg>
    ),
  },
  {
    name: 'WhatsApp',
    handle: DIETITIAN.whatsapp,
    href: `https://wa.me/${DIETITIAN.whatsapp.replace(/[+\s]/g, '')}`,
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
      </svg>
    ),
  },
]

export function Contact() {
  return (
    <main className="container page contact-page">
      <Reveal>
        <div className="contact-header">
          <h1>Let&apos;s talk</h1>
          <p className="contact-sub">
            Questions about your nutrition goals? Ready to start?
            <br />
            Reach out — we respond within 24 hours.
          </p>
        </div>
      </Reveal>

      <Reveal delay={0.12}>
        <div className="contact-channels">
          {CHANNELS.map((ch) => (
            <a
              key={ch.name}
              href={ch.href}
              target={ch.name === 'Instagram' ? '_blank' : undefined}
              rel={ch.name === 'Instagram' ? 'noopener noreferrer' : undefined}
              className="contact-row"
            >
              <span className="contact-row-icon">{ch.icon}</span>
              <span className="contact-row-body">
                <span className="contact-row-name">{ch.name}</span>
                <span className="contact-row-handle">{ch.handle}</span>
              </span>
              <svg className="contact-row-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"/>
                <polyline points="12 5 19 12 12 19"/>
              </svg>
            </a>
          ))}
        </div>
      </Reveal>

      <Reveal delay={0.2}>
        <div className="contact-footer">
          <p>
            Prefer a structured plan?{' '}
            <Link to="/pricing">View pricing</Link>
          </p>
        </div>
      </Reveal>
    </main>
  )
}
