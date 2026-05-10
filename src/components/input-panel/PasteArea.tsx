import { useRef } from 'react';
import { toast } from '../../lib/toast.js';
import { useStore } from '../../store/index.js';

export function PasteArea() {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const { addInput } = useStore();

    const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        e.preventDefault();

        const content = e.clipboardData.getData('text');
        const trimmed = content.trim();

        if (!trimmed) return;

        // 길이 경고 (5000자 초과)
        if (trimmed.length > 5000) {
            toast.warning('5,000자를 초과했습니다. 내용이 길어 처리에 시간이 걸릴 수 있습니다.');
        }

        try {
            addInput(trimmed);
            // textarea 초기화
            if (textareaRef.current) {
                textareaRef.current.value = '';
            }
        } catch (error) {
            if (error instanceof Error && error.message === 'DUPLICATE_CONTENT') {
                toast.error('이미 동일한 내용이 추가되어 있습니다.');
            } else {
                toast.error('입력 추가 중 오류가 발생했습니다.');
            }
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        // Ctrl+V / Cmd+V는 기본 동작으로 처리 (onPaste로 처리됨)
        if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
            return;
        }

        // 다른 키 입력은 막지 않음 (placeholder 효과를 위해)
    };

    return (
        <div className="p-4 border-b border-zinc-200/50">
            <div className="relative">
                <textarea
                    ref={textareaRef}
                    onPaste={handlePaste}
                    onKeyDown={handleKeyDown}
                    placeholder="여기에 LLM 결과를 붙여넣으세요..."
                    className="w-full h-24 px-3 py-2 bg-white border border-zinc-200/50 rounded-xl text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
                />
                <div className="absolute bottom-2 right-2 text-xs text-zinc-400">
                    Ctrl+V / Cmd+V
                </div>
            </div>
        </div>
    );
}
