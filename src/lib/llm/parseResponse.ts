import { z } from 'zod';
import type { MindMapNode, MindMapData } from '../../types/index.js';
import { LLMError } from './errors.js';

// Zod 스키마 정의
const MindMapNodeSchema: z.ZodType<MindMapNode> = z.lazy(() =>
    z.object({
        id: z.string(),
        topic: z.string().min(1),
        children: z.array(MindMapNodeSchema).optional(),
    })
);

const SynthesisResponseSchema = z.object({
    root: MindMapNodeSchema,
});

export function parseMindMapResponse(raw: string): MindMapData {
    let jsonText: string | null = null;

    // 1. 원문 그대로 파싱 시도
    try {
        jsonText = raw.trim();
        const parsed = JSON.parse(jsonText);
        const validated = SynthesisResponseSchema.parse(parsed);
        return {
            nodeData: validated.root,
            callouts: {},
        };
    } catch {
        // 실패하면 다음 방법 시도
    }

    // 2. ```json 코드블록 추출
    try {
        const codeBlockMatch = raw.match(/```json\s*([\s\S]*?)\s*```/);
        if (codeBlockMatch) {
            jsonText = codeBlockMatch[1].trim();
            const parsed = JSON.parse(jsonText);
            const validated = SynthesisResponseSchema.parse(parsed);
            return {
                nodeData: validated.root,
                callouts: {},
            };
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
            const validated = SynthesisResponseSchema.parse(parsed);
            return {
                nodeData: validated.root,
                callouts: {},
            };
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
            const validated = SynthesisResponseSchema.parse(parsed);
            return {
                nodeData: validated.root,
                callouts: {},
            };
        }
    } catch {
        // 모든 방법 실패
    }

    // 파싱 실패
    throw new LLMError(
        'LLM이 올바른 형식으로 응답하지 않았습니다.',
        'parse'
    );
}
