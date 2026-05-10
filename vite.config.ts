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
                        const { provider, baseUrl, apiKey, model, messages, max_tokens } = parsed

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
                            reqBody = { model, messages, max_tokens: max_tokens ?? 4096 }
                        } else if (provider === 'openai') {
                            targetUrl = 'https://api.openai.com/v1/chat/completions'
                            headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }
                            reqBody = { model, messages, max_tokens }
                        } else if (provider === 'compatible') {
                            if (!baseUrl) {
                                res.writeHead(400, { 'Content-Type': 'application/json' })
                                res.end(JSON.stringify({ error: 'baseUrl required', code: 'server' }))
                                return
                            }
                            targetUrl = `${baseUrl.replace(/\/$/, '')}/chat/completions`
                            headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }
                            reqBody = { model, messages, max_tokens }
                        } else {
                            res.writeHead(400, { 'Content-Type': 'application/json' })
                            res.end(JSON.stringify({ error: 'Invalid provider', code: 'server' }))
                            return
                        }

                        try {
                            const controller = new AbortController()
                            const timeoutId = setTimeout(() => controller.abort(), 60000)
                            const response = await fetch(targetUrl, {
                                method: 'POST',
                                headers,
                                body: JSON.stringify(reqBody),
                                signal: controller.signal,
                            })
                            clearTimeout(timeoutId)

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
                        } catch (err) {
                            if (err instanceof Error && err.name === 'AbortError') {
                                res.writeHead(200, { 'Content-Type': 'application/json' })
                                res.end(JSON.stringify({ error: 'Request timeout', code: 'timeout' }))
                            } else {
                                res.writeHead(200, { 'Content-Type': 'application/json' })
                                res.end(JSON.stringify({ error: 'Network error', code: 'network' }))
                            }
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
