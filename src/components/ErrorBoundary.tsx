import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  componentDidCatch(error: Error) {
    console.error('SAUBHAGYA EMPORIUM UI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container section-pad" style={{ textAlign: 'center', maxWidth: 540 }}>
          <span className="eyebrow centered">Atelier Notice</span>
          <h2 className="display-title" style={{ fontSize: 38, marginBottom: 12 }}>
            We encountered a brief interruption
          </h2>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 24 }}>{this.state.message}</p>
          <button
            className="btn btn-maroon"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              window.location.href = '/';
            }}
          >
            Return to Showroom
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
