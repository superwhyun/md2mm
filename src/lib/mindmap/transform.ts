import type { MindMapNode, MindMapData } from '../../types/index.js';

// mind-elixir의 데이터 형태
interface MindElixirNode {
    id: string;
    topic: string;
    children?: MindElixirNode[];
    expanded?: boolean;
    style?: { background?: string; border?: string };
}

interface MindElixirData {
    nodeData: MindElixirNode;
}

/**
 * 앱의 MindMapNode를 mind-elixir 형태로 변환
 */
export function toMindElixirData(node: MindMapNode): MindElixirData {
    return {
        nodeData: convertNode(node),
    };
}

function convertNode(node: MindMapNode): MindElixirNode {
    const base: MindElixirNode = {
        id: node.id,
        topic: node.topic,
        children: node.children?.map(convertNode),
        expanded: true,
    };

    // pending 노드에 amber dashed 스타일 적용
    if (node.pending) {
        base.style = {
            background: 'rgba(245, 158, 11, 0.08)',
            border: '2px dashed #f59e0b',
        };
    }

    return base;
}

/**
 * mind-elixir 데이터를 앱의 MindMapNode로 역변환
 */
export function fromMindElixirData(data: MindElixirData): MindMapNode {
    return parseNode(data.nodeData);
}

function parseNode(node: MindElixirNode): MindMapNode {
    return {
        id: node.id,
        topic: node.topic,
        children: node.children?.map(parseNode),
    };
}

/**
 * MindMapData 전체를 mind-elixir 형태로 변환
 */
export function toMindElixirFull(data: MindMapData): MindElixirData {
    return toMindElixirData(data.nodeData);
}
