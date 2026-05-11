import { describe, it, expect } from 'vitest';
import { mindMapToMarkdown } from '../toMarkdown.js';
import type { MindMapData, MindMapNode } from '../../../types/index.js';

function makeData(topic: string, children?: MindMapNode[]): MindMapData {
    return {
        nodeData: { id: 'root', topic, children },
    };
}

function makeNode(id: string, topic: string, children?: MindMapNode[]): MindMapNode {
    return { id, topic, children };
}

describe('mindMapToMarkdown', () => {
    it('root 노드가 h2(##)로 변환된다', () => {
        const data = makeData('중심 주제');
        const result = mindMapToMarkdown(data);
        expect(result).toBe('## 중심 주제');
    });

    it('depth 1 노드가 bullet(-)으로 변환된다', () => {
        const data = makeData('중심', [
            makeNode('n1', '하위'),
        ]);
        const result = mindMapToMarkdown(data);
        expect(result).toContain('## 중심');
        expect(result).toContain('- 하위');
    });

    it('depth 2 노드가 2칸 들여쓰기된 bullet으로 변환된다', () => {
        const data = makeData('root', [
            makeNode('n1', 'child', [
                makeNode('n2', 'grandchild'),
            ]),
        ]);
        const result = mindMapToMarkdown(data);
        expect(result).toContain('  - grandchild');
    });

    it('depth 3 노드는 4칸 들여쓰기된 bullet으로 변환된다', () => {
        const data = makeData('root', [
            makeNode('n1', 'c1', [
                makeNode('n2', 'c2', [
                    makeNode('n3', 'c3'),
                ]),
            ]),
        ]);
        const result = mindMapToMarkdown(data);
        expect(result).toContain('    - c3');
    });

    it('children이 없는 노드도 정상 출력된다', () => {
        const data = makeData('주제');
        const result = mindMapToMarkdown(data);
        expect(result).toBe('## 주제');
    });

    it('여러 depth가 혼재해도 올바른 들여쓰기로 출력된다', () => {
        const data = makeData('root', [
            makeNode('n1', 'h2-1', [
                makeNode('n2', 'h3-1'),
            ]),
            makeNode('n3', 'h2-2', [
                makeNode('n4', 'h3-2', [
                    makeNode('n5', 'h4-1'),
                ]),
            ]),
        ]);
        const result = mindMapToMarkdown(data);
        const lines = result.split('\n');
        expect(lines[0]).toBe('## root');
        expect(lines.some(l => l === '- h2-1')).toBe(true);
        expect(lines.some(l => l === '  - h3-1')).toBe(true);
        expect(lines.some(l => l === '- h2-2')).toBe(true);
        expect(lines.some(l => l === '    - h4-1')).toBe(true);
    });

    it('특수문자가 포함된 topic도 그대로 출력된다', () => {
        const data = makeData('test@#$');
        const result = mindMapToMarkdown(data);
        expect(result).toContain('test@#$');
    });
});
