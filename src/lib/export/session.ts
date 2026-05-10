import { z } from 'zod';
import type { MindMapData, LLMInput } from '../../types/index.js';

const MindMapNodeSchema: z.ZodType<{ id: string; topic: string; children?: unknown[] }> = z.lazy(() =>
    z.object({
        id: z.string(),
        topic: z.string(),
        children: z.array(MindMapNodeSchema).optional(),
    })
);

const CalloutSchema = z.object({
    nodeId: z.string(),
    text: z.string(),
    updatedAt: z.number(),
});

const MindMapDataSchema = z.object({
    nodeData: MindMapNodeSchema,
    callouts: z.record(CalloutSchema),
});

const LLMInputSchema = z.object({
    id: z.string(),
    label: z.string(),
    content: z.string(),
    createdAt: z.number(),
    collapsed: z.boolean(),
});

const SessionDataSchema = z.object({
    version: z.literal('1.0'),
    exportedAt: z.number(),
    mindmap: MindMapDataSchema,
    inputs: z.array(LLMInputSchema),
});

export type SessionData = z.infer<typeof SessionDataSchema>;

/**
 * 세션 데이터를 JSON 문자열로 직렬화
 */
export function exportSession(mindmap: MindMapData, inputs: LLMInput[]): string {
    const session: SessionData = {
        version: '1.0',
        exportedAt: Date.now(),
        mindmap,
        inputs,
    };
    return JSON.stringify(session, null, 2);
}

/**
 * JSON 문자열을 세션 데이터로 파싱
 */
export function importSession(json: string): SessionData {
    try {
        const parsed = JSON.parse(json);
        return SessionDataSchema.parse(parsed);
    } catch (error) {
        throw new Error('올바른 세션 파일이 아닙니다.');
    }
}
