import { useState, useEffect } from 'react';
import { Trash } from '@phosphor-icons/react';
import { PasteArea } from '../input-panel/PasteArea.js';
import { useStore } from '../../store/index.js';
import { useSubmitHandler } from '../../hooks/useSubmitHandler.js';
import { clearAll } from '../../lib/db.js';
import { countPendingNodes } from '../../store/mindmapSlice.js';
import { toast } from '../../lib/toast.js';

export function LeftPanel() {
    const { inputText, setInputText, data, reset, settings, updateSettings } = useStore();
    const { handleSubmit, hasExistingMindmap } = useSubmitHandler();
    const [mindmapExists, setMindmapExists] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        hasExistingMindmap().then(setMindmapExists);
    }, [hasExistingMindmap, data]);

    const pendingCount = data ? countPendingNodes(data) : 0;
    const isBlocked = pendingCount > 0;

    const onSubmit = async () => {
        if (submitting || isBlocked) return;
        setSubmitting(true);
        try {
            await handleSubmit();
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
                disabled={submitting || isBlocked}
                placeholder={isBlocked
                    ? '먼저 대기 중인 변경사항을 확정 또는 취소하세요...'
                    : mindmapExists
                        ? '추가할 텍스트를 입력하세요...'
                        : '텍스트를 입력하고 제출하면 마인드맵이 생성됩니다...'
                }
                buttonText={isBlocked ? '대기 중...' : buttonText}
            />

            {/* Depth selector */}
            <div className="px-4 pb-2">
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <span>깊이</span>
                    <select
                        value={settings.maxDepth}
                        onChange={(e) => updateSettings({ maxDepth: parseInt(e.target.value) })}
                        className="px-2 py-1 bg-white border border-zinc-200/50 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                        <option value="2">1단계</option>
                        <option value="3">2단계</option>
                        <option value="4">3단계 (기본)</option>
                        <option value="5">4단계</option>
                    </select>
                    <span className="text-zinc-400">(제목 제외)</span>
                </div>
            </div>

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
