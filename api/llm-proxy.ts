type Provider = 'anthropic' | 'openai' | 'compatible' | 'grok';

interface RequestBody {
    provider: Provider;
    baseUrl?: string;
    apiKey: string;
    model: string;
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
    max_tokens?: number;
    reasoningEffort?: 'low' | 'high';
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
        const bodyData = (await req.json()) as RequestBody;
        const { provider, baseUrl, apiKey, model, messages, max_tokens, reasoningEffort, stream } = bodyData;

        if (!provider || !apiKey || !model || !messages) {
            return new Response(JSON.stringify({ error: 'Missing required fields', code: 'server' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        let targetUrl: string;
        let headers: Record<string, string>;
        let body: Record<string, unknown>;

        if (provider === 'anthropic') {
            targetUrl = 'https://api.anthropic.com/v1/messages';
            headers = {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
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
                    return new Response(JSON.stringify({ error: 'baseUrl required', code: 'server' }), {
                        status: 400,
                        headers: { 'Content-Type': 'application/json' },
                    });
                }
                targetUrl = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
            }

            headers = {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
            };
            body = {
                model,
                messages,
                max_tokens,
                stream: stream ?? false,
                ...(reasoningEffort && { reasoning_effort: reasoningEffort }),
            };
        } else {
            return new Response(JSON.stringify({ error: 'Invalid provider', code: 'server' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const response = await fetch(targetUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            let code: 'auth' | 'rate_limit' | 'server' = 'server';
            if (response.status === 401 || response.status === 403) code = 'auth';
            if (response.status === 429) code = 'rate_limit';

            return new Response(JSON.stringify({
                error: errorData.error?.message || 'LLM API error',
                code,
            }), {
                status: 200, // Always return 200 with error code to handle on client
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // Streaming support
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
                        const { done, value } = await reader.read();
                        if (done) break;

                        buffer += decoder.decode(value, { stream: true });
                        const lines = buffer.split('\n');
                        buffer = lines.pop() || '';

                        for (const line of lines) {
                            if (!line.trim()) continue;

                            // Handle Anthropic stream
                            if (provider === 'anthropic') {
                                if (line.startsWith('event:')) continue;
                                if (line.startsWith('data:')) {
                                    try {
                                        const data = JSON.parse(line.slice(5));
                                        if (data.type === 'content_block_delta') {
                                            const text = data.delta?.text || '';
                                            if (text) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`));
                                        } else if (data.type === 'message_stop') {
                                            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
                                        }
                                    } catch (e) { /* ignore parse error */ }
                                }
                            } else {
                                // Handle OpenAI/Grok/Compatible stream (already in standard format)
                                controller.enqueue(encoder.encode(`${line}\n\n`));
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

        // Non-streaming response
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
            error: error instanceof Error ? error.message : 'Unknown error',
            code: 'server',
        }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}
