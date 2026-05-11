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
import { toast } from '../lib/toast.js';

export function useSubmitHandler() {
    const {
        inputText,
        clearInputText,
        settings,
        providers,
        setMindMap,
        addPendingSubtree,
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

        const { system, user } = buildCreationPrompt(text, 'ko');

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
            addPendingSubtree(placement.targetNodeId, subtree);

            const { embedText } = await import('../lib/embedding/embeddingService.js');
            const vector = await embedText(subtree.topic, settings);
            await saveEmbedding(subtree.id, vector);

            clearInputText();
            toast.success('서브트리가 추가되었습니다. 확정 또는 취소해주세요.');
        } catch (error) {
            const message = error instanceof Error ? error.message : '알 수 없는 오류';
            toast.error(`서브트리 추가 실패: ${message}`);
        }
    }, [inputText, settings, providers, addPendingSubtree, clearInputText]);

    const handleSubmit = useCallback(async () => {
        // 버튼 클릭 즉시 모달 표시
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
