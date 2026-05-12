# Step 0: store-selection

## Goal

`mindmapSlice.ts`에 멀티셀렉트 합병에 필요한 상태와 액션을 추가한다.

## Context

- 이 phase는 "비리프(자식이 있는) 노드를 Shift+click으로 여러 개 선택 → LLM이 내용을 재구성 → 부모 노드 제목 업데이트 + 새 하위 노드 생성" 기능을 구현한다.
- Step 0은 그 기반이 되는 Store 레이어만 담당한다.
- 기존 코드는 절대 삭제하지 않는다.

## 읽어야 할 파일

1. `src/store/mindmapSlice.ts` — 기존 인터페이스와 헬퍼 함수 확인
2. `src/types/index.ts` — `MindMapNode`, `MindMapData` 타입 확인

## 작업

이 step의 범위 안에서만 작업하라.

## 구현 범위

### 추가할 상태

```typescript
selectedNodeIds: string[];   // 선택된 중간 노드 ID 목록
mergePending: boolean;       // 합병 결과가 pending 상태인지 여부
```

### 추가할 헬퍼 함수 (파일 내부, export 하지 않음)

```typescript
function findParentId(root: MindMapNode, childId: string): string | null
// root에서 childId를 자식으로 갖는 노드의 id를 반환, 없으면 null

function removeNodesFromTree(node: MindMapNode, ids: Set<string>): MindMapNode | null
// ids에 포함된 노드들을 트리에서 재귀 삭제
```

### 추가할 액션

```typescript
toggleNodeSelection(id: string): { ok: true } | { error: 'DIFFERENT_PARENT' };
// - selectedNodeIds에 id가 없으면 추가, 있으면 제거 (toggle)
// - selectedNodeIds가 비어 있지 않을 때: 새 id의 부모와 selectedNodeIds[0]의 부모가
//   다르면 상태 변경 없이 { error: 'DIFFERENT_PARENT' } 반환
// - 그 외에는 상태를 업데이트하고 { ok: true } 반환

clearNodeSelection(): void;
// selectedNodeIds를 [] 로 초기화

setMergePending(pending: boolean): void;
// mergePending 플래그 설정

replaceMergeResult(
  nodeIdsToRemove: string[],
  parentId: string,
  newParentTopic: string,
  newChildren: MindMapNode[]
): void;
// 1. _pushUndo(현재 snapshot)
// 2. removeNodesFromTree로 nodeIdsToRemove 제거
// 3. updateNodeInTree로 parentId의 topic을 newParentTopic으로 교체
// 4. newChildren 전체에 pending: true 마킹 후 parentId children에 추가
// 5. selectedNodeIds: [], mergePending: true 설정
// 6. localStorage 저장
```

## 금지사항

- 기존 메서드 시그니처 변경 금지
- `selectedNodeIds`, `mergePending` 외 다른 새 상태 추가 금지
- 이 step에서 UI 파일 수정 금지

## Acceptance Criteria

```bash
cd projects/llm-mindmap && npx tsc --noEmit
```

타입 에러 없이 통과해야 한다.
`MindmapSlice` 인터페이스에 아래 멤버가 모두 선언되어 있어야 한다:
- `selectedNodeIds: string[]`
- `mergePending: boolean`
- `toggleNodeSelection`
- `clearNodeSelection`
- `setMergePending`
- `replaceMergeResult`

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/9-node-merge/index.json` step 0 상태를 `completed`로 업데이트한다.
4. `phases/9-node-merge/step0-output.json` handoff를 작성한다.

## 금지사항

- 현재 step 범위를 벗어난 기능을 추가하지 마라.
- 다음 세션을 위한 handoff 없이 종료하지 마라.
