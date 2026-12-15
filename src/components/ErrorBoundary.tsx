import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Wiyn Finance ErrorBoundary caught:', error, errorInfo);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while syncing your financial workspace.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Your session lacks permission for this action. Please verify your email or sign in again.';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendly = 'Daily database quota reached. Please try again tomorrow or upgrade your Firebase plan.';
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#07131C] text-[#F5F7FA] p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#17232F] border border-white/10 p-6 shadow-2xl space-y-4">
            <div className="w-11 h-11 rounded-xl bg-[#FF647C]/15 text-[#FF647C] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h1 className="text-lg font-semibold">Workspace Recovery</h1>
            <p className="text-sm text-[#8998A8] leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#32E6A0] text-[#07131C] font-semibold text-sm hover:opacity-90 transition-opacity cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
