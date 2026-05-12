# Step 5: rightpanel-integration

## Goal

`src/components/layout/RightPanel.tsx`를 수정하여 `MergeBar`를 통합하고,
`ConfirmBar`와 `MergeBar`가 충돌 없이 조건부로 렌더링되도록 한다.

## Context

- MergeBar와 ConfirmBar는 독립적이다. 각자의 조건에 따라 동시에 표시될 수 있다.
  - MergeBar: `selectedNodeIds.length >= 2` 또는 `mergePending === true`일 때 표시
  - ConfirmBar: `pendingCount > 0`일 때 표시 (기존 동작 유지)
- 두 바가 동시에 표시될 경우 MergeBar를 ConfirmBar 위에 배치하여 겹침을 방지한다.
- step4-output.json을 읽어 현재까지의 구현 상태를 파악한 뒤 진행한다.

## 읽어야 할 파일

1. `src/components/layout/RightPanel.tsx` — 기존 구현 전체
2. `src/components/mindmap/MergeBar.tsx` — step3에서 생성된 컴포넌트
3. `src/hooks/useMergeHandler.ts` — step2에서 생성된 훅
4. `src/store/mindmapSlice.ts` — `selectedNodeIds`, `mergePending`

## 작업

이 step의 범위 안에서만 작업하라.

## 구현 범위

### RightPanel 수정

```typescript
// 추가로 가져올 store 값
const { selectedNodeIds, mergePending, clearNodeSelection } = useStore();

// 훅 사용
const { isMerging, handleMerge, handleConfirm: handleMergeConfirm, handleCancel } = useMergeHandler();
```

### RightPanel 렌더링

```tsx
{/* ConfirmBar: 기존 서브트리 pending 처리 (독립 동작) */}
<ConfirmBar
  pendingCount={pendingCount}
  onConfirm={handleConfirm}
  onRetry={handleRetry}
/>

{/* MergeBar: 선택 모드 또는 합병 결과 확정 모드 (독립 동작) */}
<MergeBar
  selectedCount={selectedNodeIds.length}
  mergePending={mergePending}
  isMerging={isMerging}
  onMerge={handleMerge}
  onConfirm={handleMergeConfirm}
  onCancel={handleCancel}
  onClearSelection={clearNodeSelection}
/>
```

MergeBar 내부에서 `selectedCount < 2 && !mergePending`이면 `null`을 반환하므로
별도 조건부 처리 없이 항상 렌더링해도 된다.

### 겹침 방지

ConfirmBar와 MergeBar가 동시에 표시될 때 겹치지 않도록:
- ConfirmBar: `bottom-4` (기존 유지)
- MergeBar: `bottom-4`가 기본, ConfirmBar가 표시 중(`pendingCount > 0`)이면 `bottom-20`으로 올린다
- `MergeBarProps`에 `elevated?: boolean`을 추가하고 RightPanel에서 `pendingCount > 0`일 때 `true`를 전달한다

## 금지사항

- 기존 `handleConfirm`, `handleRetry` 로직 변경 금지
- ConfirmBar 컴포넌트 수정 금지

## Acceptance Criteria

```bash
cd projects/llm-mindmap && npx tsc --noEmit && npm run build
```

빌드 에러 없이 통과해야 한다.

수동 검증 시나리오:
1. 비리프 노드 2개를 Shift+click → MergeBar "2개 노드 선택됨 [합병] [선택 해제]" 표시
2. [합병] 클릭 → "합병 중..." 표시 → 완료 후 MergeBar가 "합병 결과 확인 [확정] [취소]" 로 전환
3. [확정] 클릭 → pending 노드가 확정되고 MergeBar 사라짐
4. [취소] 클릭 → pending 노드 제거, MergeBar 사라짐
5. 서브트리 추가 후 pending이 있을 때 ConfirmBar 정상 표시 (MergeBar와 겹치지 않음)

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 수동 검증 5개 시나리오를 실시한다 (`npm run dev`).
3. `phases/9-node-merge/index.json` step 5 상태를 `completed`로 업데이트한다.
4. `phases/9-node-merge/index.json` phase 전체 상태를 `completed`로 업데이트한다.
5. `phases/index.json`의 phase 9 상태를 `completed`로 업데이트한다.
6. `phases/9-node-merge/step5-output.json` handoff를 작성한다.
7. `cd projects/llm-mindmap && git tag llm-mindmap-phase9-done`

## 금지사항

- 현재 step 범위를 벗어난 기능을 추가하지 마라.
- 다음 세션을 위한 handoff 없이 종료하지 마라.
