import { z } from 'zod';
import { LLMError } from './errors.js';

// -- 입력/출력 타입 -----------------------------------------------------------

export type MergeInput = {
    parentTopic: string; // 선택된 노드들의 공통 부모 제목
    nodes: {
        topic: string; // 중간 노드 제목
        children: { topic: string }[]; // 리프 노드들
    }[];
};

export type MergeOutput = {
    parentTitle: string; // 업데이트될 부모 노드 제목
    children: {
        topic: string; // 새 중간 노드 제목 (짧은 명사구)
        children: { topic: string }[]; // 새 리프 노드 (완성된 문장)
    }[];
};

// -- Zod 스키마 ---------------------------------------------------------------

const MergeChildSchema: z.ZodType<MergeOutput['children'][number]> = z.object({
    topic: z.string().min(1),
    children: z.array(z.object({ topic: z.string().min(1) })),
});

const MergeResponseSchema = z.object({
    parentTitle: z.string().min(1),
    children: z.array(MergeChildSchema),
});

// -- 프롬프트 빌더 ------------------------------------------------------------

export function buildMergePrompt(input: MergeInput): { system: string; user: string } {
    const systemPrompt = `당신은 마인드맵 노드 구조를 재구성하는 전문가입니다.

[작업]
입력된 여러 중간 노드들의 내용을 흡수하여 새로운 계층 구조로 재편성하세요.

[부모 제목 규칙]
- parentTitle은 입력된 모든 노드 내용을 포괄하는 짧은 명사구로 수정하세요.
- 원본 부모 제목을 그대로 유지하지 말고, 통합된 내용을 반영하세요.

[중간 노드 규칙]
- 새 중간 노드는 2~4개로 생성하세요 (원본 노드 수에 비례).
- 중간 노드 topic은 짧은 명사구 또는 카테고리 형태로 작성하세요.

[리프 노드 규칙]
- 각 리프 노드 topic은 완성된 평서문 한 문장으로 작성하세요.
- 키워드만 나열하지 말고, 핵심 정보를 담은 문장으로 작성하세요.
- 경어체(존댓말)를 절대 사용하지 마세요.

[공통 규칙]
- 결과를 JSON으로만 출력하세요. 설명 텍스트 없이 JSON만.
- children 필드는 항상 배열로, 없으면 빈 배열 [].

[출력 형식]
반드시 아래 JSON 스키마를 따르세요:
{"parentTitle":"통합 부모 제목","children":[{"topic":"중간 노드 제목","children":[{"topic":"리프 문장"}]}]}`;

    // 사용자 메시지: 원본 부모 제목 + 각 노드의 내용을 구조화하여 전달
    const nodesText = input.nodes
        .map(
            (node, i) =>
                `[노드 ${i + 1}] ${node.topic}\n${node.children.map((c) => `  - ${c.topic}`).join('\n')}`,
        )
        .join('\n\n');

    const userPrompt = `[현재 부모 제목]\n${input.parentTopic}\n\n[재구성할 노드들]\n${nodesText}`;

    return { system: systemPrompt, user: userPrompt };
}

// -- 응답 파서 (4단계 fallback) -----------------------------------------------

export function parseMergeResponse(raw: string): MergeOutput {
    let jsonText: string | null = null;

    // 1. 원문 그대로 파싱 시도
    try {
        jsonText = raw.trim();
        const parsed = JSON.parse(jsonText);
        return MergeResponseSchema.parse(parsed);
    } catch {
        // 실패하면 다음 방법 시도
    }

    // 2. ```json 코드블록 추출
    try {
        const codeBlockMatch = raw.match(/```json\s*([\s\S]*?)\s*```/);
        if (codeBlockMatch) {
            jsonText = codeBlockMatch[1].trim();
            const parsed = JSON.parse(jsonText);
            return MergeResponseSchema.parse(parsed);
        }
    } catch {
        // 실패하면 다음 방법 시도
    }

    // 3. ``` 코드블록 추출 (언어 미지정)
    try {
        const codeBlockMatch = raw.match(/```\s*([\s\S]*?)\s*```/);
        if (codeBlockMatch) {
            jsonText = codeBlockMatch[1].trim();
            const parsed = JSON.parse(jsonText);
            return MergeResponseSchema.parse(parsed);
        }
    } catch {
        // 실패하면 다음 방법 시도
    }

    // 4. 첫 { ~ 마지막 } 추출
    try {
        const firstBrace = raw.indexOf('{');
        const lastBrace = raw.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace !== -1 && firstBrace < lastBrace) {
            jsonText = raw.slice(firstBrace, lastBrace + 1);
            const parsed = JSON.parse(jsonText);
            return MergeResponseSchema.parse(parsed);
        }
    } catch {
        // 모든 방법 실패
    }

    throw new LLMError(
        'LLM이 올바른 형식으로 응답하지 않았습니다.',
        'parse',
    );
}
