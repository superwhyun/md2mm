interface CreationPrompt {
    system: string;
    user: string;
}

const languageMap: Record<string, string> = {
    ko: '한국어',
    en: 'English',
    auto: '입력 텍스트와 동일한 언어로 출력',
};

export function buildCreationPrompt(
    text: string,
    language: 'ko' | 'en' | 'auto' = 'ko'
): CreationPrompt {
    const systemPrompt = `당신은 텍스트를 분석해 마인드맵 구조로 정리하는 전문가입니다.

[작성 순서]
1. 먼저 입력 텍스트 전체를 아우르는 하나의 대표 제목(핵심 주제문)을 도출하세요.
2. 그 제목을 root 노드의 topic으로 배치하세요.
3. 그 후, 나머지 세부 내용을 root의 children으로 계층화하여 배치하세요.

[지시사항]
- 경어체(존댓말)를 사용하지 말고 간결한 문서체(평서문)로 작성하세요.
- root.topic은 입력 전체를 대표하는 한 문장 제목이어야 합니다. 단순히 첫 문장을 복사하지 마세요.
- 결과를 계층적 마인드맵 JSON으로만 출력하세요. 설명 텍스트 없이 JSON만.
- 출력 언어: ${languageMap[language]}
- 각 개념/문장별로 개별 노드(topic)를 생성하여 연결하세요.
- children 필드는 항상 배열로, 없으면 빈 배열 []

[출력 형식]
반드시 아래 JSON 스키마를 따르세요:
{"root":{"id":"root","topic":"전체를 아우르는 제목","children":[{"id":"n1","topic":"세부 항목","children":[]}]}}`;

    return {
        system: systemPrompt,
        user: `[입력 텍스트]\n${text}`,
    };
}
