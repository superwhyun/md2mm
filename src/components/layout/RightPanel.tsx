import { useRef, useState } from 'react';
import MindElixir from 'mind-elixir';
import { useStore } from '../../store/index.js';
import { MindMapCanvas } from '../mindmap/MindMapCanvas.js';
import { MindMapControls } from '../mindmap/MindMapControls.js';
import { MindMapSearch } from '../mindmap/MindMapSearch.js';
import { EmptyState } from '../ui/EmptyState.js';
import { ParseErrorFallback } from '../synthesis/ParseErrorFallback.js';
import { useUndoRedoShortcut } from '../../hooks/useUndoRedoShortcut.js';
import { StreamingOverlay } from '../mindmap/StreamingOverlay.js';

export function RightPanel() {
    const {
        data,
        status,
        rawResponse,
        parseError,
        startSynthesis,
        undo,
        redo,
        undoStack,
        redoStack
    } = useStore();

    const mindRef = useRef<InstanceType<typeof MindElixir> | null>(null);

    // Undo/Redo 키보드 단축키
    useUndoRedoShortcut({
        onUndo: undo,
        onRedo: redo,
        enabled: !!data,
    });

    // 파싱 에러 시 fallback UI
    if (status === 'error' && parseError && rawResponse) {
        return (
            <ParseErrorFallback
                rawResponse={rawResponse}
                onRetry={startSynthesis}
            />
        );
    }

    // 마인드맵 데이터가 있을 때
    if (data) {
        return (
            <div className="relative w-full h-full">
                <MindMapCanvas
                    data={data}
                    mindRef={mindRef}
                />
                <MindMapControls
                    mindRef={mindRef}
                    canUndo={undoStack.length > 0}
                    canRedo={redoStack.length > 0}
                    onUndo={undo}
                    onRedo={redo}
                />
                <MindMapSearch mindRef={mindRef} />
                <StreamingOverlay />
            </div>
        );
    }

    // 기본 empty state
    return (
        <div className="relative w-full h-full">
            <EmptyState
                variant="mindmap"
                title="마인드맵이 여기에 표시됩니다"
                description={[
                    '왼쪽에 내용을 입력하고',
                    'Synthesize를 눌러주세요',
                ]}
            />
            <StreamingOverlay />
        </div>
    );
}
