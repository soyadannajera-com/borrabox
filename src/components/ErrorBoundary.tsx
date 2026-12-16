import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'Ocurrió un inconveniente al cargar la página.';
    if (error?.message) {
      try {
        const parsed = JSON.parse(error.message);
        if (parsed?.error) {
          readable = parsed.error.includes('Quota exceeded')
            ? 'Se alcanzó el límite diario de lectura o escritura de la base de datos. Inténtalo nuevamente mañana.'
            : 'No fue posible completar la operación con la base de datos en este momento.';
        }
      } catch {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center px-6 bg-[#FAF8F5] text-[#222222] dark:bg-[#1A1816] dark:text-[#E0D8CC]">
          <div className="max-w-md w-full bg-[#FFFFFF] dark:bg-[#24211E] border border-[#E6E2D8] dark:border-[#36312B] p-8">
            <h1 className="font-literary text-2xl font-semibold mb-3">
              Pausa inesperada en Borrabox
            </h1>
            <p className="text-sm leading-relaxed text-[#5C564D] dark:text-[#A89E90] mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#B85D43] text-[#FAF8F5] hover:bg-[#A04E37] transition-colors cursor-pointer"
            >
              Recargar biblioteca
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
