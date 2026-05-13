import { useRef, useCallback } from 'react';
import MindElixir from 'mind-elixir';
import { useStore } from '../../store/index.js';
import { MindMapCanvas } from '../mindmap/MindMapCanvas.js';
import { MindMapControls } from '../mindmap/MindMapControls.js';
import { MindMapSearch } from '../mindmap/MindMapSearch.js';
import { EmptyState } from '../ui/EmptyState.js';
import { ConfirmBar } from '../mindmap/ConfirmBar.js';
import { MergeBar } from '../mindmap/MergeBar.js';
import { StreamingOverlay } from '../mindmap/StreamingOverlay.js';
import { useUndoRedoShortcut } from '../../hooks/useUndoRedoShortcut.js';
import { useMergeHandler } from '../../hooks/useMergeHandler.js';
import { countPendingNodes } from '../../store/mindmapSlice.js';
import { saveMindmap } from '../../lib/db.js';
import { toast } from '../../lib/toast.js';

export function RightPanel() {
    const {
        data,
        undo,
        redo,
        undoStack,
        redoStack,
        confirmPendingNodes,
        removePendingNodes,
        inputText,
        settings,
        providers,
        selectedNodeIds,
        mergePending,
        clearNodeSelection,
    } = useStore();

    const handleClearSelection = useCallback(() => {
        clearNodeSelection();
        const mind = (window as unknown as { __mindElixir?: { unselectNodes: () => void } }).__mindElixir;
        if (mind) mind.unselectNodes();
    }, [clearNodeSelection]);

    const mindRef = useRef<InstanceType<typeof MindElixir> | null>(null);

    const { isMerging, handleMerge, handleConfirm: handleMergeConfirm, handleCancel } = useMergeHandler();

    useUndoRedoShortcut({
        onUndo: undo,
        onRedo: redo,
        enabled: !!data,
    });

    const pendingCount = data ? countPendingNodes(data) : 0;

    const handleConfirm = useCallback(async () => {
        confirmPendingNodes();
        const state = useStore.getState();
        if (state.data) {
            await saveMindmap(state.data);
        }
        toast.success('변경사항이 확정되었습니다.');
    }, [confirmPendingNodes]);

    const handleRetry = useCallback(async () => {
        removePendingNodes();
        const strongProviderId = settings.strongModelId || settings.defaultProviderId;
        const provider = providers.find((p) => p.id === strongProviderId);
        if (!provider) {
            toast.error('Provider를 설정해주세요.');
            return;
        }
        try {
            const { buildSubtree } = await import('../../lib/mindmap/subtreeBuilder.js');
            const { placeSubtree } = await import('../../lib/mindmap/nodePlacer.js');
            const subtree = await buildSubtree(inputText, provider);
            const placement = await placeSubtree(subtree, settings);
            useStore.getState().addPendingSubtree(placement.targetNodeId, subtree);
            toast.success('서브트리가 다시 생성되었습니다.');
        } catch {
            toast.error('재시도 실패');
        }
    }, [removePendingNodes, settings, providers, inputText]);

    if (data) {
        return (
            <div className="relative w-full h-full">
                <MindMapCanvas data={data} mindRef={mindRef} />
                <MindMapControls
                    mindRef={mindRef}
                    canUndo={undoStack.length > 0}
                    canRedo={redoStack.length > 0}
                    onUndo={undo}
                    onRedo={redo}
                />
                <MindMapSearch mindRef={mindRef} />
                <ConfirmBar
                    pendingCount={pendingCount}
                    onConfirm={handleConfirm}
                    onRetry={handleRetry}
                />
                <MergeBar
                    selectedCount={selectedNodeIds.length}
                    mergePending={mergePending}
                    isMerging={isMerging}
                    elevated={pendingCount > 0}
                    onMerge={handleMerge}
                    onConfirm={handleMergeConfirm}
                    onCancel={handleCancel}
                    onClearSelection={handleClearSelection}
                />
                <StreamingOverlay />
            </div>
        );
    }

    return (
        <div className="relative w-full h-full">
            <EmptyState
                variant="mindmap"
                title="마인드맵이 여기에 표시됩니다"
                description={[
                    '왼쪽에 텍스트를 입력하고',
                    '제출 버튼을 눌러주세요',
                ]}
            />
            <StreamingOverlay />
        </div>
    );
}
