import type { MindMapData, MindMapNode } from '../../types/index.js';

/**
 * 마인드맵 데이터를 Markdown 형식으로 변환
 * root → # 제목
 * depth 1 → ## 항목
 * depth 2 → ### 세부
 * depth 3+ → #### 더 깊은 항목
 * callout → 해당 heading 바로 아래 > 📝 {text}
 */
export function mindMapToMarkdown(data: MindMapData): string {
    const lines: string[] = [];

    function traverse(node: MindMapNode, depth: number) {
        const heading = '#'.repeat(Math.min(depth + 1, 4));
        lines.push(`${heading} ${node.topic}`);

        // callout이 있으면 blockquote로 추가
        const callout = data.callouts[node.id];
        if (callout) {
            lines.push(`> 📝 ${callout.text}`);
            lines.push('');
        }

        if (node.children && node.children.length > 0) {
            for (const child of node.children) {
                traverse(child, depth + 1);
            }
        }
    }

    traverse(data.nodeData, 0);
    return lines.join('\n');
}
