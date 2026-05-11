import { useState, useEffect } from 'react';
import { Trash } from '@phosphor-icons/react';
import { PasteArea } from '../input-panel/PasteArea.js';
import { useStore } from '../../store/index.js';
import { useSubmitHandler } from '../../hooks/useSubmitHandler.js';
import { clearAll } from '../../lib/db.js';
import { toast } from '../../lib/toast.js';

export function LeftPanel() {
    const { inputText, setInputText, data, reset } = useStore();
    const { handleSubmit, hasExistingMindmap } = useSubmitHandler();
    const [mindmapExists, setMindmapExists] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // 앱 시작 시 IndexedDB 마인드맵 존재 여부 확인
    useEffect(() => {
        hasExistingMindmap().then(setMindmapExists);
    }, [hasExistingMindmap, data]);

    const onSubmit = async () => {
        if (submitting) return;
        setSubmitting(true);
        try {
            await handleSubmit();
            // 제출 후 상태 갱신
            hasExistingMindmap().then(setMindmapExists);
        } finally {
            setSubmitting(false);
        }
    };

    const handleReset = async () => {
        const confirmed = window.confirm(
            '새 마인드맵을 시작합니다. 현재 마인드맵이 삭제됩니다.'
        );
        if (!confirmed) return;

        await clearAll();
        reset();
        setMindmapExists(false);
        toast.success('초기화되었습니다.');
    };

    const buttonText = mindmapExists ? '추가하기' : '마인드맵 생성';

    return (
        <div className="flex flex-col h-full">
            <PasteArea
                value={inputText}
                onChange={setInputText}
                onSubmit={onSubmit}
                disabled={submitting}
                placeholder={mindmapExists
                    ? '추가할 텍스트를 입력하세요...'
                    : '텍스트를 입력하고 제출하면 마인드맵이 생성됩니다...'
                }
                buttonText={buttonText}
            />

            {/* 초기화 버튼 */}
            {mindmapExists && (
                <div className="p-4 border-t border-zinc-200/50">
                    <button
                        onClick={handleReset}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-red-200/50 rounded-xl text-sm text-red-600 hover:bg-red-50/50 transition-colors"
                    >
                        <Trash size={16} />
                        마인드맵 초기화
                    </button>
                </div>
            )}
        </div>
    );
}
