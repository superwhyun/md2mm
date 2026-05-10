import { useState } from 'react';
import { Warning, CaretDown, CaretUp, ArrowCounterClockwise } from '@phosphor-icons/react';

interface ParseErrorFallbackProps {
    rawResponse: string;
    onRetry: () => void;
}

export function ParseErrorFallback({ rawResponse, onRetry }: ParseErrorFallbackProps) {
    const [showRaw, setShowRaw] = useState(false);

    return (
        <div className="flex flex-col items-center justify-center h-full p-8">
            <div className="w-full max-w-lg bg-white border border-zinc-200/50 rounded-[2.5rem] p-8 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]">
                {/* Header */}
                <div className="flex items-start gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                        <Warning size={20} weight="fill" className="text-amber-500" />
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-zinc-900 tracking-tight">
                            응답을 마인드맵으로 변환할 수 없습니다
                        </h3>
                        <p className="mt-1 text-sm text-zinc-500">
                            LLM이 올바른 JSON 형식으로 응답하지 않았습니다. 원문을 확인하거나 재시도하세요.
                        </p>
                    </div>
                </div>

                {/* Raw Response Toggle */}
                <div className="mt-6 border border-zinc-200/50 rounded-xl overflow-hidden">
                    <button
                        onClick={() => setShowRaw(!showRaw)}
                        className="w-full flex items-center justify-between px-4 py-3 bg-zinc-50/50 hover:bg-zinc-100/50 transition-colors"
                    >
                        <span className="text-sm font-medium text-zinc-700">원문 보기</span>
                        {showRaw ? (
                            <CaretUp size={16} className="text-zinc-400" />
                        ) : (
                            <CaretDown size={16} className="text-zinc-400" />
                        )}
                    </button>
                    {showRaw && (
                        <div className="p-4 bg-zinc-50">
                            <pre className="text-xs text-zinc-600 whitespace-pre-wrap break-all max-h-64 overflow-y-auto">
                                {rawResponse}
                            </pre>
                        </div>
                    )}
                </div>

                {/* Retry Button */}
                <button
                    onClick={onRetry}
                    className="w-full mt-6 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-xl font-medium text-sm hover:bg-blue-700 active:scale-[0.98] transition-all"
                >
                    <ArrowCounterClockwise size={18} />
                    재시도
                </button>
            </div>
        </div>
    );
}
