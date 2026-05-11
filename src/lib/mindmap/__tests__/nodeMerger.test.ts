import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { LLMProvider } from '../../../types/index.js';
import { mergeNodes } from '../nodeMerger.js';

const mockProvider: LLMProvider = {
    id: 'test',
    name: 'Test',
    type: 'openai',
    apiKey: 'sk-test',
    model: 'gpt-4o-mini',
};

beforeEach(() => {
    vi.restoreAllMocks();
});

describe('mergeNodes', () => {
    it('LLM 응답 텍스트를 반환한다', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: true,
            headers: { get: () => null },
            json: () => Promise.resolve({ content: '인공지능과 머신러닝의 기초' }),
        }));

        const result = await mergeNodes('인공지능', '머신러닝 기초', mockProvider);
        expect(result).toBe('인공지능과 머신러닝의 기초');
    });

    it('LLM 실패 시 "/"로 연결된 텍스트 반환', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

        const result = await mergeNodes('A', 'B', mockProvider);
        expect(result).toBe('A / B');
    });

    it('빈 문자열 응답 시 "/"로 연결', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: true,
            headers: { get: () => null },
            json: () => Promise.resolve({ content: '' }),
        }));

        const result = await mergeNodes('X', 'Y', mockProvider);
        expect(result).toBe('X / Y');
    });
});
