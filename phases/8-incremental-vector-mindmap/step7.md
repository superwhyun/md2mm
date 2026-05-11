# Step 7: pending-visual

## 읽어야 할 파일

- `AGENTS.md`
- `docs/HARNESS.md`
- `src/components/mindmap/MindMapCanvas.tsx`
- `src/store/mindmapSlice.ts`
- `src/types/index.ts`
- `src/index.css`
- `phases/8-incremental-vector-mindmap/step6-output.json`
- `phases/8-incremental-vector-mindmap/index.json`

## 배경

pending 노드는 사용자가 확정 전에 위치를 조정할 수 있어야 한다.
기존 확정 노드와 시각적으로 명확히 구분돼야 한다.

MindElixir는 노드에 커스텀 스타일을 적용하는 방법을 제공한다.
`nodeData` 내 각 노드의 `style` 필드 또는 커스텀 클래스를 사용한다.

## 작업

### 1. `src/types/index.ts` 수정

`MindMapNode`에 `pending` 필드 추가:

```typescript
export type MindMapNode = {
    id: string;
    topic: string;
    children?: MindMapNode[];
    pending?: boolean;   // 추가
};
```

### 2. MindElixir pending 노드 스타일 적용

`MindMapCanvas.tsx`에서 MindElixir 초기화 또는 데이터 업데이트 시:
- pending 노드에 `style` 또는 `tags` 활용하여 시각적 구분 적용

**스타일 기준:**
- 테두리: `2px dashed #f59e0b` (amber)
- 배경: `rgba(245, 158, 11, 0.08)`
- 텍스트 색: 기본 유지

MindElixir의 노드 커스텀 스타일 적용 방법을 공식 문서 또는 소스에서 확인하라.
`nodeData`의 각 노드에 `style` 객체를 추가하는 방식이 일반적이다.

### 3. `src/index.css` CSS 클래스 추가

```css
.mind-elixir-node.pending-node {
    border: 2px dashed #f59e0b !important;
    background: rgba(245, 158, 11, 0.08) !important;
}
```

MindElixir가 DOM 클래스를 통한 스타일 지원 여부를 먼저 확인한 뒤,
지원하면 CSS 클래스로, 미지원이면 인라인 style 객체로 구현한다.

### 4. pending 노드 카운트를 store에서 계산

`mindmapSlice.ts`에 selector 추가:

```typescript
// 트리를 순회하여 pending: true인 노드 수 반환
export function countPendingNodes(data: MindMapData): number
```

## Acceptance Criteria

```bash
cd projects/llm-mindmap
npm run build   # 빌드 오류 없음
npm test        # 기존 + 신규 테스트 통과
```

브라우저 수동 확인:
- [ ] 추가 입력 후 서브트리 노드들이 amber 점선 테두리로 표시됨
- [ ] 기존 확정 노드와 시각적으로 명확히 구분됨
- [ ] pending 노드도 드래그로 위치 조정 가능 (MindElixir 기본 기능)
- [ ] 스타일이 새로고침 후에도 유지됨 (IndexedDB 복원 시 pending 상태 유지)

## 금지사항

- 확정/다시하기 버튼은 이 step에서 구현하지 마라 (step8에서)
- pending 스타일 이외의 MindElixir 동작 변경 금지

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/8-incremental-vector-mindmap/index.json`의 step7 status를 `completed`로 업데이트한다.
4. `phases/8-incremental-vector-mindmap/step7-output.json` handoff를 작성한다.
