# Step 2: merge-handler

## Goal

`src/hooks/useMergeHandler.ts`를 신규 생성한다.
LLM 합병 호출 오케스트레이션 훅을 구현한다.

## Context

- 기존 `src/hooks/useSubmitHandler.ts`의 패턴을 참고한다.
- 강력 모델(strongModelId)을 사용한다.
- step1-output.json을 읽어 mergePrompt API를 확인한 뒤 진행한다.

## 읽어야 할 파일

1. `src/hooks/useSubmitHandler.ts` — 기존 훅 패턴
2. `src/lib/llm/mergePrompt.ts` — step1에서 생성된 파일
3. `src/lib/llm/client.ts` — `callLLM` 인터페이스
4. `src/store/mindmapSlice.ts` — `replaceMergeResult`, `selectedNodeIds` 등
5. `src/lib/mindmap/traverse.ts` — `collectNodes` 등 유틸리티

## 작업

이 step의 범위 안에서만 작업하라.

## 구현 범위

신규 파일 `src/hooks/useMergeHandler.ts`를 생성한다.

### 반환 타입

```typescript
export type UseMergeHandlerReturn = {
  isMerging: boolean;
  handleMerge: () => Promise<void>;
  handleConfirm: () => void;
  handleCancel: () => void;
};
```

### handleMerge 흐름

1. `useStore`에서 `selectedNodeIds`, `data`, `settings`, `providers` 가져오기
2. `settings.strongModelId`로 provider 조회. 없으면 `toast.error` 후 종료
3. `data.nodeData` 트리에서 `selectedNodeIds`에 해당하는 노드 객체들을 수집
4. 공통 부모 노드를 `findParentId`로 찾기 (store에서 export하거나 여기서 직접 구현)
5. `buildMergePrompt({ parentTopic, nodes })` 호출
6. `isMerging = true` 설정
7. `callLLM({ provider, messages, signal })` 호출 (스트리밍 불필요, 단순 호출)
8. `parseMergeResponse(raw)` 파싱
9. 파싱 결과의 `children`에 `generateId()` 부여 (재귀)
10. `replaceMergeResult(selectedNodeIds, parentId, parentTitle, children)` 호출
11. `isMerging = false`
12. 에러 발생 시 `toast.error`, `isMerging = false`

### handleConfirm

```typescript
// confirmPendingNodes() + setMergePending(false) + 저장
```

### handleCancel

```typescript
// removePendingNodes() + setMergePending(false) + clearNodeSelection()
```

### generateId 헬퍼

```typescript
// Math.random().toString(36).substring(2, 15) — 기존 패턴 동일
function assignIds(node: { topic: string; children?: { topic: string; children?: unknown[] }[] }): MindMapNode
// 재귀적으로 id 부여하여 MindMapNode 반환
```

## 금지사항

- 스트리밍 UI 연동은 이 step에서 하지 않는다 (단순 callLLM)
- store 파일 직접 수정 금지
- UI 파일 수정 금지

## Acceptance Criteria

```bash
cd projects/llm-mindmap && npx tsc --noEmit
```

타입 에러 없이 통과해야 한다.
`src/hooks/useMergeHandler.ts`가 존재하고 `useMergeHandler`가 export 되어야 한다.

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/9-node-merge/index.json` step 2 상태를 `completed`로 업데이트한다.
4. `phases/9-node-merge/step2-output.json` handoff를 작성한다.

## 금지사항

- 현재 step 범위를 벗어난 기능을 추가하지 마라.
- 다음 세션을 위한 handoff 없이 종료하지 마라.
