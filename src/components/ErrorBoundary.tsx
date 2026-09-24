import { Component, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles } from './Sparkles'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error): void {
    console.error('[page-error]', error)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    const isChunkError =
      /chunk|dynamically imported|Loading CSS chunk/i.test(error.message)

    return (
      <main className="container page" style={{ maxWidth: 520, textAlign: 'center' }}>
        <div className="card">
          <h2>{isChunkError ? 'A new version is available' : 'Something went wrong'}</h2>
          <p className="muted" style={{ margin: '12px 0 24px' }}>
            {isChunkError
              ? 'This page was updated — reload to get the latest version.'
              : 'This page hit an unexpected error. Reloading usually fixes it.'}
          </p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              <Sparkles />
              Reload page
            </button>
            <Link to="/" className="btn btn-secondary">
              Go home
            </Link>
          </div>
        </div>
      </main>
    )
  }
}
