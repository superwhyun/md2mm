import { describe, it, expect } from 'vitest';
import { toMindElixirData, fromMindElixirData, toMindElixirFull } from '../transform.js';
import type { MindMapNode, MindMapData } from '../../../types/index.js';

describe('toMindElixirData', () => {
    it('MindMapNode를 mind-elixir 포맷으로 변환한다', () => {
        const node: MindMapNode = { id: 'root', topic: '주제', children: [] };
        const result = toMindElixirData(node);
        expect(result.nodeData.id).toBe('root');
        expect(result.nodeData.topic).toBe('주제');
        expect(result.nodeData.expanded).toBe(true);
    });

    it('중첩된 children이 올바르게 변환된다', () => {
        const node: MindMapNode = {
            id: 'root',
            topic: 'root',
            children: [
                { id: 'n1', topic: 'child', children: [] },
            ],
        };
        const result = toMindElixirData(node);
        expect(result.nodeData.children).toHaveLength(1);
        expect(result.nodeData.children![0].id).toBe('n1');
        expect(result.nodeData.children![0].expanded).toBe(true);
    });

    it('빈 children 배열도 처리된다', () => {
        const node: MindMapNode = { id: 'root', topic: 'test', children: [] };
        const result = toMindElixirData(node);
        expect(result.nodeData.children).toBeDefined();
    });

    it('undefined children도 처리된다', () => {
        const node: MindMapNode = { id: 'root', topic: 'test' };
        const result = toMindElixirData(node);
        expect(result.nodeData.children).toBeUndefined();
    });
});

describe('fromMindElixirData', () => {
    it('mind-elixir 포맷을 MindMapNode로 역변환한다', () => {
        const data = { nodeData: { id: 'root', topic: '주제', children: [], expanded: true } };
        const result = fromMindElixirData(data);
        expect(result.id).toBe('root');
        expect(result.topic).toBe('주제');
    });

    it('toMindElixirData → fromMindElixirData 왕복 후 동일한 데이터가 복원된다', () => {
        const original: MindMapNode = {
            id: 'root',
            topic: '주제',
            children: [
                { id: 'n1', topic: '하위', children: [] },
            ],
        };
        const elixir = toMindElixirData(original);
        const restored = fromMindElixirData(elixir);
        expect(restored.id).toBe(original.id);
        expect(restored.topic).toBe(original.topic);
        expect(restored.children).toHaveLength(1);
        expect(restored.children![0].id).toBe('n1');
    });
});

describe('toMindElixirFull', () => {
    it('MindMapData 전체를 mind-elixir 형태로 변환한다', () => {
        const data: MindMapData = {
            nodeData: { id: 'root', topic: '주제', children: [] },
            callouts: { n1: { nodeId: 'n1', text: 'test', updatedAt: 0 } },
        };
        const result = toMindElixirFull(data);
        expect(result.nodeData.id).toBe('root');
    });
});
