import { useCallback } from 'react';
import { useStore } from '../store/index.js';
import { callLLM } from '../lib/llm/client.js';
import { buildCreationPrompt } from '../lib/llm/prompt.js';
import { parseMindMapResponse } from '../lib/llm/parseResponse.js';
import { saveMindmap, loadMindmap } from '../lib/db.js';
import { embedBatch } from '../lib/embedding/embeddingService.js';
import { saveEmbeddingsBatch } from '../lib/db.js';
import { collectNodes } from '../lib/mindmap/traverse.js';
import { toast } from '../lib/toast.js';

export function useSubmitHandler() {
    const {
        inputText,
        clearInputText,
        settings,
        providers,
        setMindMap,
    } = useStore();

    const hasExistingMindmap = useCallback(async () => {
        const existing = await loadMindmap();
        return existing !== null;
    }, []);

    const handleCreate = useCallback(async () => {
        const text = inputText.trim();
        if (!text) return;

        // Strong LLM 선택
        const strongProviderId = settings.strongModelId || settings.defaultProviderId;
        const provider = providers.find((p) => p.id === strongProviderId);

        if (!provider) {
            toast.error('LLM Provider를 먼저 설정해주세요.');
            return;
        }

        const { system, user } = buildCreationPrompt(text, 'ko');

        try {
            const response = await callLLM({
                provider,
                messages: [
                    { role: 'system', content: system },
                    { role: 'user', content: user },
                ],
            });

            const mindMapData = parseMindMapResponse(response);
            setMindMap(mindMapData);

            // IndexedDB 저장
            await saveMindmap(mindMapData);

            // 임베딩 생성 및 저장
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
    }, [inputText, settings, providers, setMindMap, clearInputText]);

    const handleAdd = useCallback(async () => {
        // Step5-6에서 구현
        console.log('[추가 모드] inputText:', inputText);
    }, [inputText]);

    const handleSubmit = useCallback(async () => {
        const existing = await hasExistingMindmap();
        if (existing) {
            await handleAdd();
        } else {
            await handleCreate();
        }
    }, [hasExistingMindmap, handleCreate, handleAdd]);

    return { handleSubmit, hasExistingMindmap };
}
