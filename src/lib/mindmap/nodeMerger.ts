import type { LLMProvider } from '../../types/index.js';
import { callLLM } from '../llm/client.js';

const MERGE_SYSTEM_PROMPT = `두 문장을 하나의 간결한 마인드맵 노드 텍스트로 합쳐주세요.
- 두 문장의 핵심 정보를 모두 포함하세요.
- 한 문장 이하로 작성하세요.
- 설명 없이 결과 텍스트만 출력하세요.`;

export async function mergeNodes(
    existingTopic: string,
    newTopic: string,
    lightLLMProvider: LLMProvider
): Promise<string> {
    try {
        const response = await callLLM({
            provider: lightLLMProvider,
            messages: [
                { role: 'system', content: MERGE_SYSTEM_PROMPT },
                { role: 'user', content: `문장1: ${existingTopic}\n문장2: ${newTopic}` },
            ],
        });
        return response.trim() || `${existingTopic} / ${newTopic}`;
    } catch {
        // LLM 실패 시 단순 연결
        return `${existingTopic} / ${newTopic}`;
    }
}
