import { describe, it, expect } from 'vitest';
import { traverseNodes, collectNodes } from '../traverse.js';
import type { MindMapNode } from '../../../types/index.js';

describe('traverseNodes', () => {
    it('단일 노드 트리에서 callback이 1번 호출된다', () => {
        const node: MindMapNode = { id: 'root', topic: 'test', children: [] };
        const calls: MindMapNode[] = [];
        traverseNodes(node, (n) => calls.push(n));
        expect(calls).toHaveLength(1);
        expect(calls[0].id).toBe('root');
    });

    it('3개 노드 트리에서 모든 노드에 callback이 호출된다', () => {
        const node: MindMapNode = {
            id: 'root',
            topic: 'root',
            children: [
                { id: 'n1', topic: 'c1', children: [] },
                { id: 'n2', topic: 'c2', children: [] },
            ],
        };
        const calls: MindMapNode[] = [];
        traverseNodes(node, (n) => calls.push(n));
        expect(calls).toHaveLength(3);
    });

    it('깊은 중첩 트리에서 모든 노드를 방문한다', () => {
        const node: MindMapNode = {
            id: 'root',
            topic: 'r',
            children: [
                {
                    id: 'n1',
                    topic: 'c1',
                    children: [
                        { id: 'n2', topic: 'c2', children: [] },
                    ],
                },
            ],
        };
        const calls: MindMapNode[] = [];
        traverseNodes(node, (n) => calls.push(n));
        expect(calls).toHaveLength(3);
    });

    it('children이 빈 배열인 노드에서 크래시 없이 동작한다', () => {
        const node: MindMapNode = { id: 'root', topic: 'test', children: [] };
        const calls: MindMapNode[] = [];
        expect(() => traverseNodes(node, (n) => calls.push(n))).not.toThrow();
    });

    it('callback에서 수집한 topic 목록이 올바른 순서로 반환된다', () => {
        const node: MindMapNode = {
            id: 'root',
            topic: 'root',
            children: [
                { id: 'n1', topic: 'first', children: [] },
                { id: 'n2', topic: 'second', children: [] },
            ],
        };
        const topics: string[] = [];
        traverseNodes(node, (n) => topics.push(n.topic));
        expect(topics[0]).toBe('root');
        expect(topics[1]).toBe('first');
        expect(topics[2]).toBe('second');
    });
});

describe('collectNodes', () => {
    it('모든 노드의 id와 topic을 수집한다', () => {
        const node: MindMapNode = {
            id: 'root',
            topic: 'root',
            children: [
                { id: 'n1', topic: 'child', children: [] },
            ],
        };
        const result = collectNodes(node);
        expect(result).toHaveLength(2);
        expect(result[0]).toEqual({ id: 'root', topic: 'root' });
        expect(result[1]).toEqual({ id: 'n1', topic: 'child' });
    });
});
