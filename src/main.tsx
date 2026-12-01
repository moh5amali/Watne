import {Component, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{children: ReactNode}, ErrorBoundaryState> {
  state: ErrorBoundaryState = {hasError: false};

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center bg-[#e6eae8] p-6 text-slate-900"
        >
          <div className="max-w-md w-full bg-[#f4f6f5] border border-[#bec8c3] rounded-2xl p-6 text-center space-y-4 shadow-sm">
            <h1 className="text-lg font-extrabold">حدث خطأ غير متوقع أثناء تحميل الصفحة</h1>
            <p className="text-sm text-slate-700">
              يمكنك إعادة تحميل الصفحة أو مسح التخزين المؤقت للمتصفح للمتابعة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-bold hover:bg-teal-800 cursor-pointer"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
