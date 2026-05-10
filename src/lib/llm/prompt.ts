import type { LLMInput, SynthesisLanguage, SynthesisDepth } from '../../types/index.js';

interface SynthesisPrompt {
    system: string;
    user: string;
}

export function buildSynthesisPrompt(
    inputs: LLMInput[],
    language: SynthesisLanguage,
    depth: SynthesisDepth
): SynthesisPrompt {
    // 언어 설정
    const languageMap: Record<SynthesisLanguage, string> = {
        ko: '한국어',
        en: 'English',
        auto: '입력 텍스트와 동일한 언어로 출력',
    };

    // 깊이 설정
    const depthDescriptions: Record<SynthesisDepth, string> = {
        shallow: '얕게 (핵심만, 2단계)',
        medium: '보통 (일반, 3단계)',
        deep: '깊게 (상세, 4단계)',
    };

    // 입력 내용 포맷팅
    const formattedInputs = inputs
        .map((input, index) => `[입력 ${index + 1}]\n${input.content}`)
        .join('\n\n');

    const systemPrompt = `당신은 여러 AI의 답변을 분석해 마인드맵 구조로 정리하는 전문가입니다.

[지시사항]
- 입력된 여러 답변의 핵심 내용을 파악하고, 공통점과 차이점을 분석하세요.
- 결과를 계층적 마인드맵 JSON으로만 출력하세요. 설명 텍스트 없이 JSON만.
- 출력 언어: ${languageMap[language]}
- 트리 깊이: ${depthDescriptions[depth]}
- 각 노드의 topic은 간결하게 (15자 이내 권장)
- children 필드는 항상 배열로, 없으면 빈 배열 []

[출력 형식]
반드시 아래 JSON 스키마를 따르세요:
{"root":{"id":"root","topic":"중심주제","children":[{"id":"n1","topic":"항목","children":[]}]}}`;

    return {
        system: systemPrompt,
        user: formattedInputs,
    };
}
