# Step 0: mindmap-render

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md` (MindMapNode, MindMapData, mind-elixir 연동 방식)
- `src/types/index.ts`
- `src/store/synthesisSlice.ts` (parsedResult 확인)
- `phases/3-mindmap/index.json`
- mind-elixir 공식 문서: https://mind-elixir.com/docs (읽기 전 참고)

## 작업

mind-elixir를 이용해 마인드맵을 렌더링하고 기본 뷰 컨트롤을 구현한다.
노드 편집/드래그는 step1에서.

### 1. Zustand mindmapSlice (`src/store/mindmapSlice.ts`)

```typescript
// 상태
data: MindMapData | null
isDirty: boolean    // 수동 편집 발생 시 true (재취합 경고용)

// 액션
setMindMap(node: MindMapNode): void   // 새 취합 결과 적용, isDirty=false
updateNode(id: string, topic: string): void   // isDirty=true
addChildNode(parentId: string): void          // isDirty=true
deleteNode(id: string): void                  // isDirty=true
updateCallout(nodeId: string, text: string): void
deleteCallout(nodeId: string): void

// localStorage: STORAGE_KEYS.MINDMAP
```

### 2. 데이터 변환 (`src/lib/mindmap/transform.ts`)

```typescript
// MindMapNode (앱 타입) → mind-elixir MindElixirData 변환
export function toMindElixirData(node: MindMapNode): MindElixirData

// mind-elixir MindElixirData → MindMapNode 역변환 (저장용)
export function fromMindElixirData(data: MindElixirData): MindMapNode
```

mind-elixir의 노드 포맷:
```typescript
// mind-elixir는 { nodeData: { id, topic, children } } 구조 사용
// 앱의 MindMapNode와 구조가 동일하지만 타입 명시적 변환 필요
```

### 3. MindMapCanvas 컴포넌트 (`src/components/mindmap/MindMapCanvas.tsx`)

```typescript
// mind-elixir 인스턴스를 useRef로 관리
// mountRef: div ref → mind-elixir 마운트 대상

// 초기화: useEffect에서 MindElixir 생성
// options: {
//   el: mountRef.current,
//   direction: MindElixir.RIGHT,
//   draggable: true,
//   editable: true,   // step1에서 실제 활성화
//   contextMenu: false,  // step1에서 true로
// }

// data 변경 감지: synthesisSlice.parsedResult가 바뀌면
// mind.init(toMindElixirData(parsedResult)) 호출
```

### 4. 뷰 컨트롤 (`src/components/mindmap/MindMapControls.tsx`)

캔버스 우하단 오버레이:
```
[+]  줌 인
[-]  줌 아웃
[⊞]  Fit to screen (mind.toCenter())
[▶|] 전체 접기 / 전체 펼치기 토글
```

- 줌: `mind.scale(1.1)` / `mind.scale(0.9)`
- Fit: `mind.toCenter()`
- 접기/펼치기: mind-elixir의 expand/collapse API 사용

### 5. 오른쪽 패널에 조립 (`src/components/layout/RightPanel.tsx`)

- `data === null` → EmptyState
- `parseError !== null` → ParseErrorFallback
- `data !== null` → MindMapCanvas + MindMapControls + MindMapSearch

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] 취합 성공 후 마인드맵 렌더링됨
- [ ] 줌 인/아웃 버튼 동작
- [ ] Fit to screen 동작
- [ ] 전체 접기/펼치기 동작
- [ ] 새 취합 결과 → 마인드맵 업데이트됨

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 확인
3. `phases/3-mindmap/index.json`의 step0 status를 `completed`로 업데이트
4. `phases/3-mindmap/step0-output.json` handoff 작성

## 금지사항

- 노드 편집/드래그 핸들러 구현 금지 (step1에서)
- callout 구현 금지 (Phase 4에서)
- mind-elixir 인스턴스를 전역 변수로 노출하지 마라 — useRef로만 관리
