import type { AppSettings } from '../../types/index.js';
import type { SubtreeNode } from './subtreeBuilder.js';
import { embedText } from '../embedding/embeddingService.js';
import { loadAllEmbeddings } from '../db.js';
import { findMostSimilar } from '../embedding/embeddingService.js';

export type PlacementResult = {
    targetNodeId: string;
    placement: 'child' | 'root-child';
    similarity: number;
    shouldMerge: boolean;
};

export async function placeSubtree(
    subtree: SubtreeNode,
    settings: AppSettings
): Promise<PlacementResult> {
    // 서브트리 루트 임베딩
    const queryVector = await embedText(subtree.topic, settings);

    // 기존 노드 임베딩 로드
    const candidates = await loadAllEmbeddings();

    // 임베딩 맵이 비어있으면 루트 바로 아래
    if (candidates.size === 0) {
        return {
            targetNodeId: 'root',
            placement: 'root-child',
            similarity: 0,
            shouldMerge: false,
        };
    }

    // 가장 유사한 노드 찾기
    const best = findMostSimilar(queryVector, candidates);

    if (!best) {
        return {
            targetNodeId: 'root',
            placement: 'root-child',
            similarity: 0,
            shouldMerge: false,
        };
    }

    const { similarity, nodeId } = best;

    // 유사도에 따른 배치 결정
    if (similarity >= settings.similarityMergeThreshold) {
        return {
            targetNodeId: nodeId,
            placement: 'child',
            similarity,
            shouldMerge: true,
        };
    }

    if (similarity >= settings.similarityAttachThreshold) {
        return {
            targetNodeId: nodeId,
            placement: 'child',
            similarity,
            shouldMerge: false,
        };
    }

    // 유사도가 너무 낮으면 루트 바로 아래
    return {
        targetNodeId: 'root',
        placement: 'root-child',
        similarity,
        shouldMerge: false,
    };
}