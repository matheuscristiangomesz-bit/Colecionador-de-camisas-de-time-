import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getFriendlyErrorMessage } from '../lib/firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: getFriendlyErrorMessage(error),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled application error:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#08101f] text-[#eef1f8] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#101b31] border border-[#233252] rounded-xl p-8 text-center">
            <h1 className="text-3xl font-bold tracking-tight text-[#d9b45b] mb-3">
              Algo saiu do esperado
            </h1>
            <p className="text-[#93a0bd] text-sm leading-relaxed mb-6">
              {this.state.message || 'Ocorreu um erro inesperado ao carregar seu acervo.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#d9b45b] text-[#08101f] font-semibold text-sm rounded-lg hover:bg-[#e6c675] transition-colors cursor-pointer whitespace-nowrap"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
