import { GitMerge, CheckFat, X } from '@phosphor-icons/react';

interface MergeBarProps {
    selectedCount: number;
    mergePending: boolean;
    isMerging: boolean;
    onMerge: () => void;
    onConfirm: () => void;
    onCancel: () => void;
    onClearSelection: () => void;
}

export function MergeBar({
    selectedCount,
    mergePending,
    isMerging,
    onMerge,
    onConfirm,
    onCancel,
    onClearSelection,
}: MergeBarProps) {
    if (selectedCount < 2 && !mergePending) return null;

    // 결과 확정 모드
    if (mergePending) {
        return (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 bg-white rounded-2xl shadow-[0_8px_32px_-8px_rgba(0,0,0,0.2)] border border-zinc-200/50 animate-in slide-in-from-bottom-2 duration-300">
                <span className="text-sm font-medium text-zinc-700">
                    합병 결과를 확인하세요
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
                        onClick={onCancel}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-zinc-700 border border-zinc-200/50 rounded-lg text-xs font-medium hover:bg-zinc-50 active:scale-[0.98] transition-all"
                    >
                        <X size={14} />
                        취소
                    </button>
                </div>
            </div>
        );
    }

    // 선택 모드
    return (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 bg-white rounded-2xl shadow-[0_8px_32px_-8px_rgba(0,0,0,0.2)] border border-zinc-200/50 animate-in slide-in-from-bottom-2 duration-300">
            <span className="text-sm font-medium text-zinc-700">
                {selectedCount}개 노드 선택됨
            </span>
            <div className="flex gap-2">
                <button
                    onClick={onMerge}
                    disabled={isMerging}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    <GitMerge size={14} />
                    {isMerging ? '합병 중...' : '합병'}
                </button>
                <button
                    onClick={onClearSelection}
                    disabled={isMerging}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-zinc-700 border border-zinc-200/50 rounded-lg text-xs font-medium hover:bg-zinc-50 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    <X size={14} />
                    선택 해제
                </button>
            </div>
        </div>
    );
}
