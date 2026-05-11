# Step 5: subtree-generation

## 읽어야 할 파일

- `AGENTS.md`
- `docs/HARNESS.md`
- `src/lib/llm/client.ts`
- `src/lib/llm/parseResponse.ts`
- `src/store/providerSlice.ts`
- `src/types/index.ts`
- `phases/8-incremental-vector-mindmap/step4-output.json`
- `phases/8-incremental-vector-mindmap/index.json`

## 배경

추가 모드에서 새 텍스트 입력이 들어오면:
1. Light LLM이 텍스트를 미니 서브트리 JSON으로 변환한다
2. 서브트리는 기존 마인드맵의 일부가 될 작은 계층 구조다

전체 마인드맵 JSON과 달리 미니 서브트리는 단순하고 작다.
Light LLM으로 충분히 처리 가능하다.

## 작업

### 1. `src/lib/mindmap/subtreeBuilder.ts` 신규 생성

**서브트리 JSON 스키마:**

```typescript
export type SubtreeNode = {
    id: string;       // 임시 ID (나중에 실제 노드 추가 시 재생성)
    topic: string;
    children: SubtreeNode[];
};
```

**내보낼 함수:**

```typescript
export async function buildSubtree(
    text: string,
    lightLLMProvider: LLMProvider
): Promise<SubtreeNode>
```

**Light LLM 프롬프트 (system):**

```
당신은 텍스트를 마인드맵 서브트리로 변환하는 전문가입니다.

[지시사항]
- 입력 텍스트의 계층 구조를 파악하여 서브트리 JSON으로 변환하세요.
- 루트 노드는 텍스트의 핵심 주제 1개입니다.
- children은 하위 개념이나 세부 내용입니다.
- 각 노드의 topic은 간결하게 (한 문장 이하).
- id는 "t{숫자}" 형식의 임시 ID를 사용하세요.
- children 없으면 빈 배열 [].
- JSON만 출력하세요. 설명 텍스트 없이.

[출력 형식]
{"id":"t1","topic":"핵심주제","children":[{"id":"t2","topic":"세부내용","children":[]}]}
```

**에러 처리:**
- JSON 파싱 실패 시 1회 재시도
- 2회 연속 실패 시 입력 텍스트를 단일 노드로 감싸 반환:
  ```json
  {"id":"t1","topic":"[입력 텍스트 요약]","children":[]}
  ```

### 2. Light LLM 선택 로직

`settings.lightModelId`가 있으면 해당 provider 사용.
없으면 `settings.defaultProviderId` 사용.

## Acceptance Criteria

```bash
cd projects/llm-mindmap
npm run build   # 빌드 오류 없음
npm test        # 기존 + 신규 테스트 통과
```

`src/lib/mindmap/__tests__/subtreeBuilder.test.ts` 작성 및 통과:
- 정상 JSON 응답 → `SubtreeNode` 반환
- 잘못된 JSON 응답 → 재시도 후 단일 노드 fallback 반환
- `topic`이 빈 노드 없음 검증

> LLM 호출은 mock 처리한다.

## 금지사항

- 기존 마인드맵 트리와의 연결은 이 step에서 하지 마라 (step6에서)
- 스트리밍 방식 사용 금지 — 서브트리는 완성된 JSON을 한번에 받는다

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/8-incremental-vector-mindmap/index.json`의 step5 status를 `completed`로 업데이트한다.
4. `phases/8-incremental-vector-mindmap/step5-output.json` handoff를 작성한다.
