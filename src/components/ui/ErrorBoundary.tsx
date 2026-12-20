import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ErrorBanner } from './ErrorBanner'

/** Keeps the header and navigation usable if one screen fails to draw. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Screen failed to draw:', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <ErrorBanner message="This screen could not be shown." onRetry={() => this.setState({ failed: false })} />
  }
}
