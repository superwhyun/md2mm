import { X, Warning, ArrowCounterClockwise } from '@phosphor-icons/react';
import type { LLMError } from '../../lib/llm/errors.js';

export interface SynthesisError {
    message: string;
    code: LLMError['code'];
    retryAfter?: number;
}

interface ErrorBannerProps {
    error: SynthesisError;
    countdown?: number | null;
    onDismiss?: () => void;
    onRetry?: () => void;
}

export function ErrorBanner({
    error,
    countdown,
    onDismiss,
    onRetry,
}: ErrorBannerProps) {
    const isRateLimit = error.code === 'rate_limit';

    const getIcon = () => {
        switch (error.code) {
            case 'auth':
                return <Warning size={18} weight="fill" className="text-red-500" />;
            case 'rate_limit':
                return <Warning size={18} weight="fill" className="text-amber-500" />;
            case 'timeout':
                return <Warning size={18} weight="fill" className="text-amber-500" />;
            case 'network':
                return <Warning size={18} weight="fill" className="text-orange-500" />;
            default:
                return <Warning size={18} weight="fill" className="text-red-500" />;
        }
    };

    return (
        <div
            className={`p-3 rounded-xl border ${isRateLimit
                ? 'bg-amber-50/50 border-amber-200/50'
                : 'bg-red-50/50 border-red-200/50'
                }`}
        >
            <div className="flex items-start gap-2">
                {getIcon()}
                <div className="flex-1 min-w-0">
                    <p
                        className={`text-sm ${isRateLimit ? 'text-amber-700' : 'text-red-700'
                            }`}
                    >
                        {error.message}
                    </p>

                    {isRateLimit && countdown !== undefined && countdown !== null ? (
                        <p className="mt-1 text-xs text-amber-600">
                            {countdown}초 후 재시도 가능
                        </p>
                    ) : onRetry ? (
                        <button
                            onClick={onRetry}
                            className="mt-2 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                        >
                            <ArrowCounterClockwise size={14} />
                            재시도
                        </button>
                    ) : null}
                </div>

                {onDismiss && (
                    <button
                        onClick={onDismiss}
                        className="p-1 rounded-md hover:bg-black/5 transition-colors"
                    >
                        <X
                            size={16}
                            className={isRateLimit ? 'text-amber-400' : 'text-red-400'}
                        />
                    </button>
                )}
            </div>
        </div>
    );
}
