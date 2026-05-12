# Step 1: merge-prompt

## Goal

`src/lib/llm/mergePrompt.ts`를 신규 생성한다.
선택된 중간 노드들의 내용을 LLM에게 전달하여 재구성된 구조를 받는 프롬프트 빌더와 응답 파서를 구현한다.

## Context

- 기존 `src/lib/llm/prompt.ts`, `src/lib/llm/parseResponse.ts` 패턴을 그대로 따른다.
- 강력 모델(strongModelId)을 사용하는 호출이다.
- step0-output.json을 읽어 Store 설계를 파악한 뒤 진행한다.

## 읽어야 할 파일

1. `src/lib/llm/prompt.ts` — 기존 프롬프트 빌더 패턴
2. `src/lib/llm/parseResponse.ts` — 기존 응답 파서 패턴
3. `src/lib/llm/client.ts` — `callLLM` 인터페이스
4. `src/types/index.ts` — `MindMapNode` 타입

## 작업

이 step의 범위 안에서만 작업하라.

## 구현 범위

신규 파일 `src/lib/llm/mergePrompt.ts`를 생성한다.

### 입력 타입

```typescript
export type MergeInput = {
  parentTopic: string;           // 선택된 노드들의 공통 부모 제목
  nodes: {
    topic: string;               // 중간 노드 제목
    children: { topic: string }[]; // 리프 노드들
  }[];
};
```

### 출력 타입

```typescript
export type MergeOutput = {
  parentTitle: string;           // 업데이트될 부모 노드 제목
  children: {
    topic: string;               // 새 중간 노드 제목 (짧은 명사구)
    children: { topic: string }[]; // 새 리프 노드 (완성된 문장)
  }[];
};
```

### 내보낼 함수

```typescript
export function buildMergePrompt(input: MergeInput): { system: string; user: string }
// LLM에게 전달할 system/user 메시지 반환

export function parseMergeResponse(raw: string): MergeOutput
// LLM 응답 JSON 파싱. 실패 시 LLMError 던짐
// 기존 parseResponse.ts의 4단계 fallback 패턴 동일하게 적용
```

### 프롬프트 지침 (system)

- 입력된 노드들의 내용을 모두 흡수하여 새로운 계층 구조로 재편한다
- 부모 제목은 전체 내용을 포괄하는 짧은 명사구로 수정한다
- 새 중간 노드는 2~4개로 생성한다 (원본 노드 수에 비례)
- 리프 노드는 완성된 한 문장으로 작성한다
- 중간 노드 제목은 짧은 명사구/카테고리 형태로 작성한다
- 출력은 JSON만, 설명 없이

### 출력 JSON 스키마

```json
{
  "parentTitle": "...",
  "children": [
    {
      "topic": "...",
      "children": [
        { "topic": "..." }
      ]
    }
  ]
}
```

## 금지사항

- `callLLM` 직접 호출 금지 (이 파일은 프롬프트/파서만 담당)
- 기존 `prompt.ts`, `parseResponse.ts` 수정 금지

## Acceptance Criteria

```bash
cd projects/llm-mindmap && npx tsc --noEmit
```

타입 에러 없이 통과해야 한다.
`src/lib/llm/mergePrompt.ts` 파일이 존재하고 `buildMergePrompt`, `parseMergeResponse`가 export 되어야 한다.

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/9-node-merge/index.json` step 1 상태를 `completed`로 업데이트한다.
4. `phases/9-node-merge/step1-output.json` handoff를 작성한다.

## 금지사항

- 현재 step 범위를 벗어난 기능을 추가하지 마라.
- 다음 세션을 위한 handoff 없이 종료하지 마라.
