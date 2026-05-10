import type { MindMapNode, MindMapData } from '../../types/index.js';

// mind-elixir의 데이터 형태
interface MindElixirNode {
    id: string;
    topic: string;
    children?: MindElixirNode[];
    expanded?: boolean;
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
    return {
        id: node.id,
        topic: node.topic,
        children: node.children?.map(convertNode),
        expanded: true, // 기본적으로 펼쳐진 상태
    };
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
