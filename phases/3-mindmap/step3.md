# Step 3: undo-redo

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md`
- `src/store/mindmapSlice.ts`
- `src/components/mindmap/MindMapControls.tsx`
- `phases/3-mindmap/step2-output.json`

## 작업

마인드맵 편집의 Undo/Redo를 구현한다.
step2에서 구현한 모든 노드 조작(편집/추가/삭제/드래그)에 소급 적용한다.

### 1. mindmapSlice Undo/Redo 스택 추가 (`src/store/mindmapSlice.ts`)

```typescript
// 상태 추가
undoStack: MindMapNode[]   // 최대 50개
redoStack: MindMapNode[]

// 액션 추가
undo(): void
redo(): void

// 내부 헬퍼 (액션 외부에서 직접 호출 금지)
_pushUndo(snapshot: MindMapNode): void
```

**스냅샷 저장 시점**: 아래 액션 실행 직전에 현재 `data.nodeData`를 `undoStack`에 push:
- `updateNode`
- `addChildNode`
- `deleteNode`

각 액션 실행 시 `redoStack` 초기화.

스택 크기 초과(50개) 시 가장 오래된 항목(`undoStack[0]`) 제거.

### 2. undo / redo 액션 구현

```typescript
undo(): void {
  // undoStack이 비어있으면 무시
  // undoStack에서 pop → 현재 data.nodeData를 redoStack에 push
  // 복원된 스냅샷으로 data.nodeData 교체
  // mind-elixir 캔버스 동기화: mind.refresh(toMindElixirData(snapshot))
}

redo(): void {
  // redoStack이 비어있으면 무시
  // redoStack에서 pop → 현재 data.nodeData를 undoStack에 push
  // 복원된 스냅샷으로 data.nodeData 교체
  // mind-elixir 캔버스 동기화
}
```

mind-elixir 동기화는 `MindMapCanvas`가 store의 `data` 변화를 감지해 자동으로 처리하도록 구현한다.
(useEffect에서 `data` 의존성으로 `mind.refresh()` 호출)

### 3. 키보드 단축키 (`src/hooks/useUndoRedoShortcut.ts`)

```typescript
// Cmd+Z / Ctrl+Z → undo()
// Cmd+Shift+Z / Ctrl+Y → redo()
// 입력 필드(input, textarea)에 포커스 중일 때는 동작하지 않음
```

`MindMapCanvas.tsx`에서 mount 시 훅 호출.

### 4. Undo/Redo 버튼 (`MindMapControls.tsx` 업데이트)

컨트롤 패널에 버튼 추가:
```
[↺]  [↻]
```
- `undoStack.length === 0` → `[↺]` 비활성화
- `redoStack.length === 0` → `[↻]` 비활성화
- 버튼에 툴팁: "실행 취소 (Cmd+Z)", "다시 실행 (Cmd+Shift+Z)"

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] 노드 편집 후 Cmd+Z → 이전 텍스트 복원
- [ ] 노드 삭제 후 Cmd+Z → 삭제된 노드 복원
- [ ] 하위 노드 추가 후 Cmd+Z → 추가된 노드 제거
- [ ] Undo 후 Cmd+Shift+Z → Redo, 작업 재적용
- [ ] Undo 버튼 클릭 동작 (키보드와 동일)
- [ ] 스택 비어있을 때 버튼 비활성화
- [ ] 입력 필드 포커스 중 Cmd+Z → 브라우저 기본 동작 (Undo 미발동)
- [ ] 50회 이상 편집 → 가장 오래된 항목 자동 제거, 앱 정상 동작

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 확인
3. `phases/3-mindmap/index.json`의 step3 status를 `completed`로 업데이트
4. `phases/3-mindmap/step3-output.json` handoff 작성
5. `phases/index.json`의 Phase 3 status를 `completed`로 업데이트
6. `git tag llm-mindmap-phase3-done`

## 금지사항

- Undo/Redo 스택을 localStorage에 저장하지 마라 (세션 내 메모리만)
- 드래그 이동을 Undo 대상에 포함하지 마라 — 위치 복원은 mind-elixir 내부 상태라 추적 불가
- Undo 실행 중 추가 스냅샷이 쌓이지 않도록 주의 (무한 루프 방지)
