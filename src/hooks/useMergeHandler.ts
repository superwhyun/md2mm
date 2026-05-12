import { useCallback, useState } from 'react';
import { useStore } from '../store/index.js';
import { callLLM } from '../lib/llm/client.js';
import { buildMergePrompt } from '../lib/llm/mergePrompt.js';
import { parseMergeResponse } from '../lib/llm/mergePrompt.js';
import { toast } from '../lib/toast.js';
import type { MindMapNode } from '../types/index.js';
import type { MergeInput } from '../lib/llm/mergePrompt.js';

export type UseMergeHandlerReturn = {
    isMerging: boolean;
    handleMerge: () => Promise<void>;
    handleConfirm: () => void;
    handleCancel: () => void;
};

const generateId = () => Math.random().toString(36).substring(2, 15);

type MergeChildNode = { topic: string; children?: MergeChildNode[] };

function assignIds(node: MergeChildNode): MindMapNode {
    const id = generateId();
    const children = (node.children || []).map(assignIds);
    return { id, topic: node.topic, children: children.length > 0 ? children : undefined };
}

function findParentId(root: MindMapNode, childId: string): string | null {
    if (root.children) {
        for (const child of root.children) {
            if (child.id === childId) return root.id;
            const found = findParentId(child, childId);
            if (found !== null) return found;
        }
    }
    return null;
}

function findNodeById(root: MindMapNode, id: string): MindMapNode | null {
    if (root.id === id) return root;
    if (root.children) {
        for (const child of root.children) {
            const found = findNodeById(child, id);
            if (found) return found;
        }
    }
    return null;
}

function extractNodeData(node: MindMapNode): MergeInput['nodes'][number] {
    return {
        topic: node.topic,
        children: (node.children || []).map((c) => ({ topic: c.topic })),
    };
}

export function useMergeHandler(): UseMergeHandlerReturn {
    const [isMerging, setIsMerging] = useState(false);

    const {
        data,
        selectedNodeIds,
        settings,
        providers,
        replaceMergeResult,
        clearNodeSelection,
        setMergePending,
        confirmPendingNodes,
        removePendingNodes,
    } = useStore();

    const handleMerge = useCallback(async () => {
        if (!data) return;
        if (selectedNodeIds.length < 2) {
            toast.error('합병할 노드를 2개 이상 선택해주세요.');
            return;
        }

        const strongProviderId = settings.strongModelId || settings.defaultProviderId;
        const provider = providers.find((p) => p.id === strongProviderId);

        if (!provider) {
            toast.error('LLM Provider를 먼저 설정해주세요.');
            return;
        }

        // 공통 부모 찾기
        const parentId = findParentId(data.nodeData, selectedNodeIds[0]);
        if (!parentId) {
            toast.error('선택된 노드의 부모를 찾을 수 없습니다.');
            return;
        }

        // 선택된 노드 객체들 수집
        const selectedNodes: MindMapNode[] = [];
        for (const nodeId of selectedNodeIds) {
            const node = findNodeById(data.nodeData, nodeId);
            if (node) {
                selectedNodes.push(node);
            }
        }

        if (selectedNodes.length < 2) {
            toast.error('유효한 노드를 2개 이상 찾을 수 없습니다.');
            return;
        }

        // 부모 노드 topic
        const parentNode = findNodeById(data.nodeData, parentId);
        const parentTopic = parentNode?.topic ?? '';

        // MergeInput 구성
        const mergeInput: MergeInput = {
            parentTopic,
            nodes: selectedNodes.map(extractNodeData),
        };

        const { system, user } = buildMergePrompt(mergeInput);

        setIsMerging(true);

        try {
            const raw = await callLLM({
                provider,
                messages: [
                    { role: 'system', content: system },
                    { role: 'user', content: user },
                ],
            });

            const parsed = parseMergeResponse(raw);

            // children에 id 부여
            const newChildren = parsed.children.map(assignIds);

            // 선택된 노드 제거 + 부모 topic 업데이트 + 새 children 추가
            replaceMergeResult(selectedNodeIds, parentId, parsed.parentTitle, newChildren);

            toast.success('노드 합병이 완료되었습니다. 확정 또는 취소해주세요.');
        } catch (error) {
            const message = error instanceof Error ? error.message : '알 수 없는 오류';
            toast.error(`노드 합병 실패: ${message}`);
        } finally {
            setIsMerging(false);
        }
    }, [data, selectedNodeIds, settings, providers, replaceMergeResult]);

    const handleConfirm = useCallback(() => {
        confirmPendingNodes();
        setMergePending(false);
    }, [confirmPendingNodes, setMergePending]);

    const handleCancel = useCallback(() => {
        removePendingNodes();
        setMergePending(false);
        clearNodeSelection();
    }, [removePendingNodes, setMergePending, clearNodeSelection]);

    return { isMerging, handleMerge, handleConfirm, handleCancel };
}
