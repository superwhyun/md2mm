import type { MindMapData, MindMapNode } from '../../types/index.js';

/**
 * 마인드맵 데이터를 Markdown 형식으로 변환
 * root → ## 제목
 * depth 1 이상 → - 항목
 * 들여쓰기: depth당 2칸 공백 (depth 1은 0칸, depth 2는 2칸...)
 * callout → 해당 노드 바로 아래 > 📝 {text}
 */
export function mindMapToMarkdown(data: MindMapData): string {
    const lines: string[] = [];

    function traverse(node: MindMapNode, depth: number) {
        if (depth === 0) {
            lines.push(`## ${node.topic}`);
            lines.push('');
        } else {
            const indent = '  '.repeat(depth - 1);
            lines.push(`${indent}- ${node.topic}`);
        }

        const callout = data.callouts[node.id];
        if (callout) {
            const indent = depth === 0 ? '' : '  '.repeat(depth);
            lines.push(`${indent}> 📝 ${callout.text}`);
            if (depth === 0) {
                lines.push('');
            }
        }

        if (node.children && node.children.length > 0) {
            for (const child of node.children) {
                traverse(child, depth + 1);
            }
        }
    }

    traverse(data.nodeData, 0);
    return lines.join('\n').trim();
}
