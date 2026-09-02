import { Link } from 'react-router-dom'
import { Reveal } from '../components/motion'

export function IntakeSuccess() {
  const assessment = sessionStorage.getItem('dietplus.assessment')

  return (
    <main className="container page" style={{ maxWidth: 640 }}>
      <Reveal>
        <div className="card" style={{ textAlign: 'center' }}>
          <h2>Assessment submitted</h2>
          <p className="muted" style={{ margin: '12px auto 24px', maxWidth: 460 }}>
            {assessment
              ? 'Your clinical data has been recorded. A dietitian has been notified and will begin mapping your 7-day plan.'
              : 'Your assessment has been recorded and forwarded to the clinical team.'}
          </p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <Link to="/" className="btn btn-secondary">
              Back to home
            </Link>
          </div>
        </div>
      </Reveal>
    </main>
  )
}
