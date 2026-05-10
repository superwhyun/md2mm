# Step 1: mindmap-search

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md`
- `src/components/mindmap/MindMapCanvas.tsx`
- `src/components/mindmap/MindMapControls.tsx`
- `phases/3-mindmap/step0-output.json`

## 작업

마인드맵 캔버스 위에 노드 검색 및 하이라이트 기능을 구현한다.
step0의 캔버스가 완성된 상태에서 독립적으로 추가할 수 있는 기능이다.

### 1. MindMapSearch 컴포넌트 (`src/components/mindmap/MindMapSearch.tsx`)

캔버스 우상단 오버레이:

```
[🔍]  ← 닫힌 상태: 아이콘만
[🔍 |검색어 입력...      ] [✕]  ← 열린 상태
```

- `🔍` 클릭 → 검색창 펼침, 자동 포커스
- `✕` 클릭 또는 `ESC` → 검색창 닫기 + 하이라이트 전부 해제
- 입력값 없으면 → 하이라이트 없음

### 2. 노드 하이라이트 로직

```typescript
// MindMapCanvas의 mind 인스턴스 ref를 받아 사용
function highlightNodes(mind: MindElixir, query: string): void

// 동작:
// 1. query가 빈 문자열이면 모든 노드 스타일 초기화
// 2. query가 있으면 전체 노드 순회:
//    - topic.toLowerCase().includes(query.toLowerCase()) → 매칭
//    - 매칭 노드: 배경색 oklch(90% 0.15 85) (노란 계열)
//    - 비매칭 노드: 배경색 oklch(88% 0 0) (연한 회색)
// 3. mind-elixir 노드 스타일 변경: mind.reshapeNode(nodeId, { background: color })
```

노드 트리 순회 유틸 (`src/lib/mindmap/traverse.ts`):
```typescript
export function traverseNodes(
  node: MindMapNode,
  callback: (node: MindMapNode) => void
): void
```

### 3. 검색 결과 카운터

검색창 내 우측: `3개 발견` (매칭 노드 수)
매칭 0개이면: `결과 없음` (빨간 텍스트)

### 4. RightPanel에 MindMapSearch 추가

`RightPanel.tsx`에서 MindMapCanvas 위에 MindMapSearch 오버레이.
`mind` 인스턴스 ref를 MindMapCanvas → RightPanel → MindMapSearch로 전달.

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] 🔍 클릭 → 검색창 펼침
- [ ] 검색어 입력 → 매칭 노드 하이라이트, 비매칭 노드 흐려짐
- [ ] 매칭 카운터 표시 (`N개 발견`)
- [ ] 매칭 없을 때 `결과 없음` 표시
- [ ] ✕ 또는 ESC → 검색창 닫힘 + 하이라이트 전부 해제
- [ ] 마인드맵 재취합 후 → 검색 초기화됨

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 확인
3. `phases/3-mindmap/index.json`의 step1 status를 `completed`로 업데이트
4. `phases/3-mindmap/step1-output.json` handoff 작성

## 금지사항

- 노드 편집/드래그 핸들러 구현 금지 (step2에서)
- 검색 상태를 Zustand store에 넣지 마라 — 컴포넌트 로컬 state로 충분
- mind-elixir 노드 DOM을 직접 조작하지 마라 — reshapeNode API 사용
