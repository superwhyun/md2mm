import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { AppSettings } from '../../../types/index.js';
import {
    cosineSimilarity,
    findMostSimilar,
} from '../embeddingService.js';

// ---- Cosine Similarity Tests ----

describe('cosineSimilarity', () => {
    it('동일한 벡터는 유사도 1', () => {
        const result = cosineSimilarity([1, 0, 0], [1, 0, 0]);
        expect(result).toBeCloseTo(1, 5);
    });

    it('직교 벡터는 유사도 0', () => {
        const result = cosineSimilarity([1, 0, 0], [0, 1, 0]);
        expect(result).toBeCloseTo(0, 5);
    });

    it('반대 방향 벡터는 유사도 -1', () => {
        const result = cosineSimilarity([1, 0, 0], [-1, 0, 0]);
        expect(result).toBeCloseTo(-1, 5);
    });

    it('임의의 벡터 쌍 계산', () => {
        const a = [1, 2, 3];
        const b = [4, 5, 6];
        const result = cosineSimilarity(a, b);
        expect(result).toBeCloseTo(0.9746, 3);
    });

    it('길이가 다른 벡터는 에러 발생', () => {
        expect(() => cosineSimilarity([1, 2], [1, 2, 3])).toThrow('Vector length mismatch');
    });

    it('빈 벡터는 유사도 0', () => {
        expect(cosineSimilarity([], [])).toBe(0);
    });

    it('모두 0인 벡터는 유사도 0 (제로 노름)', () => {
        expect(cosineSimilarity([0, 0, 0], [0, 0, 0])).toBe(0);
    });
});

// ---- findMostSimilar Tests ----

describe('findMostSimilar', () => {
    it('가장 유사한 nodeId 반환', () => {
        const query = [1, 0, 0];
        const candidates = new Map<string, number[]>([
            ['node-a', [0, 1, 0]],
            ['node-b', [1, 0, 0]],
            ['node-c', [0.5, 0.1, 0]],
        ]);

        const result = findMostSimilar(query, candidates);
        expect(result).not.toBeNull();
        expect(result!.nodeId).toBe('node-b');
        expect(result!.similarity).toBeCloseTo(1, 5);
    });

    it('빈 candidates에서 null 반환', () => {
        const query = [1, 0, 0];
        const candidates = new Map<string, number[]>();

        const result = findMostSimilar(query, candidates);
        expect(result).toBeNull();
    });

    it('단일 candidate 반환', () => {
        const query = [0.5, 0.5];
        const candidates = new Map<string, number[]>([
            ['only', [1, 0]],
        ]);

        const result = findMostSimilar(query, candidates);
        expect(result).not.toBeNull();
        expect(result!.nodeId).toBe('only');
    });
});

// ---- embedText / embedBatch with mocks ----

describe('embedText with mocked fetch', () => {
    const mockSettings: AppSettings = {
        defaultProviderId: null,
        strongModelId: null,
        lightModelId: null,
        embeddingMode: 'openai',
        embeddingApiKey: 'sk-test',
        embeddingModel: 'text-embedding-3-small',
        similarityMergeThreshold: 0.88,
        similarityAttachThreshold: 0.60,
        maxDepth: 3,
    };

    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('OpenAI 모드에서 정상 응답을 벡터로 변환', async () => {
        const mockEmbedding = [0.1, 0.2, 0.3];
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: true,
            json: () => Promise.resolve({
                data: [{ embedding: mockEmbedding, index: 0 }],
            }),
        }));

        const { embedText } = await import('../embeddingService.js');
        const result = await embedText('hello world', mockSettings);

        expect(result).toEqual(mockEmbedding);
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('OpenAI 모드에서 API 에러 발생 시 throw', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: false,
            text: () => Promise.resolve('Unauthorized'),
        }));

        const { embedText } = await import('../embeddingService.js');
        await expect(embedText('hello', mockSettings)).rejects.toThrow('OpenAI Embeddings API error');
    });

    it('auto 모드에서 OpenAI 실패 시 local fallback 없으면 에러 (local 미구현 환경)', async () => {
        const autoSettings = { ...mockSettings, embeddingMode: 'auto' as const };
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: false,
            text: () => Promise.resolve('Server Error'),
        }));

        const { embedText } = await import('../embeddingService.js');
        await expect(embedText('test', autoSettings)).rejects.toThrow();
    });
});

describe('embedBatch', () => {
    const mockSettings: AppSettings = {
        defaultProviderId: null,
        strongModelId: null,
        lightModelId: null,
        embeddingMode: 'openai',
        embeddingApiKey: 'sk-test',
        embeddingModel: 'text-embedding-3-small',
        similarityMergeThreshold: 0.88,
        similarityAttachThreshold: 0.60,
        maxDepth: 3,
    };

    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('빈 배열은 빈 배열 반환', async () => {
        const { embedBatch } = await import('../embeddingService.js');
        const result = await embedBatch([], mockSettings);
        expect(result).toEqual([]);
    });

    it('배치 임베딩이 올바른 순서로 반환', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: true,
            json: () => Promise.resolve({
                data: [
                    { embedding: [0.1, 0.2], index: 0 },
                    { embedding: [0.3, 0.4], index: 1 },
                    { embedding: [0.5, 0.6], index: 2 },
                ],
            }),
        }));

        const { embedBatch } = await import('../embeddingService.js');
        const result = await embedBatch(['a', 'b', 'c'], mockSettings);

        expect(result).toEqual([
            [0.1, 0.2],
            [0.3, 0.4],
            [0.5, 0.6],
        ]);
        expect(fetch).toHaveBeenCalledTimes(1);
    });
});
