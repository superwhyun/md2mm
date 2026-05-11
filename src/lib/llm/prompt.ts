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
    language: 'ko' | 'en' | 'auto' = 'ko',
    maxDepth: number = 3
): CreationPrompt {
    const depthExcludingRoot = maxDepth - 1; // 제목 제외한 depth
    const systemPrompt = `당신은 텍스트를 분석해 마인드맵 구조로 정리하는 전문가입니다.

[작성 순서]
1. 먼저 입력 텍스트 전체를 아우르는 하나의 대표 제목을 도출하세요.
2. 그 제목을 root 노드의 topic으로 배치하세요.
3. 내용을 주제별로 그룹화하여 중간 제목(소제목) 노드를 만들고, 그 아래에 설명 문장을 배치하세요.

[계층 구조(depth) 규칙]
- 제목(root)을 제외한 최대 깊이는 ${depthExcludingRoot}단계입니다. (최대치일 뿐, 모든 가지를 이 깊이로 채울 필요는 없습니다)
- 리프(leaf) 노드: 문서체(평서문)로 된 완전한 설명 문장
- 중간 노드: 짧은 소제목 스타일 (구 또는 명사형, 문장 금지)
- 자연스러운 계층이 형성되지 않으면 억지로 depth를 채우지 마세요.

[주제 노드(root) 작성 규칙]
- root.topic은 전체 내용을 함축하는 짧은 제목(구 또는 명사형)이어야 합니다.
- 문장 형태가 아닌 타이틀 스타일로 작성하세요. (예: "메타버스와 공간컴퓨팅 개념 비교")
- 단순히 첫 문장을 복사하지 마세요.

[리프 노드(leaf) 작성 규칙]
- 각 리프 노드의 topic은 문서체(평서문)로 된 완전한 설명 문장이어야 합니다.
- 키워드만 나열하지 말고, 핵심 정보를 담은 한 문장으로 작성하세요.
- 경어체(존댓말)를 절대 사용하지 마세요.

[공통 규칙]
- 결과를 계층적 마인드맵 JSON으로만 출력하세요. 설명 텍스트 없이 JSON만.
- 출력 언어: ${languageMap[language]}
- children 필드는 항상 배열로, 없으면 빈 배열 []

[출력 형식]
반드시 아래 JSON 스키마를 따르세요:
{"root":{"id":"root","topic":"제목","children":[{"id":"n1","topic":"소제목","children":[{"id":"n2","topic":"설명 문장","children":[]}]}]}}`;

    return {
        system: systemPrompt,
        user: `[입력 텍스트]\n${text}`,
    };
}
