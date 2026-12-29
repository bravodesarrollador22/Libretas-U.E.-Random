import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(): void {
    // Error handled gracefully by fallback UI
  }

  private handleReload = () => {
    window.location.reload();
  };

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F1F2EF] px-4 text-slate-900">
          <div className="w-full max-w-md rounded-lg border border-slate-300 bg-white p-7 text-center shadow-sm">
            <h1 className="font-doc text-xl font-bold text-slate-900">
              Ocurrió un problema inesperado
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              La página encontró un error al mostrarse. Sus libretas guardadas siguen seguras en este navegador.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 inline-flex items-center justify-center rounded-md bg-[#1E3A5F] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#162C49]"
            >
              Recargar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
