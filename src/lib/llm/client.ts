import type { LLMProvider } from '../../types/index.js';
import { LLMError } from './errors.js';

interface ProxyRequest {
    provider: LLMProvider['type'];
    baseUrl?: string;
    apiKey: string;
    model: string;
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
    max_tokens?: number;
}

interface ProxySuccessResponse {
    content: string;
}

interface ProxyErrorResponse {
    error: string;
    code: 'auth' | 'rate_limit' | 'timeout' | 'server';
}

type ProxyResponse = ProxySuccessResponse | ProxyErrorResponse;

export interface CallOptions {
    provider: LLMProvider;
    messages: { role: 'user' | 'system'; content: string }[];
    maxTokens?: number;
    timeoutMs?: number;
    signal?: AbortSignal;
}

export async function callLLM(options: CallOptions): Promise<string> {
    const { provider, messages, maxTokens, timeoutMs = 30_000, signal } = options;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    // 외부 signal이 있으면 함께 감시
    if (signal) {
        signal.addEventListener('abort', () => controller.abort());
    }

    try {
        const requestBody: ProxyRequest = {
            provider: provider.type,
            apiKey: provider.apiKey,
            model: provider.model,
            messages,
            ...(provider.type === 'compatible' && provider.baseUrl && { baseUrl: provider.baseUrl }),
            ...(maxTokens && { max_tokens: maxTokens }),
        };

        const response = await fetch('/api/llm-proxy', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new LLMError(
                '네트워크 오류가 발생했습니다.',
                'network'
            );
        }

        const data = (await response.json()) as ProxyResponse;

        // 에러 응답 처리
        if ('error' in data) {
            const { error, code } = data;

            switch (code) {
                case 'auth':
                    throw new LLMError(
                        'API Key가 올바르지 않습니다.',
                        'auth'
                    );
                case 'rate_limit':
                    throw new LLMError(
                        '요청 한도를 초과했습니다. 잠시 후 다시 시도하세요.',
                        'rate_limit',
                        60 // 기본 60초 후 재시도
                    );
                case 'timeout':
                    throw new LLMError(
                        `응답 시간이 초과되었습니다. (${Math.round(timeoutMs / 1000)}초)`,
                        'timeout'
                    );
                case 'server':
                default:
                    throw new LLMError(
                        error || 'LLM 서버 오류가 발생했습니다.',
                        'server'
                    );
            }
        }

        return data.content;
    } catch (error) {
        clearTimeout(timeoutId);

        // 이미 LLMError면 그대로 throw
        if (error instanceof LLMError) {
            throw error;
        }

        // AbortError (타임아웃 또는 사용자 취소)
        if (error instanceof Error && error.name === 'AbortError') {
            // 사용자가 직접 취소한 경우
            if (signal?.aborted) {
                throw new LLMError('요청이 취소되었습니다.', 'timeout');
            }
            // 타임아웃
            throw new LLMError(
                `응답 시간이 초과되었습니다. (${Math.round(timeoutMs / 1000)}초)`,
                'timeout'
            );
        }

        // 네트워크 오류
        if (error instanceof Error) {
            throw new LLMError(
                '네트워크 오류가 발생했습니다.',
                'network'
            );
        }

        throw new LLMError(
            '알 수 없는 오류가 발생했습니다.',
            'server'
        );
    }
}
