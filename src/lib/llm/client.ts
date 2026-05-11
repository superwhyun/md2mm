import type { LLMProvider } from '../../types/index.js';
import { LLMError } from './errors.js';

interface ProxyRequest {
    provider: LLMProvider['type'];
    baseUrl?: string;
    apiKey: string;
    model: string;
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
    max_tokens?: number;
    stream?: boolean;
    reasoningEffort?: 'none' | 'low' | 'medium' | 'high';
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
    /** 스트리밍 콜백 - 청크 텍스트가 도착할 때마다 호출 */
    onChunk?: (text: string) => void;
}

/**
 * LLM API 호출 (타임아웃 없음, 사용자가 중단할 때까지 대기)
 * onChunk 콜백이 제공되면 스트리밍 모드로 동작
 */
export async function callLLM(options: CallOptions): Promise<string> {
    const { provider, messages, maxTokens, signal, onChunk } = options;

    const requestBody: ProxyRequest = {
        provider: provider.type,
        apiKey: provider.apiKey,
        model: provider.model,
        messages,
        ...(provider.type === 'compatible' && provider.baseUrl && { baseUrl: provider.baseUrl }),
        ...(maxTokens && { max_tokens: maxTokens }),
        ...(onChunk ? { stream: true } : {}),
        ...(provider.reasoningEffort && { reasoningEffort: provider.reasoningEffort }),
    };

    try {
        const response = await fetch('/api/llm-proxy', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody),
            signal,
        });

        if (!response.ok) {
            throw new LLMError('네트워크 오류가 발생했습니다.', 'network');
        }

        // 스트리밍 모드
        const contentType = response.headers.get('Content-Type');
        if (onChunk && requestBody.stream && contentType?.includes('text/event-stream')) {
            return await handleStreamingResponse(response, onChunk);
        }

        // 일반 모드 또는 에러 응답
        const data = (await response.json()) as ProxyResponse;

        if ('error' in data) {
            handleErrorResponse(data);
        }

        return data.content;
    } catch (error) {
        if (error instanceof LLMError) throw error;
        if (error instanceof Error && error.name === 'AbortError') {
            throw new LLMError('요청이 취소되었습니다.', 'timeout');
        }
        if (error instanceof Error) {
            throw new LLMError('네트워크 오류가 발생했습니다.', 'network');
        }
        throw new LLMError('알 수 없는 오류가 발생했습니다.', 'server');
    }
}

async function handleStreamingResponse(
    response: Response,
    onChunk: (text: string) => void
): Promise<string> {
    const reader = response.body?.getReader();
    if (!reader) {
        throw new LLMError('스트리밍 응답을 읽을 수 없습니다.', 'server');
    }

    const decoder = new TextDecoder();
    let fullContent = '';
    let buffer = '';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // SSE 데이터 라인 파싱
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // 불완전한 마지막 줄은 버퍼에 유지

        for (const line of lines) {
            if (line.startsWith('data: ')) {
                const data = line.slice(6);

                if (data === '[DONE]') continue;
                if (data === '[ERROR]') {
                    // 에러 청크가 도착하면 전체 내용을 반환하고 종료
                    throw new LLMError('응답 처리 중 오류가 발생했습니다.', 'server');
                }

                try {
                    const parsed = JSON.parse(data);
                    // OpenAI 스타일 청크
                    const content = parsed.choices?.[0]?.delta?.content ?? '';
                    // Anthropic 스타일 청크
                    const anthropicContent = parsed.delta?.text ?? '';

                    const chunkText = content || anthropicContent;
                    if (chunkText) {
                        fullContent += chunkText;
                        onChunk(chunkText);
                    }
                } catch {
                    // JSON 파싱 실패는 무시
                }
            }
        }
    }

    if (!fullContent) {
        throw new LLMError('응답이 비어있습니다.', 'server');
    }

    return fullContent;
}

function handleErrorResponse(data: ProxyErrorResponse): never {
    const { error, code } = data;

    switch (code) {
        case 'auth':
            throw new LLMError('API Key가 올바르지 않습니다.', 'auth');
        case 'rate_limit':
            throw new LLMError('요청 한도를 초과했습니다. 잠시 후 다시 시도하세요.', 'rate_limit', 60);
        case 'timeout':
            throw new LLMError('응답 시간이 초과되었습니다.', 'timeout');
        case 'server':
        default:
            throw new LLMError(error || 'LLM 서버 오류가 발생했습니다.', 'server');
    }
}
