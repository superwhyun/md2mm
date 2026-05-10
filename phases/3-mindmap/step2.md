# Step 2: node-interactions

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md`
- `src/store/mindmapSlice.ts`
- `src/components/mindmap/MindMapCanvas.tsx`
- `phases/3-mindmap/step1-output.json`

## 작업

노드 드래그, 인라인 편집, 우클릭 컨텍스트 메뉴, 하위 노드 추가를 구현한다.
Undo/Redo는 step3에서 별도로 구현한다.

### 1. 노드 드래그

mind-elixir는 기본으로 드래그를 지원한다 (`draggable: true`).
드래그 완료 이벤트 감지:

```typescript
mind.bus.addListener('operation', (operation) => {
  if (operation.name === 'moveNode') {
    mindmapSlice.markDirty()  // isDirty = true
    // 위치 정보는 mind-elixir 내부에서 관리 — 별도 저장 불필요
  }
})
```

### 2. 인라인 노드 편집

mind-elixir의 기본 편집 활성화 (`editable: true`).
편집 완료 이벤트:

```typescript
mind.bus.addListener('operation', (operation) => {
  if (operation.name === 'finishEdit') {
    const { id, topic } = operation.obj
    if (topic.trim() === '') {
      // 빈 텍스트 방지: 이전 값으로 복원
      mind.reshapeNode(id, { topic: previousTopic })
      toast.error('노드 텍스트는 비워둘 수 없습니다.')
      return
    }
    mindmapSlice.updateNode(id, topic)
  }
})
```

`previousTopic`은 `selectNode` 이벤트에서 미리 캡처해둔다.

### 3. 우클릭 컨텍스트 메뉴 (`src/components/mindmap/NodeContextMenu.tsx`)

mind-elixir의 우클릭 이벤트:

```typescript
mind.bus.addListener('selectNode', (nodeObj, e) => {
  if (e?.type === 'contextmenu') {
    e.preventDefault()
    setContextMenu({ nodeId: nodeObj.id, x: e.clientX, y: e.clientY })
  }
})
```

메뉴 항목:
```
┌──────────────────┐
│ ✏ 텍스트 편집    │
│ ➕ 하위 노드 추가 │
│ 💬 메모 추가/편집│  ← Phase 4에서 실제 구현, 이 step에서 메뉴 항목 UI만
│ ─────────────── │
│ 🗑 노드 삭제     │  ← root 노드는 비활성화
└──────────────────┘
```

- 메뉴 외부 클릭 → 닫기
- 루트 노드 우클릭 시 "삭제" 비활성화 (root id 체크)
- 삭제 시 확인 다이얼로그 없음 (step3에서 Undo로 복원 가능)

### 4. 하위 노드 추가

컨텍스트 메뉴의 "하위 노드 추가":

```typescript
const newId = crypto.randomUUID()
mindmapSlice.addChildNode(parentId, { id: newId, topic: '새 노드', children: [] })
// 추가 후 즉시 편집 모드 진입
mind.beginEdit(mind.findEle(newId))
```

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] 노드 드래그 → 위치 변경, isDirty=true
- [ ] 노드 더블클릭 → 인라인 편집 활성화
- [ ] 빈 텍스트 저장 시도 → Toast 경고, 이전 값 복원
- [ ] 우클릭 → 컨텍스트 메뉴 표시
- [ ] 텍스트 편집 메뉴 → 편집 모드 활성화
- [ ] 하위 노드 추가 → 트리에 추가되고 즉시 편집 모드
- [ ] 노드 삭제 → 해당 노드+자식 제거
- [ ] 루트 노드 우클릭 → 삭제 메뉴 비활성화
- [ ] 메뉴 외부 클릭 → 컨텍스트 메뉴 닫힘

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 확인
3. `phases/3-mindmap/index.json`의 step2 status를 `completed`로 업데이트
4. `phases/3-mindmap/step2-output.json` handoff 작성

## 금지사항

- Undo/Redo 구현 금지 (step3에서)
- callout 실제 구현 금지 (Phase 4에서) — 메뉴 항목 UI만
- mind-elixir 내부 API를 직접 조작해 store와 상태 불일치 야기 금지
