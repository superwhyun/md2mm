import type { MindMapData, MindMapNode, Callout } from '../../types/index.js';

/**
 * 마크다운 텍스트를 파싱하여 MindMapData로 변환합니다.
 * @throws {Error} 올바른 형식이 아닐 경우
 */
export function markdownToMindMap(markdown: string): MindMapData {
    const lines = markdown.split('\n');
    let rootNode: MindMapNode | null = null;
    const callouts: Record<string, Callout> = {};
    const nodeStack: { node: MindMapNode; depth: number }[] = [];

    // Helper to generate a unique ID
    const generateId = () => crypto.randomUUID();

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.trim() === '') continue;

        // 1. Root node parsing (must be ## )
        if (line.startsWith('## ')) {
            if (rootNode) {
                // 이미 루트 노드가 있는 경우 (추가적인 ## 은 무시하거나 에러처리. 현재 구현은 루트 1개만 허용)
                continue;
            }
            rootNode = {
                id: 'root', // root 노드는 'root'로 고정하거나 random UUID 가능. 여기선 'root'
                topic: line.slice(3).trim(),
                children: []
            };
            nodeStack.push({ node: rootNode, depth: 0 });
            continue;
        }

        if (!rootNode) {
            // "## " 가 없으면 Error
            // 주석이나 앞의 빈 줄은 무시되지만, 첫 번째 의미 있는 줄이 ## 이 아니면 에러.
            throw new Error('올바른 마인드맵 Markdown 형식이 아닙니다.');
        }

        // 2. Callout parsing
        // 들여쓰기된 blockquote 형태 (e.g. `  > 📝 메모` or `> 📝 메모`)
        const calloutMatch = line.match(/^(\s*)>\s*📝\s*(.*)$/);
        if (calloutMatch) {
            if (nodeStack.length === 0) continue;
            // 가장 최근에 파싱된 노드의 Callout으로 등록
            const lastNode = nodeStack[nodeStack.length - 1].node;
            callouts[lastNode.id] = {
                nodeId: lastNode.id,
                text: calloutMatch[2].trim(),
                updatedAt: Date.now()
            };
            continue;
        }

        // 3. Bullet parsing (depth)
        const bulletMatch = line.match(/^(\s*)-\s+(.*)$/);
        if (bulletMatch) {
            const indentSpaces = bulletMatch[1].length;
            // 공백 2개당 1 depth. (최소 depth 1)
            const depth = Math.floor(indentSpaces / 2) + 1;
            const topic = bulletMatch[2].trim();

            const newNode: MindMapNode = {
                id: generateId(),
                topic,
                children: []
            };

            // 스택에서 현재 depth보다 크거나 같은 노드들은 팝
            while (nodeStack.length > 0 && nodeStack[nodeStack.length - 1].depth >= depth) {
                nodeStack.pop();
            }

            if (nodeStack.length === 0) {
                // 스택이 비면 비정상 구조 (root가 팝된 경우)
                // 방어적 코드로 root에 붙임
                nodeStack.push({ node: rootNode, depth: 0 });
            }

            const parentNode = nodeStack[nodeStack.length - 1].node;
            if (!parentNode.children) {
                parentNode.children = [];
            }
            parentNode.children.push(newNode);

            nodeStack.push({ node: newNode, depth });
            continue;
        }
    }

    if (!rootNode) {
        throw new Error('올바른 마인드맵 Markdown 형식이 아닙니다.');
    }

    return {
        nodeData: rootNode,
        callouts
    };
}
