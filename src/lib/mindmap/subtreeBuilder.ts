import type { LLMProvider } from '../../types/index.js';
import { callLLM } from '../llm/client.js';

export type SubtreeNode = {
    id: string;
    topic: string;
    children: SubtreeNode[];
};

const SYSTEM_PROMPT = `당신은 텍스트를 마인드맵 서브트리로 변환하는 전문가입니다.

[지시사항]
- 입력 텍스트의 계층 구조를 파악하여 서브트리 JSON으로 변환하세요.
- 루트 노드는 텍스트의 핵심 주제를 소제목 스타일(구 또는 명사형)로 작성하세요.
- 중간 노드도 소제목 스타일로 작성하세요.
- 리프(leaf) 노드는 문서체(평서문)로 된 완전한 설명 문장으로 작성하세요. 키워드만 나열하지 마세요.
- 경어체(존댓말)를 절대 사용하지 마세요.
- id는 "t{숫자}" 형식의 임시 ID를 사용하세요.
- children 없으면 빈 배열 [].
- JSON만 출력하세요. 설명 텍스트 없이.

[출력 형식]
{"id":"t1","topic":"소제목","children":[{"id":"t2","topic":"완전한 설명 문장","children":[]}]}`;

function parseSubtreeJSON(raw: string): SubtreeNode {
    // 1. 원문 그대로 파싱
    try {
        const parsed = JSON.parse(raw.trim());
        return validateSubtree(parsed);
    } catch {
        // fallthrough
    }

    // 2. ```json 코드블록
    try {
        const match = raw.match(/```json\s*([\s\S]*?)\s*```/);
        if (match) {
            const parsed = JSON.parse(match[1].trim());
            return validateSubtree(parsed);
        }
    } catch {
        // fallthrough
    }

    // 3. ``` 코드블록
    try {
        const match = raw.match(/```\s*([\s\S]*?)\s*```/);
        if (match) {
            const parsed = JSON.parse(match[1].trim());
            return validateSubtree(parsed);
        }
    } catch {
        // fallthrough
    }

    // 4. 첫 { ~ 마지막 }
    try {
        const first = raw.indexOf('{');
        const last = raw.lastIndexOf('}');
        if (first !== -1 && last !== -1 && first < last) {
            const parsed = JSON.parse(raw.slice(first, last + 1));
            return validateSubtree(parsed);
        }
    } catch {
        // fallthrough
    }

    throw new Error('Failed to parse subtree JSON');
}

function validateSubtree(data: unknown): SubtreeNode {
    if (typeof data !== 'object' || data === null) {
        throw new Error('Invalid subtree: not an object');
    }

    const node = data as Record<string, unknown>;

    if (typeof node.id !== 'string' || !node.id) {
        throw new Error('Invalid subtree: missing id');
    }
    if (typeof node.topic !== 'string' || !node.topic.trim()) {
        throw new Error('Invalid subtree: empty topic');
    }

    const children: SubtreeNode[] = [];
    if (Array.isArray(node.children)) {
        for (const child of node.children) {
            children.push(validateSubtree(child));
        }
    }

    return {
        id: node.id,
        topic: node.topic.trim(),
        children,
    };
}

function makeFallbackNode(text: string): SubtreeNode {
    const summary = text.length > 50 ? text.slice(0, 47) + '...' : text;
    return {
        id: 't1',
        topic: summary,
        children: [],
    };
}

export async function buildSubtree(
    text: string,
    lightLLMProvider: LLMProvider
): Promise<SubtreeNode> {
    const userPrompt = `다음 텍스트를 서브트리 JSON으로 변환하세요:\n\n${text}`;

    // 1차 시도
    try {
        const response = await callLLM({
            provider: lightLLMProvider,
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: userPrompt },
            ],
        });
        return parseSubtreeJSON(response);
    } catch {
        // 1차 실패 → 재시도
    }

    // 2차 시도 (재시도)
    try {
        const response = await callLLM({
            provider: lightLLMProvider,
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: userPrompt },
            ],
        });
        return parseSubtreeJSON(response);
    } catch {
        // 2회 연속 실패 → fallback 단일 노드
        return makeFallbackNode(text);
    }
}
