import { Component, ErrorInfo, ReactNode } from 'react';
import { Warning } from '@phosphor-icons/react';

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
}

interface State {
    hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(): State {
        return { hasError: true };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
        console.error('ErrorBoundary caught an error:', error, errorInfo);
    }

    handleReload = (): void => {
        window.location.reload();
    };

    render(): ReactNode {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <div
                    className="flex flex-col items-center justify-center min-h-screen p-8"
                    style={{ backgroundColor: 'var(--color-bg)' }}
                >
                    <div
                        className="max-w-sm w-full p-8 rounded-[2.5rem] text-center border border-zinc-200/50"
                        style={{
                            backgroundColor: 'var(--color-surface)',
                            boxShadow: 'var(--shadow)',
                        }}
                    >
                        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-red-50 flex items-center justify-center">
                            <Warning size={32} weight="duotone" className="text-red-500" />
                        </div>
                        <h1
                            className="text-xl font-semibold mb-3 tracking-tight"
                            style={{ color: 'var(--color-text)' }}
                        >
                            앱에 오류가 발생했습니다
                        </h1>
                        <p className="mb-6 text-sm leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
                            새로고침 해주세요
                        </p>
                        <button
                            onClick={this.handleReload}
                            className="w-full px-6 py-2.5 rounded-xl font-medium text-white transition-all active:scale-[0.98]"
                            style={{
                                backgroundColor: 'var(--color-accent)',
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = 'var(--color-accent-hover)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = 'var(--color-accent)';
                            }}
                        >
                            새로고침
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
