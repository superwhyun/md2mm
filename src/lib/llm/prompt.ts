import type { LLMInput, SynthesisLanguage, SynthesisDepth } from '../../types/index.js';

interface SynthesisPrompt {
    system: string;
    user: string;
}

export function buildSynthesisPrompt(
    inputs: LLMInput[],
    language: SynthesisLanguage,
    depth: SynthesisDepth,
    customPrompt?: string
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

    let systemPrompt = `당신은 여러 AI의 답변을 분석해 마인드맵 구조로 정리하는 전문가입니다.

[지시사항]
- 입력 소스들의 내용을 최대한 유지하면서 합치세요.
- 문장의 형태를 원본 그대로 유지하세요.
- 결과를 계층적 마인드맵 JSON으로만 출력하세요. 설명 텍스트 없이 JSON만.
- 출력 언어: ${languageMap[language]}
- 트리 깊이: ${depthDescriptions[depth]}
- 각 문장별로 개별 노드(topic)를 생성하여 연결하세요.
- children 필드는 항상 배열로, 없으면 빈 배열 []

[출력 형식]
반드시 아래 JSON 스키마를 따르세요:
{"root":{"id":"root","topic":"중심주제","children":[{"id":"n1","topic":"항목","children":[]}]}}`;

    if (customPrompt && customPrompt.trim().length > 0) {
        systemPrompt += `\n\n[추가 지시사항]\n${customPrompt}`;
    }

    return {
        system: systemPrompt,
        user: formattedInputs,
    };
}
