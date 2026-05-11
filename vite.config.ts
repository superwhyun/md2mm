import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import type { IncomingMessage, ServerResponse } from 'http'

function apiProxyMiddleware() {
    return {
        name: 'api-proxy',
        configureServer(server: { middlewares: { use: (path: string, handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void } }) {
            server.middlewares.use('/api/llm-proxy', async (req, res) => {
                if (req.method !== 'POST') {
                    res.writeHead(405, { 'Content-Type': 'application/json' })
                    res.end(JSON.stringify({ error: 'Method not allowed', code: 'server' }))
                    return
                }

                let body = ''
                req.on('data', (chunk: Buffer) => { body += chunk.toString() })
                req.on('end', async () => {
                    try {
                        const parsed = JSON.parse(body)
                        const { provider, baseUrl, apiKey, model, messages, max_tokens, stream: isStream } = parsed

                        if (!provider || !apiKey || !model || !messages) {
                            res.writeHead(400, { 'Content-Type': 'application/json' })
                            res.end(JSON.stringify({ error: 'Missing required fields', code: 'server' }))
                            return
                        }

                        let targetUrl: string
                        let headers: Record<string, string>
                        let reqBody: Record<string, unknown>

                        if (provider === 'anthropic') {
                            targetUrl = 'https://api.anthropic.com/v1/messages'
                            headers = { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' }
                            reqBody = { model, messages, max_tokens: max_tokens ?? 4096, ...(isStream && { stream: true }) }
                        } else if (provider === 'openai') {
                            targetUrl = 'https://api.openai.com/v1/chat/completions'
                            headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }
                            reqBody = { model, messages, max_tokens, ...(isStream && { stream: true, stream_options: { include_usage: true } }) }
                        } else if (provider === 'grok') {
                            targetUrl = 'https://api.x.ai/v1/chat/completions'
                            headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }
                            reqBody = {
                                model, messages, max_tokens,
                                ...(isStream && { stream: true }),
                                ...(parsed.reasoningEffort && parsed.reasoningEffort !== 'none' && { reasoning_effort: parsed.reasoningEffort }),
                            }
                        } else if (provider === 'compatible') {
                            if (!baseUrl) {
                                res.writeHead(400, { 'Content-Type': 'application/json' })
                                res.end(JSON.stringify({ error: 'baseUrl required', code: 'server' }))
                                return
                            }
                            targetUrl = `${baseUrl.replace(/\/$/, '')}/chat/completions`
                            headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }
                            reqBody = { model, messages, max_tokens, ...(isStream && { stream: true }) }
                        } else {
                            res.writeHead(400, { 'Content-Type': 'application/json' })
                            res.end(JSON.stringify({ error: 'Invalid provider', code: 'server' }))
                            return
                        }

                        try {
                            console.log(`Proxying request to: ${targetUrl}`)
                            const response = await fetch(targetUrl, {
                                method: 'POST',
                                headers,
                                body: JSON.stringify(reqBody),
                            })

                            // 스트리밍 응답 처리
                            if (isStream && response.ok) {
                                res.writeHead(200, {
                                    'Content-Type': 'text/event-stream',
                                    'Cache-Control': 'no-cache',
                                    'Connection': 'keep-alive',
                                    'X-Content-Type-Options': 'nosniff',
                                })

                                const reader = response.body?.getReader()
                                if (!reader) {
                                    res.end()
                                    return
                                }

                                const decoder = new TextDecoder()
                                try {
                                    while (true) {
                                        const { done, value } = await reader.read()
                                        if (done) break
                                        const chunk = decoder.decode(value, { stream: true })
                                        // SSE 형식으로 클라이언트에 전달
                                        const lines = chunk.split('\n')
                                        for (const line of lines) {
                                            if (line.trim()) {
                                                res.write(`data: ${line.startsWith('data: ') ? line.slice(6) : line}\n\n`)
                                            }
                                        }
                                    }
                                } catch {
                                    res.write('data: [ERROR]\n\n')
                                }
                                res.write('data: [DONE]\n\n')
                                res.end()
                                return
                            }

                            // 일반 응답 처리
                            if (response.status === 401 || response.status === 403) {
                                res.writeHead(200, { 'Content-Type': 'application/json' })
                                res.end(JSON.stringify({ error: 'Authentication failed', code: 'auth' }))
                                return
                            }
                            if (response.status === 429) {
                                res.writeHead(200, { 'Content-Type': 'application/json' })
                                res.end(JSON.stringify({ error: 'Rate limit exceeded', code: 'rate_limit' }))
                                return
                            }
                            if (!response.ok) {
                                res.writeHead(200, { 'Content-Type': 'application/json' })
                                res.end(JSON.stringify({ error: 'Server error', code: 'server' }))
                                return
                            }

                            const data = await response.json()
                            let content: string
                            if (provider === 'anthropic') {
                                content = data.content?.[0]?.text ?? ''
                            } else {
                                content = data.choices?.[0]?.message?.content ?? ''
                            }
                            res.writeHead(200, { 'Content-Type': 'application/json' })
                            res.end(JSON.stringify({ content }))
                        } catch {
                            res.writeHead(200, { 'Content-Type': 'application/json' })
                            res.end(JSON.stringify({ error: 'Network error', code: 'network' }))
                        }
                    } catch {
                        res.writeHead(400, { 'Content-Type': 'application/json' })
                        res.end(JSON.stringify({ error: 'Invalid JSON', code: 'server' }))
                    }
                })
            })
        },
    }
}

export default defineConfig({
    plugins: [react(), tailwindcss(), apiProxyMiddleware()],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
})
