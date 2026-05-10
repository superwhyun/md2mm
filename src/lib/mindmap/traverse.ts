import type { MindMapNode } from '../../types/index.js';

/**
 * 마인드맵 노드를 순회하며 콜백 실행
 */
export function traverseNodes(
    node: MindMapNode,
    callback: (node: MindMapNode) => void
): void {
    callback(node);
    if (node.children) {
        for (const child of node.children) {
            traverseNodes(child, callback);
        }
    }
}

/**
 * 모든 노드 ID와 토픽을 수집
 */
export function collectNodes(node: MindMapNode): Array<{ id: string; topic: string }> {
    const nodes: Array<{ id: string; topic: string }> = [];
    traverseNodes(node, (n) => {
        nodes.push({ id: n.id, topic: n.topic });
    });
    return nodes;
}
