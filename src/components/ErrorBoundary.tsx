import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { hasError: boolean }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary:', error, info)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="min-h-screen bg-ivory text-ink flex items-center justify-center p-6">
        <div className="card p-8 max-w-md text-center space-y-4">
          <h1 className="font-display text-4xl font-bold">Une erreur est survenue</h1>
          <p className="text-sm text-muted">Rechargez la page pour reprendre votre visite.</p>
          <button type="button" className="btn btn-primary w-full" onClick={() => window.location.reload()}>
            Recharger la page
          </button>
        </div>
      </div>
    )
  }
}
