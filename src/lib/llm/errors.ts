export class LLMError extends Error {
    constructor(
        message: string,
        public code: 'auth' | 'rate_limit' | 'timeout' | 'parse' | 'network' | 'server',
        public retryAfter?: number
    ) {
        super(message);
        this.name = 'LLMError';
    }
}
