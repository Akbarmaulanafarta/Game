import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan saat memuat permainan.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Elaria runtime error:', error, info);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#1c2e1e] p-6 text-center text-[#fdf3dc]">
          <div className="parchment-panel flex max-w-sm flex-col items-center gap-3 rounded-xl p-6">
            <h1 className="font-pixel text-base text-[#3a2415]">Gagal Memuat Elaria</h1>
            <p className="text-xs leading-relaxed text-[#5c3d26]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="leaf-button mt-1 rounded-lg px-5 py-2 text-xs font-bold"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
