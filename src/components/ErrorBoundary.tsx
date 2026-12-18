import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Keep error handling silent in UI and allow clean recovery.
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0B0D] px-6 text-center text-[#EAE6DF]">
          <h1 className="font-serif text-2xl font-bold text-[#FAF7F2]">
            記録の読み込みに失敗しました
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#A39D93]">
            接続が一時的に途切れた可能性があります。画面を再読み込みしてもう一度お試しください。
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-6 bg-[#B91C1C] px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#DC2626]"
          >
            ページを再読み込み
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
