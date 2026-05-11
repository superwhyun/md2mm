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
- 루트 노드는 텍스트의 핵심 주제 1개입니다.
- children은 하위 개념이나 세부 내용입니다.
- 각 노드의 topic은 간결하게 (한 문장 이하).
- id는 "t{숫자}" 형식의 임시 ID를 사용하세요.
- children 없으면 빈 배열 [].
- JSON만 출력하세요. 설명 텍스트 없이.

[출력 형식]
{"id":"t1","topic":"핵심주제","children":[{"id":"t2","topic":"세부내용","children":[]}]}`;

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
