import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { LLMProvider } from '../../../types/index.js';
import { buildSubtree } from '../subtreeBuilder.js';

const mockProvider: LLMProvider = {
    id: 'test-provider',
    name: 'Test Provider',
    type: 'openai',
    apiKey: 'sk-test',
    model: 'gpt-4o-mini',
};

beforeEach(() => {
    vi.restoreAllMocks();
});

describe('buildSubtree', () => {
    it('정상 JSON 응답 → SubtreeNode 반환', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: true,
            headers: { get: () => null },
            json: () => Promise.resolve({
                content: JSON.stringify({
                    id: 't1',
                    topic: '핵심 주제',
                    children: [
                        { id: 't2', topic: '세부 1', children: [] },
                        { id: 't3', topic: '세부 2', children: [] },
                    ],
                }),
            }),
        }));

        const result = await buildSubtree('테스트 텍스트', mockProvider);

        expect(result.id).toBe('t1');
        expect(result.topic).toBe('핵심 주제');
        expect(result.children).toHaveLength(2);
        expect(result.children[0].topic).toBe('세부 1');
    });

    it('```json 코드블록으로 감싸진 응답도 파싱된다', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: true,
            headers: { get: () => null },
            json: () => Promise.resolve({
                content: '```json\n{"id":"t1","topic":"주제","children":[]}\n```',
            }),
        }));

        const result = await buildSubtree('test', mockProvider);
        expect(result.topic).toBe('주제');
    });

    it('잘못된 JSON 응답 → 재시도 후 단일 노드 fallback', async () => {
        // 두 번 모두 실패하는 응답
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: true,
            headers: { get: () => null },
            json: () => Promise.resolve({
                content: '이것은 JSON이 아닌 일반 텍스트 응답입니다.',
            }),
        }));

        const result = await buildSubtree('테스트 입력 텍스트입니다', mockProvider);

        expect(result.id).toBe('t1');
        expect(result.topic).toContain('테스트');
        expect(result.children).toEqual([]);
    });

    it('topic이 빈 응답 → fallback', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: true,
            headers: { get: () => null },
            json: () => Promise.resolve({
                content: JSON.stringify({ id: 't1', topic: '', children: [] }),
            }),
        }));

        const result = await buildSubtree('test', mockProvider);
        expect(result.topic.length).toBeGreaterThan(0);
    });

    it('children 없는 응답도 정상 처리', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: true,
            headers: { get: () => null },
            json: () => Promise.resolve({
                content: JSON.stringify({ id: 't1', topic: '단일', children: [] }),
            }),
        }));

        const result = await buildSubtree('test', mockProvider);
        expect(result.children).toEqual([]);
    });

    it('중첩된 children 구조 파싱', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: true,
            headers: { get: () => null },
            json: () => Promise.resolve({
                content: JSON.stringify({
                    id: 't1',
                    topic: '루트',
                    children: [
                        {
                            id: 't2',
                            topic: '자식',
                            children: [
                                { id: 't3', topic: '손자', children: [] },
                            ],
                        },
                    ],
                }),
            }),
        }));

        const result = await buildSubtree('test', mockProvider);
        expect(result.children[0].children[0].topic).toBe('손자');
    });
});
