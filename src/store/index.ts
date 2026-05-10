import { create } from 'zustand';
import { createInputSlice, type InputSlice } from './inputSlice.js';
import { createProviderSlice, type ProviderSlice } from './providerSlice.js';
import { createSynthesisSlice, type SynthesisSlice } from './synthesisSlice.js';
import { createMindmapSlice, type MindmapSlice } from './mindmapSlice.js';
import { callLLM } from '../lib/llm/client.js';
import { buildSynthesisPrompt } from '../lib/llm/prompt.js';
import { parseMindMapResponse } from '../lib/llm/parseResponse.js';
import type { LLMError } from '../lib/llm/errors.js';

interface Store extends InputSlice, ProviderSlice, SynthesisSlice, MindmapSlice {
    startSynthesis: () => Promise<void>;
}

export const useStore = create<Store>((set, get, api) => ({
    ...createInputSlice(set, get, api),
    ...createProviderSlice(set, get, api),
    ...createSynthesisSlice(set, get, api),
    ...createMindmapSlice(set, get, api),

    startSynthesis: async () => {
        const state = get();
        const {
            inputs,
            settings,
            providers,
            data: mindmapData,
            isDirty,
            setMindMap,
            setStatus,
            setRawResponse,
            setParsedResult,
            setParseError,
            setError,
            setAbortController,
            setStreamingText,
            cancelSynthesis,
            reset: resetSynthesis,
        } = state;

        // 재취합 경고 (isDirty가 true일 때)
        if (isDirty && mindmapData) {
            const confirmed = window.confirm(
                '현재 마인드맵과 수동 편집 내용이 사라집니다. 계속하시겠습니까?'
            );
            if (!confirmed) {
                return;
            }
        }

        // 기존 실행 중이면 취소
        const { abortController: existingController } = get();
        if (existingController) {
            cancelSynthesis();
        }

        // 상태 초기화
        resetSynthesis();

        // 새 AbortController 생성
        const controller = new AbortController();
        setAbortController(controller);
        setStatus('loading');
        setError(null);
        setParseError(null);
        setStreamingText('');
        let accumulatedText = '';

        try {
            const selectedProvider = providers.find(
                (p) => p.id === settings.defaultProviderId
            );

            if (!selectedProvider) {
                throw new Error('No provider selected');
            }

            // 프롬프트 빌드
            const { system, user } = buildSynthesisPrompt(
                inputs,
                settings.synthesisLanguage,
                settings.synthesisDepth,
                settings.customPrompt
            );

            // LLM 호출 (스트리밍 모드)
            await callLLM({
                provider: selectedProvider,
                messages: [
                    { role: 'system', content: system },
                    { role: 'user', content: user },
                ],
                signal: controller.signal,
                onChunk: (chunk: string) => {
                    accumulatedText += chunk;
                    get().setStreamingText(accumulatedText);
                    
                    // 매 청크마다 실시간 파싱 시도
                    try {
                        // 최소한의 JSON 구조가 갖춰졌을 때만 시도 (성능 최적화)
                        if (accumulatedText.includes('root') && accumulatedText.includes('topic')) {
                            const parsed = parseMindMapResponse(accumulatedText);
                            if (parsed) {
                                get().setMindMap(parsed);
                            }
                        }
                    } catch {
                        // 중간에는 파싱 실패가 당연함 (무시)
                    }
                },
            });

            setRawResponse(accumulatedText);

            // JSON 파싱 시도
            try {
                const mindMapData = parseMindMapResponse(accumulatedText);
                setParsedResult(mindMapData);
                setStatus('success');
                // 마인드맵 데이터 설정
                setMindMap(mindMapData);
            } catch (parseErr) {
                // 파싱 실패 - rawResponse는 유지하고 parseError 저장
                setParseError(
                    parseErr instanceof Error
                        ? parseErr.message
                        : '파싱 오류가 발생했습니다.'
                );
                setStatus('error');
            }
        } catch (error) {
            if (error instanceof Error && error.name === 'AbortError') {
                // 사용자 취소
                setStatus('idle');
                setError(null);
                setStreamingText(null);
            } else if (error && typeof error === 'object' && 'code' in error) {
                // LLMError
                const llmError = error as LLMError;
                setError({
                    message: llmError.message,
                    code: llmError.code,
                    retryAfter: llmError.retryAfter,
                });
                setStatus('error');
                setStreamingText(null);
            } else {
                // 기타 에러
                setError({
                    message: error instanceof Error ? error.message : 'Unknown error',
                    code: 'server',
                });
                setStatus('error');
                setStreamingText(null);
            }
        } finally {
            setAbortController(null);
        }
    },
}));
