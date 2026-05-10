import { describe, it, expect } from 'vitest';
import { markdownToMindMap } from '../fromMarkdown.js';
import { mindMapToMarkdown } from '../toMarkdown.js';

describe('markdownToMindMap', () => {
    it('## 제목을 root 노드로 파싱한다', () => {
        const md = `## 중심 주제`;
        const result = markdownToMindMap(md);
        expect(result.nodeData.topic).toBe('중심 주제');
        expect(result.nodeData.id).toBe('root');
        expect(result.nodeData.children).toEqual([]);
    });

    it('- bullet을 depth 1 자식으로 파싱한다', () => {
        const md = `## 중심 주제\n- 항목 1\n- 항목 2`;
        const result = markdownToMindMap(md);
        expect(result.nodeData.children?.length).toBe(2);
        expect(result.nodeData.children?.[0].topic).toBe('항목 1');
        expect(result.nodeData.children?.[1].topic).toBe('항목 2');
    });

    it('  - 들여쓰기 bullet을 depth 2 자식으로 파싱한다', () => {
        const md = `## 중심 주제\n- 항목 1\n  - 세부 1\n  - 세부 2`;
        const result = markdownToMindMap(md);
        const child = result.nodeData.children?.[0];
        expect(child?.topic).toBe('항목 1');
        expect(child?.children?.length).toBe(2);
        expect(child?.children?.[0].topic).toBe('세부 1');
        expect(child?.children?.[1].topic).toBe('세부 2');
    });

    it('> 📝 callout을 직전 노드의 callout으로 파싱한다', () => {
        const md = `## 중심 주제\n> 📝 루트 메모\n- 항목 1\n  > 📝 항목 1 메모`;
        const result = markdownToMindMap(md);
        const rootCallout = result.callouts['root'];
        expect(rootCallout).toBeDefined();
        expect(rootCallout.text).toBe('루트 메모');

        const child = result.nodeData.children?.[0];
        const childCallout = result.callouts[child!.id];
        expect(childCallout).toBeDefined();
        expect(childCallout.text).toBe('항목 1 메모');
    });

    it('export → import 왕복 후 동일한 트리 구조가 복원된다', () => {
        const originalData = {
            nodeData: {
                id: 'root',
                topic: '중심 주제',
                children: [
                    {
                        id: 'c1',
                        topic: '하위 1',
                        children: [
                            { id: 'c1-1', topic: '세부 1' }
                        ]
                    }
                ]
            },
            callouts: {
                'root': { nodeId: 'root', text: '루트 메모', updatedAt: 123 },
                'c1': { nodeId: 'c1', text: '하위 1 메모', updatedAt: 123 }
            }
        };

        const md = mindMapToMarkdown(originalData);
        const parsed = markdownToMindMap(md);

        expect(parsed.nodeData.topic).toBe(originalData.nodeData.topic);
        expect(parsed.nodeData.children?.[0].topic).toBe(originalData.nodeData.children[0].topic);
        expect(parsed.nodeData.children?.[0].children?.[0].topic).toBe(originalData.nodeData.children[0].children[0].topic);

        // id가 새로 생성되므로 callout도 매칭 확인
        const parsedChildId = parsed.nodeData.children?.[0].id;
        expect(parsed.callouts['root'].text).toBe('루트 메모');
        expect(parsed.callouts[parsedChildId!].text).toBe('하위 1 메모');
    });

    it('## 없으면 Error를 throw한다', () => {
        const md = `- 항목 1\n- 항목 2`;
        expect(() => markdownToMindMap(md)).toThrow('올바른 마인드맵 Markdown 형식이 아닙니다.');
    });

    it('bullet 없이 ## 만 있으면 단일 노드 트리를 반환한다', () => {
        const md = `## 단일 노드 주제`;
        const result = markdownToMindMap(md);
        expect(result.nodeData.topic).toBe('단일 노드 주제');
        expect(result.nodeData.children).toEqual([]);
        expect(Object.keys(result.callouts).length).toBe(0);
    });
});
