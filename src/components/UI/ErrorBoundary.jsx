import React from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary caught an error]', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.href = '/';
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[50vh] flex items-center justify-center p-6">
          <div className="bg-white rounded-[20px] p-8 border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.08)] max-w-lg w-full text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center mx-auto mb-4 shadow-xs">
              <AlertCircle className="w-7 h-7" />
            </div>

            <h2 className="text-xl font-black text-slate-900 tracking-tight mb-2">
              Workspace Encountered an Error
            </h2>
            <p className="text-xs text-slate-500 font-medium mb-6 leading-relaxed">
              We encountered an issue rendering this section. Your business data remains safe and saved on the server.
            </p>

            <div className="flex gap-3 justify-center mb-5">
              <button
                onClick={this.handleReload}
                className="btn-gold rounded-full px-5 py-2.5 text-xs font-bold cursor-pointer flex items-center gap-2 shadow-[0_4px_14px_rgba(1,39,55,0.25)]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Page</span>
              </button>
              <button
                onClick={this.handleReset}
                className="btn-outline rounded-full px-5 py-2.5 text-xs font-bold cursor-pointer flex items-center gap-2"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Go to Dashboard</span>
              </button>
            </div>

            {this.state.error && (
              <details className="text-left bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-[11px] text-slate-600 font-mono overflow-auto max-h-40">
                <summary className="font-bold text-slate-700 cursor-pointer font-sans mb-1">
                  Technical Details (Click to expand)
                </summary>
                <p className="text-rose-600 font-bold mb-1">{String(this.state.error)}</p>
                {this.state.errorInfo?.componentStack && (
                  <pre className="text-[10px] text-slate-500 whitespace-pre-wrap">{this.state.errorInfo.componentStack}</pre>
                )}
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
