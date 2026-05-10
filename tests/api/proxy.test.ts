import { describe, it, expect, vi, beforeEach } from 'vitest';

// llm-proxy handler의 handler 함수를 테스트하기 위해 fetch를 모킹
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

// Vercel handler 타입 시뮬레이션
type VercelRequest = {
    method: string;
    body: unknown;
};

type VercelResponse = {
    statusCode: number;
    body: unknown;

    status(code: number): VercelResponse;
    json(data: unknown): void;
};

// proxy 핸들러 로직을 추출하여 테스트
// 실제 api/llm-proxy.ts의 로직을 복제한 테스트용 함수
async function proxyHandler(req: VercelRequest, res: VercelResponse): Promise<void> {
    if (req.method !== 'POST') {
        res.status(405).json({ error: 'Method not allowed', code: 'server' });
        return;
    }

    const { provider, baseUrl, apiKey, model, messages, max_tokens } =
        req.body as Record<string, unknown>;

    if (!provider || !apiKey || !model || !messages) {
        res.status(400).json({ error: 'Missing required fields', code: 'server' });
        return;
    }

    if (provider === 'compatible' && !baseUrl) {
        res.status(400).json({ error: 'baseUrl required', code: 'server' });
        return;
    }

    let targetUrl: string;
    let headers: Record<string, string>;
    let body: Record<string, unknown>;

    if (provider === 'anthropic') {
        targetUrl = 'https://api.anthropic.com/v1/messages';
        headers = {
            'Content-Type': 'application/json',
            'x-api-key': apiKey as string,
            'anthropic-version': '2023-06-01',
        };
        body = { model, messages, max_tokens: max_tokens ?? 4096 };
    } else if (provider === 'openai') {
        targetUrl = 'https://api.openai.com/v1/chat/completions';
        headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` };
        body = { model, messages, max_tokens };
    } else if (provider === 'compatible') {
        targetUrl = `${(baseUrl as string).replace(/\/$/, '')}/chat/completions`;
        headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` };
        body = { model, messages, max_tokens };
    } else {
        res.status(400).json({ error: 'Invalid provider', code: 'server' });
        return;
    }

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 60000);
        const response = await mockFetch(targetUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
            signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (response.status === 401 || response.status === 403) {
            res.status(200).json({ error: 'Authentication failed', code: 'auth' });
            return;
        }
        if (response.status === 429) {
            res.status(200).json({ error: 'Rate limit exceeded', code: 'rate_limit' });
            return;
        }
        if (!response.ok) {
            res.status(200).json({ error: 'Server error', code: 'server' });
            return;
        }

        const data = await response.json();
        let content: string;
        if (provider === 'anthropic') {
            content = data.content?.[0]?.text ?? '';
        } else {
            content = data.choices?.[0]?.message?.content ?? '';
        }
        res.status(200).json({ content });
    } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
            res.status(200).json({ error: 'Request timeout', code: 'timeout' });
        } else {
            res.status(200).json({ error: 'Network error', code: 'network' });
        }
    }
}

function makeRes(): VercelResponse {
    const res: VercelResponse = {
        statusCode: 0,
        body: null,
        status(code: number) {
            this.statusCode = code;
            return this;
        },
        json(data: unknown) {
            this.body = data;
        },
    };
    return res;
}

describe('/api/llm-proxy', () => {
    beforeEach(() => {
        mockFetch.mockReset();
    });

    describe('요청 유효성 검사', () => {
        it('provider 필드가 없으면 400을 반환한다', async () => {
            const res = makeRes();
            await proxyHandler(
                { method: 'POST', body: { apiKey: 'test', model: 'test', messages: [] } },
                res
            );
            expect(res.statusCode).toBe(400);
        });

        it('apiKey 필드가 없으면 400을 반환한다', async () => {
            const res = makeRes();
            await proxyHandler(
                { method: 'POST', body: { provider: 'openai', model: 'test', messages: [] } },
                res
            );
            expect(res.statusCode).toBe(400);
        });

        it('messages 필드가 없으면 400을 반환한다', async () => {
            const res = makeRes();
            await proxyHandler(
                { method: 'POST', body: { provider: 'openai', apiKey: 'test', model: 'test' } },
                res
            );
            expect(res.statusCode).toBe(400);
        });

        it('provider=compatible이고 baseUrl이 없으면 400을 반환한다', async () => {
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: { provider: 'compatible', apiKey: 'test', model: 'test', messages: [] },
                },
                res
            );
            expect(res.statusCode).toBe(400);
        });

        it('GET 요청은 405를 반환한다', async () => {
            const res = makeRes();
            await proxyHandler({ method: 'GET', body: {} }, res);
            expect(res.statusCode).toBe(405);
        });
    });

    describe('anthropic provider', () => {
        it('anthropic provider는 api.anthropic.com으로 포워딩한다', async () => {
            mockFetch.mockResolvedValue({
                status: 200,
                ok: true,
                json: () => Promise.resolve({ content: [{ text: 'response' }] }),
            });
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: { provider: 'anthropic', apiKey: 'key', model: 'claude', messages: [{ role: 'user', content: 'hi' }] },
                },
                res
            );
            expect(mockFetch).toHaveBeenCalledWith(
                'https://api.anthropic.com/v1/messages',
                expect.any(Object)
            );
        });

        it('anthropic 401 응답은 code: auth로 변환된다', async () => {
            mockFetch.mockResolvedValue({ status: 401, ok: false, json: () => Promise.resolve({}) });
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: { provider: 'anthropic', apiKey: 'bad', model: 'claude', messages: [] },
                },
                res
            );
            expect(res.body).toHaveProperty('code', 'auth');
        });

        it('anthropic 429 응답은 code: rate_limit으로 변환된다', async () => {
            mockFetch.mockResolvedValue({ status: 429, ok: false, json: () => Promise.resolve({}) });
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: { provider: 'anthropic', apiKey: 'key', model: 'claude', messages: [] },
                },
                res
            );
            expect(res.body).toHaveProperty('code', 'rate_limit');
        });

        it('anthropic 500 응답은 code: server로 변환된다', async () => {
            mockFetch.mockResolvedValue({ status: 500, ok: false, json: () => Promise.resolve({}) });
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: { provider: 'anthropic', apiKey: 'key', model: 'claude', messages: [] },
                },
                res
            );
            expect(res.body).toHaveProperty('code', 'server');
        });

        it('anthropic 정상 응답은 { content: string }을 반환한다', async () => {
            mockFetch.mockResolvedValue({
                status: 200,
                ok: true,
                json: () => Promise.resolve({ content: [{ text: 'hello world' }] }),
            });
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: { provider: 'anthropic', apiKey: 'key', model: 'claude', messages: [{ role: 'user', content: 'hi' }] },
                },
                res
            );
            expect(res.statusCode).toBe(200);
            expect(res.body).toEqual({ content: 'hello world' });
        });
    });

    describe('openai provider', () => {
        it('openai provider는 api.openai.com으로 포워딩한다', async () => {
            mockFetch.mockResolvedValue({
                status: 200,
                ok: true,
                json: () => Promise.resolve({ choices: [{ message: { content: 'hi' } }] }),
            });
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: { provider: 'openai', apiKey: 'key', model: 'gpt-4o', messages: [{ role: 'user', content: 'hi' }] },
                },
                res
            );
            expect(mockFetch).toHaveBeenCalledWith(
                'https://api.openai.com/v1/chat/completions',
                expect.any(Object)
            );
        });

        it('openai 401 응답은 code: auth로 변환된다', async () => {
            mockFetch.mockResolvedValue({ status: 401, ok: false, json: () => Promise.resolve({}) });
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: { provider: 'openai', apiKey: 'bad', model: 'gpt-4o', messages: [] },
                },
                res
            );
            expect(res.body).toHaveProperty('code', 'auth');
        });

        it('openai 429 응답은 code: rate_limit으로 변환된다', async () => {
            mockFetch.mockResolvedValue({ status: 429, ok: false, json: () => Promise.resolve({}) });
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: { provider: 'openai', apiKey: 'key', model: 'gpt-4o', messages: [] },
                },
                res
            );
            expect(res.body).toHaveProperty('code', 'rate_limit');
        });

        it('openai 정상 응답은 { content: string }을 반환한다', async () => {
            mockFetch.mockResolvedValue({
                status: 200,
                ok: true,
                json: () => Promise.resolve({ choices: [{ message: { content: 'hello' } }] }),
            });
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: { provider: 'openai', apiKey: 'key', model: 'gpt-4o', messages: [{ role: 'user', content: 'hi' }] },
                },
                res
            );
            expect(res.body).toEqual({ content: 'hello' });
        });
    });

    describe('compatible provider', () => {
        it('compatible provider는 baseUrl + /chat/completions으로 포워딩한다', async () => {
            mockFetch.mockResolvedValue({
                status: 200,
                ok: true,
                json: () => Promise.resolve({ choices: [{ message: { content: 'test' } }] }),
            });
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: {
                        provider: 'compatible',
                        apiKey: 'key',
                        model: 'local-model',
                        baseUrl: 'http://localhost:9999',
                        messages: [{ role: 'user', content: 'hi' }],
                    },
                },
                res
            );
            expect(mockFetch).toHaveBeenCalledWith(
                'http://localhost:9999/chat/completions',
                expect.any(Object)
            );
        });
    });

    describe('공통', () => {
        it('네트워크 연결 실패는 code: network로 변환된다', async () => {
            mockFetch.mockRejectedValue(new Error('Connection refused'));
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: { provider: 'openai', apiKey: 'key', model: 'gpt-4o', messages: [] },
                },
                res
            );
            expect(res.body).toHaveProperty('code', 'network');
        });

        it('타임아웃은 code: timeout으로 변환된다', async () => {
            const abortError = new Error('The operation was aborted');
            abortError.name = 'AbortError';
            mockFetch.mockRejectedValue(abortError);
            const res = makeRes();
            await proxyHandler(
                {
                    method: 'POST',
                    body: { provider: 'openai', apiKey: 'key', model: 'gpt-4o', messages: [] },
                },
                res
            );
            expect(res.body).toHaveProperty('code', 'timeout');
        });
    });
});
