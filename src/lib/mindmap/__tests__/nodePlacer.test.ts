import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockEmbedText, mockLoadAllEmbeddings, computeSim } = vi.hoisted(() => {
    const mocks = {
        mockEmbedText: vi.fn(),
        mockLoadAllEmbeddings: vi.fn(),
    };

    function computeSim(a: number[], b: number[]): number {
        let dot = 0;
        for (let i = 0; i < Math.min(a.length, b.length); i++) {
            dot += a[i] * b[i];
        }
        return dot;
    }

    return { ...mocks, computeSim };
});

vi.mock('../../embedding/embeddingService.js', () => ({
    embedText: mockEmbedText,
    cosineSimilarity: (a: number[], b: number[]) => computeSim(a, b),
    findMostSimilar: (query: number[], candidates: Map<string, number[]>) => {
        if (candidates.size === 0) return null;
        let bestId = '';
        let bestSim = -Infinity;
        for (const [nodeId, vec] of candidates) {
            const sim = computeSim(query, vec);
            if (sim > bestSim) {
                bestSim = sim;
                bestId = nodeId;
            }
        }
        if (bestId === '') return null;
        return { nodeId: bestId, similarity: bestSim };
    },
}));

vi.mock('../../db.js', () => ({
    loadAllEmbeddings: mockLoadAllEmbeddings,
}));

import type { AppSettings } from '../../../types/index.js';
import type { SubtreeNode } from '../subtreeBuilder.js';
import { placeSubtree } from '../nodePlacer.js';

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

const mockSubtree: SubtreeNode = {
    id: 't1',
    topic: '테스트 서브트리',
    children: [],
};

beforeEach(() => {
    vi.clearAllMocks();
});

describe('placeSubtree', () => {
    it('유사도 0.90 → shouldMerge: true', async () => {
        mockEmbedText.mockResolvedValue([1, 0]);
        mockLoadAllEmbeddings.mockResolvedValue(new Map([
            ['node-1', [1, 0]],
        ]));

        const result = await placeSubtree(mockSubtree, mockSettings);

        expect(result.shouldMerge).toBe(true);
        expect(result.targetNodeId).toBe('node-1');
    });

    it('유사도 0.75 → placement: child, shouldMerge: false', async () => {
        mockEmbedText.mockResolvedValue([1, 0]);
        mockLoadAllEmbeddings.mockResolvedValue(new Map([
            ['node-2', [0.75, 0.66]],
        ]));

        const result = await placeSubtree(mockSubtree, mockSettings);

        expect(result.placement).toBe('child');
        expect(result.shouldMerge).toBe(false);
        expect(result.targetNodeId).toBe('node-2');
    });

    it('유사도 0.40 → placement: root-child', async () => {
        mockEmbedText.mockResolvedValue([1, 0]);
        mockLoadAllEmbeddings.mockResolvedValue(new Map([
            ['node-3', [0, 1]],
        ]));

        const result = await placeSubtree(mockSubtree, mockSettings);

        expect(result.placement).toBe('root-child');
        expect(result.targetNodeId).toBe('root');
        expect(result.shouldMerge).toBe(false);
    });

    it('빈 임베딩 맵 → placement: root-child', async () => {
        mockEmbedText.mockResolvedValue([0.1, 0.2]);
        mockLoadAllEmbeddings.mockResolvedValue(new Map());

        const result = await placeSubtree(mockSubtree, mockSettings);

        expect(result.placement).toBe('root-child');
        expect(result.targetNodeId).toBe('root');
        expect(result.shouldMerge).toBe(false);
    });
});
