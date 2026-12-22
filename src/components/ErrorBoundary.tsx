import { Component, type ReactNode } from 'react'

/** Last line of defence: a crash shows a way out instead of a black screen. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="grid min-h-dvh place-items-center bg-bg px-6 text-center text-text">
        <div>
          <p className="display mb-3 text-5xl">Something glitched</p>
          <p className="mb-6 text-muted">Even the real you hits a bug sometimes. Your sessions are saved.</p>
          <button className="btn btn-primary" onClick={() => (location.hash = '#/', location.reload())}>
            Back to home
          </button>
        </div>
      </div>
    )
  }
}
