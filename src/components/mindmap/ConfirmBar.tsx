import { CheckFat, ArrowCounterClockwise } from '@phosphor-icons/react';

interface ConfirmBarProps {
    pendingCount: number;
    onConfirm: () => void;
    onRetry: () => void;
}

export function ConfirmBar({ pendingCount, onConfirm, onRetry }: ConfirmBarProps) {
    if (pendingCount === 0) return null;

    return (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 bg-white rounded-2xl shadow-[0_8px_32px_-8px_rgba(0,0,0,0.2)] border border-zinc-200/50 animate-in slide-in-from-bottom-2 duration-300">
            <span className="text-sm font-medium text-zinc-700">
                {pendingCount}개 노드가 추가 대기 중
            </span>
            <div className="flex gap-2">
                <button
                    onClick={onConfirm}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700 active:scale-[0.98] transition-all"
                >
                    <CheckFat size={14} />
                    확정
                </button>
                <button
                    onClick={onRetry}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-zinc-700 border border-zinc-200/50 rounded-lg text-xs font-medium hover:bg-zinc-50 active:scale-[0.98] transition-all"
                >
                    <ArrowCounterClockwise size={14} />
                    다시하기
                </button>
            </div>
        </div>
    );
}
