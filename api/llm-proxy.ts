import type { VercelRequest, VercelResponse } from '@vercel/node';

type Provider = 'anthropic' | 'openai' | 'compatible' | 'grok';

interface RequestBody {
    provider: Provider;
    baseUrl?: string;
    apiKey: string;
    model: string;
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
    max_tokens?: number;
    reasoningEffort?: 'low' | 'high';
}

interface SuccessResponse {
    content: string;
}

interface ErrorResponse {
    error: string;
    code: 'auth' | 'rate_limit' | 'timeout' | 'server';
}

export default async function handler(
    req: VercelRequest,
    res: VercelResponse
): Promise<void> {
    if (req.method !== 'POST') {
        res.status(405).json({ error: 'Method not allowed', code: 'server' });
        return;
    }

    const { provider, baseUrl, apiKey, model, messages, max_tokens, reasoningEffort } =
        req.body as RequestBody;

    if (!provider || !apiKey || !model || !messages) {
        res.status(400).json({ error: 'Missing required fields', code: 'server' });
        return;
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
        };
    } else if (provider === 'openai') {
        targetUrl = 'https://api.openai.com/v1/chat/completions';
        headers = {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        };
        body = {
            model,
            messages,
            max_tokens,
        };
    } else if (provider === 'compatible') {
        if (!baseUrl) {
            res.status(400).json({ error: 'baseUrl required', code: 'server' });
            return;
        }
        targetUrl = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
        headers = {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        };
        body = {
            model,
            messages,
            max_tokens,
            ...(reasoningEffort && { reasoning_effort: reasoningEffort }),
        };
    } else if (provider === 'grok') {
        targetUrl = 'https://api.x.ai/v1/chat/completions';
        headers = {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        };
        body = {
            model,
            messages,
            max_tokens,
            ...(reasoningEffort && { reasoning_effort: reasoningEffort }),
        };
    } else {
        res.status(400).json({ error: 'Invalid provider', code: 'server' });
        return;
    }

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 60000);

        const response = await fetch(targetUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.status === 401 || response.status === 403) {
            const errorData = await response.json().catch(() => ({}));
            res.status(200).json({
                error: errorData.error?.message || 'Authentication failed',
                code: 'auth',
            } as ErrorResponse);
            return;
        }

        if (response.status === 429) {
            const errorData = await response.json().catch(() => ({}));
            res.status(200).json({
                error: errorData.error?.message || 'Rate limit exceeded',
                code: 'rate_limit',
            } as ErrorResponse);
            return;
        }

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            res.status(200).json({
                error: errorData.error?.message || 'Server error',
                code: 'server',
            } as ErrorResponse);
            return;
        }

        const data = await response.json();

        let content: string;
        if (provider === 'anthropic') {
            content = data.content?.[0]?.text ?? '';
        } else {
            content = data.choices?.[0]?.message?.content ?? '';
        }

        res.status(200).json({ content } as SuccessResponse);
    } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
            res.status(200).json({
                error: 'Request timeout',
                code: 'timeout',
            } as ErrorResponse);
            return;
        }

        res.status(200).json({
            error: error instanceof Error ? error.message : 'Unknown error',
            code: 'server',
        } as ErrorResponse);
    }
}
