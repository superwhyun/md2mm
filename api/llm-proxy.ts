type Provider = 'anthropic' | 'openai' | 'compatible' | 'grok';

interface RequestBody {
    provider: Provider;
    baseUrl?: string;
    apiKey: string;
    model: string;
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
    max_tokens?: number;
    reasoningEffort?: 'none' | 'low' | 'medium' | 'high';
    stream?: boolean;
}

export const config = {
    runtime: 'edge',
};

export default async function handler(req: Request) {
    if (req.method !== 'POST') {
        return new Response(JSON.stringify({ error: 'Method not allowed', code: 'server' }), {
            status: 405,
            headers: { 'Content-Type': 'application/json' },
        });
    }

    try {
        const bodyData = (await req.json().catch(() => ({}))) as RequestBody;
        const { provider, baseUrl, apiKey, model, messages, max_tokens, reasoningEffort, stream } = bodyData;

        // 상세한 필드 누락 확인
        const missingFields = [];
        if (!provider) missingFields.push('provider');
        if (!apiKey) missingFields.push('apiKey');
        if (!model) missingFields.push('model');
        if (!messages || !Array.isArray(messages) || messages.length === 0) missingFields.push('messages');

        if (missingFields.length > 0) {
            return new Response(JSON.stringify({ 
                error: `Missing required fields: ${missingFields.join(', ')}`, 
                code: 'server' 
            }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        let targetUrl: string;
        let headers: Record<string, string>;
        let body: Record<string, unknown>;

        const trimmedApiKey = apiKey.trim();

        if (provider === 'anthropic') {
            targetUrl = 'https://api.anthropic.com/v1/messages';
            headers = {
                'Content-Type': 'application/json',
                'x-api-key': trimmedApiKey,
                'anthropic-version': '2023-06-01',
            };
            body = {
                model,
                messages,
                max_tokens: max_tokens ?? 4096,
                stream: stream ?? false,
            };
        } else if (provider === 'openai' || provider === 'grok' || provider === 'compatible') {
            if (provider === 'openai') {
                targetUrl = 'https://api.openai.com/v1/chat/completions';
            } else if (provider === 'grok') {
                targetUrl = 'https://api.x.ai/v1/chat/completions';
            } else {
                if (!baseUrl) {
                    return new Response(JSON.stringify({ error: 'baseUrl is required for compatible provider', code: 'server' }), {
                        status: 400,
                        headers: { 'Content-Type': 'application/json' },
                    });
                }
                targetUrl = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
            }

            headers = {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${trimmedApiKey}`,
            };

            // OpenAI/Grok 호환 바디 구성
            body = {
                model,
                messages,
                stream: stream ?? false,
                ...(max_tokens && { max_tokens }),
                ...(reasoningEffort && reasoningEffort !== 'none' && { reasoning_effort: reasoningEffort }),
            };
        } else {
            return new Response(JSON.stringify({ error: `Unsupported provider: ${provider}`, code: 'server' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        console.log(`[LLM Proxy] Fetching: ${targetUrl}`);
        const response = await fetch(targetUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
        });

        // LLM API 에러 처리 (상태 코드는 200으로 반환하되 내부 에러 코드 포함)
        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch {
                errorData = { error: { message: errorText } };
            }

            let code: 'auth' | 'rate_limit' | 'server' = 'server';
            if (response.status === 401 || response.status === 403) code = 'auth';
            if (response.status === 429) code = 'rate_limit';

            return new Response(JSON.stringify({
                error: errorData.error?.message || errorData.message || 'LLM API error',
                code,
                status: response.status, // 디버깅을 위해 실제 상태 코드 포함
            }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // 스트리밍 응답 처리
        if (stream) {
            const encoder = new TextEncoder();
            const decoder = new TextDecoder();

            const stream = new ReadableStream({
                async start(controller) {
                    const reader = response.body?.getReader();
                    if (!reader) {
                        controller.close();
                        return;
                    }

                    let buffer = '';
                    while (true) {
                        let result;
                        try {
                            result = await reader.read();
                        } catch {
                            controller.error(new Error('Read error'));
                            break;
                        }

                        const { done, value } = result;
                        if (done) break;

                        buffer += decoder.decode(value, { stream: true });
                        const lines = buffer.split('\n');
                        buffer = lines.pop() || '';

                        for (const line of lines) {
                            const trimmedLine = line.trim();
                            if (!trimmedLine) continue;

                            if (provider === 'anthropic') {
                                if (trimmedLine.startsWith('data:')) {
                                    try {
                                        const jsonStr = trimmedLine.replace(/^data:\s*/, '');
                                        const data = JSON.parse(jsonStr);
                                        if (data.type === 'content_block_delta') {
                                            const text = data.delta?.text || '';
                                            if (text) {
                                                const normalized = { choices: [{ delta: { content: text } }] };
                                                controller.enqueue(encoder.encode(`data: ${JSON.stringify(normalized)}\n\n`));
                                            }
                                        } else if (data.type === 'message_stop') {
                                            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
                                        }
                                    } catch { /* ignore */ }
                                }
                            } else {
                                // OpenAI/Grok/Compatible 스트림 그대로 전달
                                controller.enqueue(encoder.encode(`${trimmedLine}\n\n`));
                            }
                        }
                    }
                    controller.close();
                },
            });

            return new Response(stream, {
                headers: {
                    'Content-Type': 'text/event-stream',
                    'Cache-Control': 'no-cache',
                    'Connection': 'keep-alive',
                },
            });
        }

        // 일반 응답 처리
        const data = await response.json();
        let content: string;
        if (provider === 'anthropic') {
            content = data.content?.[0]?.text ?? '';
        } else {
            content = data.choices?.[0]?.message?.content ?? '';
        }

        return new Response(JSON.stringify({ content }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });

    } catch (error) {
        return new Response(JSON.stringify({
            error: error instanceof Error ? error.message : 'Unknown internal error',
            code: 'server',
        }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}
