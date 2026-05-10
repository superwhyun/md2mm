# Step 0: mindmap-fixes

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md`
- `src/components/mindmap/MindMapCanvas.tsx`
- `src/components/mindmap/NodeContextMenu.tsx`
- `src/components/mindmap/CalloutOverlay.tsx` (있으면)
- `src/components/mindmap/MindMapControls.tsx`
- `src/store/mindmapSlice.ts`
- `phases/7-fixes-and-features/index.json`

## 작업

4가지 버그를 수정한다. 각 버그의 원인을 먼저 파악한 뒤 수정하라.

### 버그 1: 노드 추가 후 텍스트 입력 → Enter 시 노드 사라짐

**증상**: 우클릭 → 하위 노드 추가 → 텍스트 입력 → Enter → 노드가 사라짐

**원인 파악 포인트**:
- mind-elixir의 `addChild` 또는 `beginEdit` 호출 시점과 순서
- `finishEdit` 이벤트 핸들러에서 빈 텍스트 방지 로직이 정상 텍스트도 삭제하는지 확인
- `addChildNode` store 액션 호출 후 mind-elixir 내부 상태와 동기화 불일치 여부

**수정 방향**:
- `finishEdit` 핸들러에서 `topic.trim() === ''` 판단 로직 재검토
- 신규 노드 추가 시 임시 id와 실제 저장 id가 충돌하지 않는지 확인
- 노드 추가 → 편집 완료 → store 저장 흐름을 단계별로 로그 찍어 확인

### 버그 2: Callout 추가 안 됨 (우클릭 메뉴 클릭 무반응)

**증상**: 마인드맵 노드 우클릭 → "메모 추가/편집" 클릭 → 아무 반응 없음

**원인 파악 포인트**:
- `NodeContextMenu`의 "메모 추가/편집" 핸들러가 실제로 연결됐는지
- `CalloutOverlay` 또는 callout 관련 컴포넌트가 마운트되어 있는지
- `mindmapSlice.updateCallout` 호출이 일어나는지 (React DevTools 또는 console.log로 확인)
- callout 상태가 업데이트돼도 UI에서 렌더링되지 않는 경우, overlay의 z-index 또는 visibility 문제

**수정 방향**:
- 컨텍스트 메뉴 핸들러 → callout edit 모드 활성화 흐름 연결 확인 및 수정
- callout bubble이 DOM에 존재하는지, display/visibility가 가려져 있는지 확인
- 노드 DOM 위치 추적 로직(`getBoundingClientRect`)이 올바른 좌표를 반환하는지 확인

### 버그 3: 마인드맵 우측하단 아이콘 메뉴 동작 안 함

**증상**: 줌 인/아웃, Fit, 접기/펼치기 버튼 클릭해도 반응 없음

**원인 파악 포인트**:
- `MindMapControls`가 mind-elixir 인스턴스(`mind` ref)를 올바르게 참조하는지
- ref가 null인 채로 버튼 핸들러가 실행되는지
- mind-elixir API 메서드명이 실제 버전과 다른지 (`toCenter`, `scale`, `refresh` 등)
- 버튼 클릭 이벤트가 캔버스에 막히는지 (pointer-events 충돌)

**수정 방향**:
- `mind` ref가 null이면 버튼 비활성화 처리
- mind-elixir 인스턴스가 초기화된 후 controls에 전달되는 타이밍 확인
- mind-elixir 공식 API 문서에서 현재 버전의 메서드명 재확인

### 버그 4: 합성 원본 데이터가 UI에 표시되지 않음

**증상**: Synthesize 후 "합성된 데이터 원본" 버튼/영역을 클릭해도 내용이 안 보임

**원인 파악 포인트**:
- `synthesisSlice.rawResponse`에 데이터가 실제로 저장되는지 (Redux DevTools 또는 console.log)
- 원본 데이터를 표시하는 컴포넌트가 `rawResponse`를 올바르게 구독하는지
- 모달 또는 패널이 조건부 렌더링에서 숨겨지는 조건 확인

**수정 방향**:
- `rawResponse` 상태 흐름 추적
- 표시 컴포넌트와 store 연결 수정
- 없는 컴포넌트라면 간단한 접이식 `<pre>` 영역으로 구현 (좌측 패널 하단 또는 별도 모달)

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] 하위 노드 추가 → 텍스트 입력 → Enter → 노드 유지됨
- [ ] 노드 우클릭 → "메모 추가" → callout bubble 표시됨
- [ ] callout 텍스트 입력 → 저장 → 노드에 💬 아이콘 표시
- [ ] 줌 인/아웃 버튼 동작
- [ ] Fit to screen 버튼 동작
- [ ] 접기/펼치기 버튼 동작
- [ ] Synthesize 후 원본 데이터 확인 가능

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 직접 확인
3. `phases/7-fixes-and-features/index.json`의 step0 status를 `completed`로 업데이트
4. `phases/7-fixes-and-features/step0-output.json` handoff 작성

## 금지사항

- 원인 파악 없이 코드를 무작위로 수정하지 마라 — 반드시 로그/DevTools로 원인 확인 후 수정
- 이 step에서 Markdown, Grok 관련 코드 수정 금지
- 버그 수정 중 기존 동작하던 기능을 깨뜨리지 마라
