import { useCallback } from 'react';
import { useStore } from '../store/index.js';
import { callLLM } from '../lib/llm/client.js';
import { buildCreationPrompt } from '../lib/llm/prompt.js';
import { parseMindMapResponse } from '../lib/llm/parseResponse.js';
import { saveMindmap, loadMindmap } from '../lib/db.js';
import { embedBatch } from '../lib/embedding/embeddingService.js';
import { saveEmbeddingsBatch, saveEmbedding } from '../lib/db.js';
import { collectNodes } from '../lib/mindmap/traverse.js';
import { buildSubtree } from '../lib/mindmap/subtreeBuilder.js';
import { placeSubtree } from '../lib/mindmap/nodePlacer.js';
import { mergeNodes } from '../lib/mindmap/nodeMerger.js';
import { toast } from '../lib/toast.js';

export function useSubmitHandler() {
    const {
        inputText,
        clearInputText,
        settings,
        providers,
        setMindMap,
        addPendingSubtree,
        mergeNodeInto,
        setStreamingText,
        setIsStreaming,
    } = useStore();

    const hasExistingMindmap = useCallback(async () => {
        const existing = await loadMindmap();
        return existing !== null;
    }, []);

    const handleCreate = useCallback(async () => {
        const text = inputText.trim();
        if (!text) return;

        const strongProviderId = settings.strongModelId || settings.defaultProviderId;
        const provider = providers.find((p) => p.id === strongProviderId);

        if (!provider) {
            toast.error('LLM Provider를 먼저 설정해주세요.');
            return;
        }

        const { system, user } = buildCreationPrompt(text, 'ko', settings.maxDepth);

        try {
            let accumulated = '';
            const response = await callLLM({
                provider,
                messages: [
                    { role: 'system', content: system },
                    { role: 'user', content: user },
                ],
                onChunk: (chunk: string) => {
                    accumulated += chunk;
                    setStreamingText(accumulated);
                },
            });

            const mindMapData = parseMindMapResponse(response);
            setMindMap(mindMapData);

            await saveMindmap(mindMapData);

            const nodes = collectNodes(mindMapData.nodeData);
            const texts = nodes.map((n) => n.topic);
            const vectors = await embedBatch(texts, settings);
            const entries = nodes.map((n, i) => ({
                nodeId: n.id,
                vector: vectors[i],
            }));
            await saveEmbeddingsBatch(entries);

            clearInputText();
            toast.success('마인드맵이 생성되었습니다.');
        } catch (error) {
            const message = error instanceof Error ? error.message : '알 수 없는 오류';
            toast.error(`마인드맵 생성 실패: ${message}`);
        }
    }, [inputText, settings, providers, setMindMap, clearInputText, setStreamingText]);

    const handleAdd = useCallback(async () => {
        const text = inputText.trim();
        if (!text) return;

        const lightProviderId = settings.lightModelId || settings.defaultProviderId;
        const provider = providers.find((p) => p.id === lightProviderId);

        if (!provider) {
            toast.error('LLM Provider를 먼저 설정해주세요.');
            return;
        }

        try {
            const subtree = await buildSubtree(text, provider);
            const placement = await placeSubtree(subtree, settings);

            const { embedText } = await import('../lib/embedding/embeddingService.js');

            if (placement.shouldMerge) {
                // 병합: 소제목 병합 + 리프 노드들을 children으로 추가
                const mergedTopic = await mergeNodes(subtree.topic, subtree.topic, provider);
                const children = subtree.children || [];
                mergeNodeInto(placement.targetNodeId, mergedTopic, children);

                for (const child of children) {
                    const cv = await embedText(child.topic, settings);
                    await saveEmbedding(child.id, cv);
                }
            } else if (placement.placement === 'child') {
                // 소제목이 기존 노드와 유사 → 리프 노드만 기존 노드 아래에 직접 붙임
                const children = subtree.children || [];
                for (const child of children) {
                    addPendingSubtree(placement.targetNodeId, child);
                    const cv = await embedText(child.topic, settings);
                    await saveEmbedding(child.id, cv);
                }
            } else {
                // root-child: 소제목 포함 전체 서브트리를 루트 아래에 붙임
                addPendingSubtree(placement.targetNodeId, subtree);
                const children = subtree.children || [];
                for (const child of children) {
                    const cv = await embedText(child.topic, settings);
                    await saveEmbedding(child.id, cv);
                }
            }

            clearInputText();
            toast.success('서브트리가 추가되었습니다. 확정 또는 취소해주세요.');
        } catch (error) {
            const message = error instanceof Error ? error.message : '알 수 없는 오류';
            toast.error(`서브트리 추가 실패: ${message}`);
        }
    }, [inputText, settings, providers, addPendingSubtree, mergeNodeInto, clearInputText]);

    const handleSubmit = useCallback(async () => {
        setIsStreaming(true);
        setStreamingText('');
        try {
            const existing = await hasExistingMindmap();
            if (existing) {
                await handleAdd();
            } else {
                await handleCreate();
            }
        } finally {
            setIsStreaming(false);
        }
    }, [hasExistingMindmap, handleCreate, handleAdd, setIsStreaming, setStreamingText]);

    return { handleSubmit, hasExistingMindmap };
}
