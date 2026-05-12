# Step 4: canvas-multiselect

## Goal

`src/components/mindmap/MindMapCanvas.tsx`를 수정한다.
Shift+click으로 비리프(자식이 있는) 노드를 멀티셀렉트하고, 선택된 노드에 파란 테두리를 표시한다.

## Context

- Mind-Elixir는 네이티브 멀티셀렉트를 지원하지 않는다.
- `mind.bus.addListener('selectNode', ...)` 이벤트 발생 시 Shift 키 상태를 감지하여 멀티셀렉트를 구현한다.
- 시각적 하이라이트는 `background` + `outline`을 함께 적용한다.
  - `reshapeNode`가 `background` 외 속성을 지원하는지 먼저 확인한다.
  - 지원하면 `reshapeNode(id, { background: '...', borderColor: '...' })` 등으로 적용한다.
  - 지원하지 않으면 `mind.container.querySelector('[data-id="${id}"]')` DOM 직접 조작으로 `outline` 스타일을 적용한다.
- 기존 이벤트 리스너(operation, selectNode)는 건드리지 않고, 기존 로직 뒤에 추가한다.
- step3-output.json을 읽어 현재까지의 구현 상태를 파악한 뒤 진행한다.

## 읽어야 할 파일

1. `src/components/mindmap/MindMapCanvas.tsx` — 기존 구현 전체
2. `src/components/mindmap/MindMapSearch.tsx` — `reshapeNode` 사용 패턴
3. `src/store/mindmapSlice.ts` — `toggleNodeSelection`, `clearNodeSelection`, `selectedNodeIds`

## 작업

이 step의 범위 안에서만 작업하라.

## 구현 범위

### Shift 키 추적

```typescript
const shiftPressedRef = useRef(false);

// useEffect (초기 마운트 시 한 번)
window.addEventListener('keydown', e => { if (e.key === 'Shift') shiftPressedRef.current = true; });
window.addEventListener('keyup',   e => { if (e.key === 'Shift') shiftPressedRef.current = false; });
// cleanup에서 제거
```

### selectNode 리스너 확장

기존 `selectNode` 핸들러 내부에 아래 로직을 추가한다:

```
if (shiftPressedRef.current) {
  const isLeaf = !node.children || node.children.length === 0;
  if (isLeaf) {
    toast.info('리프 노드는 선택할 수 없습니다. 상위 노드를 선택하세요.');
    return;
  }
  const result = toggleNodeSelection(node.id);
  if (result.error === 'DIFFERENT_PARENT') {
    toast.error('같은 부모 노드를 가진 노드끼리만 선택할 수 있습니다.');
  }
} else {
  clearNodeSelection();
}
```

### 선택 하이라이트 동기화

`selectedNodeIds`가 변경될 때 `reshapeNode`로 시각적 상태를 동기화한다:

```typescript
useEffect(() => {
  if (!mindRef.current || !data) return;
  const allNodes = collectNodes(data.nodeData);
  allNodes.forEach(n => {
    const isSelected = selectedNodeIds.includes(n.id);
    const el = mind.container.querySelector(`[data-id="${n.id}"]`);
    if (!el) return;
    if (isSelected) {
      // reshapeNode로 background 적용
      mind.reshapeNode(n.id, { background: 'rgba(99, 102, 241, 0.15)' });
      // outline은 DOM 직접 적용 (reshapeNode가 지원하지 않을 경우)
      (el as HTMLElement).style.outline = '2px solid rgb(99, 102, 241)';
      (el as HTMLElement).style.borderRadius = '4px';
    } else {
      mind.reshapeNode(n.id, { background: '' });
      (el as HTMLElement).style.outline = '';
    }
  });
}, [selectedNodeIds, data]);
```

### data refresh 후 하이라이트 재적용

기존 `data` 변경 `useEffect`에서 `mind.refresh()` 호출 후 하이라이트를 재적용한다.
(위 `selectedNodeIds` effect가 `data`를 의존성으로 가지므로 자동 재실행됨)

## 금지사항

- 기존 `operation` 이벤트 핸들러 수정 금지
- 기존 `selectNode` 핸들러의 기존 로직(previousTopicRef, selectedNodeRef 업데이트) 제거 금지
- `mergePending === true`일 때는 Shift 선택을 무시한다 (선택 불가)

## Acceptance Criteria

```bash
cd projects/llm-mindmap && npx tsc --noEmit
```

타입 에러 없이 통과해야 한다.

수동 검증:
- 비리프 노드를 Shift+click하면 파란 테두리가 생긴다
- 같은 노드를 다시 Shift+click하면 선택 해제된다
- 리프 노드를 Shift+click하면 토스트 메시지가 표시된다
- 다른 부모의 노드를 Shift+click하면 토스트 메시지가 표시된다

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 수동 검증을 실시한다 (`npm run dev`로 로컬 실행).
3. `phases/9-node-merge/index.json` step 4 상태를 `completed`로 업데이트한다.
4. `phases/9-node-merge/step4-output.json` handoff를 작성한다.

## 금지사항

- 현재 step 범위를 벗어난 기능을 추가하지 마라.
- 다음 세션을 위한 handoff 없이 종료하지 마라.
