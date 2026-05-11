import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import type { MindMapData } from '../../types/index.js';
import {
    saveMindmap,
    loadMindmap,
    clearMindmap,
    saveEmbedding,
    saveEmbeddingsBatch,
    loadEmbedding,
    loadAllEmbeddings,
    deleteEmbedding,
    clearEmbeddings,
    clearAll,
} from '../db.js';

beforeEach(() => {
    // fake-indexeddb stores are not automatically cleared between tests
    return clearAll();
});

const sampleData: MindMapData = {
    nodeData: {
        id: 'root',
        topic: '테스트 마인드맵',
        children: [
            { id: 'child1', topic: '주제1', children: [] },
            { id: 'child2', topic: '주제2', children: [] },
        ],
    },
};

describe('Mindmap CRUD', () => {
    it('saveMindmap → loadMindmap 왕복 일치', async () => {
        await saveMindmap(sampleData);
        const loaded = await loadMindmap();
        expect(loaded).not.toBeNull();
        expect(loaded!.nodeData.topic).toBe('테스트 마인드맵');
        expect(loaded!.nodeData.children).toHaveLength(2);
    });

    it('loadMindmap은 저장된 데이터가 없으면 null 반환', async () => {
        const loaded = await loadMindmap();
        expect(loaded).toBeNull();
    });

    it('clearMindmap 후 loadMindmap은 null', async () => {
        await saveMindmap(sampleData);
        await clearMindmap();
        const loaded = await loadMindmap();
        expect(loaded).toBeNull();
    });

    it('saveMindmap은 기존 데이터를 덮어쓴다', async () => {
        await saveMindmap(sampleData);
        const newData: MindMapData = {
            nodeData: { id: 'root2', topic: '새 데이터', children: [] },
        };
        await saveMindmap(newData);
        const loaded = await loadMindmap();
        expect(loaded!.nodeData.topic).toBe('새 데이터');
        expect(loaded!.nodeData.id).toBe('root2');
    });
});

describe('Embedding CRUD', () => {
    it('saveEmbedding → loadEmbedding 왕복 일치', async () => {
        const vector = [0.1, 0.2, 0.3, 0.4, 0.5];
        await saveEmbedding('node-1', vector);
        const loaded = await loadEmbedding('node-1');
        expect(loaded).not.toBeNull();
        expect(loaded).toEqual(vector);
    });

    it('loadEmbedding은 없는 nodeId에 대해 null 반환', async () => {
        const loaded = await loadEmbedding('nonexistent');
        expect(loaded).toBeNull();
    });

    it('deleteEmbedding 후 loadEmbedding은 null', async () => {
        await saveEmbedding('node-x', [0.1, 0.2]);
        await deleteEmbedding('node-x');
        const loaded = await loadEmbedding('node-x');
        expect(loaded).toBeNull();
    });
});

describe('Embedding Batch', () => {
    it('saveEmbeddingsBatch → loadAllEmbeddings 맵 크기 검증', async () => {
        const entries = [
            { nodeId: 'a', vector: [1, 2, 3] },
            { nodeId: 'b', vector: [4, 5, 6] },
            { nodeId: 'c', vector: [7, 8, 9] },
        ];
        await saveEmbeddingsBatch(entries);
        const all = await loadAllEmbeddings();
        expect(all.size).toBe(3);
        expect(all.get('a')).toEqual([1, 2, 3]);
        expect(all.get('b')).toEqual([4, 5, 6]);
        expect(all.get('c')).toEqual([7, 8, 9]);
    });

    it('saveEmbeddingsBatch 빈 배열도 에러 없이 처리', async () => {
        await saveEmbeddingsBatch([]);
        const all = await loadAllEmbeddings();
        expect(all.size).toBe(0);
    });

    it('saveEmbeddingsBatch는 기존 임베딩을 덮어쓴다', async () => {
        await saveEmbedding('a', [1, 2, 3]);
        await saveEmbeddingsBatch([{ nodeId: 'a', vector: [9, 9, 9] }]);
        const loaded = await loadEmbedding('a');
        expect(loaded).toEqual([9, 9, 9]);
    });
});

describe('clearAll', () => {
    it('clearAll 후 loadMindmap → null, loadAllEmbeddings → 빈 맵', async () => {
        await saveMindmap(sampleData);
        await saveEmbeddingsBatch([
            { nodeId: 'x', vector: [1, 2] },
            { nodeId: 'y', vector: [3, 4] },
        ]);

        // 저장 확인
        expect(await loadMindmap()).not.toBeNull();
        expect((await loadAllEmbeddings()).size).toBe(2);

        // 초기화
        await clearAll();

        // 초기화 확인
        expect(await loadMindmap()).toBeNull();
        expect((await loadAllEmbeddings()).size).toBe(0);
    });
});

describe('clearEmbeddings', () => {
    it('clearEmbeddings는 임베딩만 제거하고 마인드맵은 유지', async () => {
        await saveMindmap(sampleData);
        await saveEmbedding('node-1', [0.1, 0.2]);
        await clearEmbeddings();

        // 임베딩은 제거됨
        expect(await loadEmbedding('node-1')).toBeNull();

        // 마인드맵은 유지됨
        const mindmap = await loadMindmap();
        expect(mindmap).not.toBeNull();
        expect(mindmap!.nodeData.topic).toBe('테스트 마인드맵');
    });
});
