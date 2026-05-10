import { useStore } from '../../store/index.js';
import { X, Sparkle, FileCode } from '@phosphor-icons/react';

export function StreamingOverlay() {
    const status = useStore((state) => state.status);
    const streamingText = useStore((state) => state.streamingText);
    const cancelSynthesis = useStore((state) => state.cancelSynthesis);

    if (status !== 'loading' || streamingText === null) return null;

    // 마지막 150자만 보여주기
    const previewText = streamingText.length > 150 
        ? '...' + streamingText.slice(-150)
        : streamingText;

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-6 backdrop-blur-[2px] bg-white/30 transition-all duration-500 animate-in fade-in">
            <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-zinc-200/50 overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
                {/* Header */}
                <div className="p-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center animate-pulse">
                            <Sparkle size={18} weight="fill" className="text-white" />
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-zinc-900">마인드맵 생성 중...</h3>
                            <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-medium">Processing LLM Tokens</p>
                        </div>
                    </div>
                    <button
                        onClick={cancelSynthesis}
                        className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="생성 중단"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-4">
                    <div className="relative h-32 bg-zinc-900 rounded-xl overflow-hidden font-mono text-[11px] leading-relaxed p-4 border border-zinc-800">
                        <div className="absolute top-2 right-2 flex gap-1">
                            <div className="w-2 h-2 rounded-full bg-red-500/50" />
                            <div className="w-2 h-2 rounded-full bg-yellow-500/50" />
                            <div className="w-2 h-2 rounded-full bg-green-500/50" />
                        </div>
                        <div className="text-zinc-500 mb-2 flex items-center gap-1.5 border-b border-zinc-800 pb-2">
                            <FileCode size={14} />
                            <span>raw_stream_output.json</span>
                        </div>
                        <div className="text-zinc-300 break-all whitespace-pre-wrap">
                            {previewText}
                            <span className="w-1.5 h-4 bg-blue-500 inline-block align-middle ml-0.5 animate-pulse" />
                        </div>
                        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-zinc-900 to-transparent pointer-events-none" />
                    </div>

                    <div className="space-y-2">
                        <div className="flex justify-between text-xs text-zinc-500 mb-1">
                            <span>구조 분석 및 시각화 진행률</span>
                            <span className="text-blue-600 font-medium animate-pulse">수신 중...</span>
                        </div>
                        <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 w-[60%] animate-[shimmer_2s_infinite] bg-gradient-to-r from-blue-500 via-blue-400 to-blue-500 bg-[length:200%_100%]" />
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-zinc-50/50 border-t border-zinc-100 flex justify-center">
                    <p className="text-[11px] text-zinc-400 text-center">
                        인공지능이 문서를 분석하여 구조화된 마인드맵을 생성하고 있습니다.<br/>
                        데이터 양에 따라 10~30초 정도 소요될 수 있습니다.
                    </p>
                </div>
            </div>
        </div>
    );
}

// Tailind-like animations for vanilla CSS (should be in index.css but keeping simple here if possible)
// Shimmer effect
const style = document.createElement('style');
style.textContent = `
    @keyframes shimmer {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
    }
`;
document.head.appendChild(style);
