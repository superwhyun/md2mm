# Step 0: callout

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md` (Callout 타입, callout 저장/렌더링 방식)
- `src/store/mindmapSlice.ts` (updateCallout, deleteCallout 확인)
- `src/components/mindmap/MindMapCanvas.tsx`
- `src/components/mindmap/NodeContextMenu.tsx` (메모 추가/편집 메뉴 항목 확인)
- `phases/4-polish/index.json`

## 작업

노드별 말풍선 주석(callout)을 구현한다.
mind-elixir가 callout을 지원하지 않으므로 캔버스 위 별도 DOM 레이어로 구현한다.

### 1. CalloutOverlay 컴포넌트 (`src/components/mindmap/CalloutOverlay.tsx`)

```typescript
// MindMapCanvas의 캔버스 container와 동일한 크기의 absolute overlay div
// pointer-events: none (캔버스 인터랙션 방해 금지)
// 각 callout 개별 컴포넌트는 pointer-events: auto
```

### 2. 노드 위치 추적 훅 (`src/hooks/useNodePosition.ts`)

```typescript
// nodeId를 받아 해당 노드의 DOM 위치를 반환
// mind-elixir 노드 DOM: [data-nodeid="{id}"] 셀렉터로 찾기
// 위치: getBoundingClientRect() 기준 → overlay container 기준 좌표로 변환

// 업데이트 트리거:
// - ResizeObserver (캔버스 크기 변경)
// - mind.bus 'operation' 이벤트 (드래그, 줌)
// - requestAnimationFrame 루프는 사용하지 마라 (성능)
```

### 3. CalloutBubble 컴포넌트 (`src/components/mindmap/CalloutBubble.tsx`)

```
노드 우상단 기준 위치:
        [노드 텍스트]
                     ┌─────────────────┐
                  ◄  │ 메모 텍스트     │ [✕]
                     │ (편집 시 textarea│
                     └─────────────────┘
```

상태:
- `view` 모드: 텍스트 표시 + `[✕]` 삭제 버튼 + 클릭 시 편집 모드 전환
- `edit` 모드: textarea 활성화 (자동 포커스), Enter(Shift+Enter는 줄바꿈), ESC → 저장 취소, 외부 클릭 → 저장

저장:
- 텍스트가 비어있으면 → callout 삭제 (`deleteCallout(nodeId)`)
- 텍스트 있으면 → `updateCallout(nodeId, text)`

### 4. 노드 메모 아이콘

`MindMapCanvas` 내 `operation` 이벤트 후 노드 DOM 업데이트:
- callout 있는 노드: 노드 텍스트 옆에 💬 아이콘 추가
- callout 없으면 아이콘 제거
- mind-elixir 노드 DOM에 직접 아이콘 span 추가/제거

### 5. 컨텍스트 메뉴 연결

`NodeContextMenu`의 "메모 추가/편집" 클릭:
- callout 없는 노드 → "메모 추가": 새 callout 생성 후 즉시 edit 모드
- callout 있는 노드 → "메모 편집": 해당 callout edit 모드 활성화

### 6. 전체 callout 표시/숨김 토글

`MindMapControls`에 토글 버튼 추가:
- `[💬 메모 숨기기]` / `[💬 메모 보이기]`
- 숨김 시 CalloutOverlay의 모든 bubble을 `visibility: hidden` (DOM 유지)

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] 노드 우클릭 → "메모 추가" → 빈 말풍선 edit 모드
- [ ] 텍스트 입력 후 Enter → 저장, view 모드 전환
- [ ] 말풍선 클릭 → edit 모드
- [ ] 노드 드래그 → 말풍선 위치 따라감
- [ ] 줌 인/아웃 → 말풍선 위치 재계산
- [ ] 빈 텍스트 저장 → callout 삭제
- [ ] `[✕]` → callout 삭제
- [ ] 메모 있는 노드에 💬 아이콘 표시
- [ ] 전체 숨기기/보이기 토글
- [ ] 새로고침 후 callout 복원

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 확인
3. `phases/4-polish/index.json`의 step0 status를 `completed`로 업데이트
4. `phases/4-polish/step0-output.json` handoff 작성

## 금지사항

- `requestAnimationFrame` 루프로 위치 폴링하지 마라 (이벤트 기반으로)
- callout을 mind-elixir 노드 데이터에 직접 저장하지 마라 (MindMapData.callouts에만)
- 말풍선이 캔버스 인터랙션을 막으면 안 됨 (pointer-events 주의)
