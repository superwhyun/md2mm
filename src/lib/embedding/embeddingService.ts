import type { AppSettings } from '../../types/index.js';

// ---- Local model cache ----
let localPipeline: ((texts: string | string[]) => Promise<number[][]>) | null = null;

async function getLocalPipeline(): Promise<(texts: string | string[]) => Promise<number[][]>> {
    if (localPipeline) return localPipeline;

    const { pipeline } = await import('@xenova/transformers');
    const extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');

    localPipeline = async (texts: string | string[]): Promise<number[][]> => {
        const input = Array.isArray(texts) ? texts : [texts];
        const outputs: number[][] = [];

        for (const text of input) {
            const result = await extractor(text, { pooling: 'mean', normalize: true });
            // result is a Tensor-like object with tolist()
            const vec: number[] = Array.from(result.data as Float32Array);
            outputs.push(vec);
        }

        return outputs;
    };

    return localPipeline;
}

// ---- OpenAI Embeddings API ----

async function openaiEmbed(
    texts: string[],
    apiKey: string,
    model: string
): Promise<number[][]> {
    const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ input: texts, model }),
    });

    if (!response.ok) {
        const body = await response.text();
        throw new Error(`OpenAI Embeddings API error ${response.status}: ${body}`);
    }

    const data = await response.json();
    // OpenAI returns { data: [{ embedding: number[], index: number }] }
    const embeddings: number[][] = new Array(texts.length);
    for (const item of data.data) {
        embeddings[item.index] = item.embedding;
    }
    return embeddings;
}

// ---- Public API ----

/**
 * 단일 텍스트를 임베딩 벡터로 변환
 */
export async function embedText(
    text: string,
    settings: AppSettings
): Promise<number[]> {
    const results = await embedBatch([text], settings);
    return results[0];
}

/**
 * 배치 텍스트를 임베딩 벡터로 변환 (API 콜 최소화)
 */
export async function embedBatch(
    texts: string[],
    settings: AppSettings
): Promise<number[][]> {
    if (texts.length === 0) return [];

    const { embeddingMode, embeddingApiKey, embeddingModel } = settings;

    // OpenAI 모드 또는 auto에서 openai 시도
    if (embeddingMode === 'openai' || embeddingMode === 'auto') {
        if (embeddingApiKey) {
            try {
                return await openaiEmbed(texts, embeddingApiKey, embeddingModel);
            } catch (err) {
                if (embeddingMode === 'openai') {
                    throw err; // openai 전용 모드면 실패 시 throw
                }
                // auto 모드면 local로 fallback
                console.warn('OpenAI embedding failed, falling back to local:', err);
            }
        }
    }

    // Local 모드 (또는 auto fallback)
    if (embeddingMode === 'local' || embeddingMode === 'auto') {
        const pipe = await getLocalPipeline();
        return await pipe(texts);
    }

    throw new Error(`Unknown embedding mode: ${embeddingMode}`);
}

// ---- Math Utilities ----

/**
 * 코사인 유사도 계산 (-1 ~ 1)
 */
export function cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
        throw new Error(`Vector length mismatch: ${a.length} vs ${b.length}`);
    }

    if (a.length === 0) return 0;

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
        dotProduct += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }

    const denominator = Math.sqrt(normA) * Math.sqrt(normB);
    if (denominator === 0) return 0;

    return dotProduct / denominator;
}

/**
 * candidates 중 query와 가장 유사한 노드 찾기
 * candidates가 비어있으면 null 반환
 */
export function findMostSimilar(
    query: number[],
    candidates: Map<string, number[]>
): { nodeId: string; similarity: number } | null {
    if (candidates.size === 0) return null;

    let bestId: string | null = null;
    let bestSimilarity = -Infinity;

    for (const [nodeId, vector] of candidates) {
        const similarity = cosineSimilarity(query, vector);
        if (similarity > bestSimilarity) {
            bestSimilarity = similarity;
            bestId = nodeId;
        }
    }

    if (bestId === null) return null;

    return { nodeId: bestId, similarity: bestSimilarity };
}
