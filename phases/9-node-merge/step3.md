# Step 3: merge-bar

## Goal

`src/components/mindmap/MergeBar.tsx`를 신규 생성한다.
선택 상태 / 합병 진행 중 / 결과 확정 대기 세 가지 모드를 갖는 UI 컴포넌트다.

## Context

- 기존 `src/components/mindmap/ConfirmBar.tsx`의 스타일 패턴을 그대로 따른다.
- 아이콘은 `@phosphor-icons/react`를 사용한다.
- step2-output.json을 읽어 `UseMergeHandlerReturn` 타입을 확인한 뒤 진행한다.

## 읽어야 할 파일

1. `src/components/mindmap/ConfirmBar.tsx` — 기존 바 스타일 패턴
2. `src/hooks/useMergeHandler.ts` — step2에서 생성된 훅

## 작업

이 step의 범위 안에서만 작업하라.

## 구현 범위

신규 파일 `src/components/mindmap/MergeBar.tsx`를 생성한다.

### Props

```typescript
interface MergeBarProps {
  selectedCount: number;       // 선택된 노드 수
  mergePending: boolean;       // 합병 결과 pending 여부
  isMerging: boolean;          // LLM 호출 진행 중 여부
  onMerge: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  onClearSelection: () => void;
}
```

### 렌더링 조건

- `selectedCount < 2 && !mergePending` → `null` 반환 (선택이 2개 미만이면 표시 안 함)

### 모드별 UI

**선택 모드** (`selectedCount >= 2 && !mergePending`):
```
"N개 노드 선택됨"  [합병]  [선택 해제]
```
- isMerging이 true이면 합병 버튼 대신 스피너 + "합병 중..." (버튼 disabled)

**결과 확정 모드** (`mergePending`):
```
"합병 결과를 확인하세요"  [확정]  [취소]
```

### 스타일

- `absolute bottom-4 left-1/2 -translate-x-1/2 z-50` 포지션
- ConfirmBar와 동시에 표시될 수 있다. 겹침 방지는 step5에서 처리한다.
- 합병 버튼 색상: `bg-violet-600 hover:bg-violet-700`
- 확정 버튼 색상: `bg-blue-600 hover:bg-blue-700`
- 취소/선택해제 버튼 색상: 흰 배경 + 테두리

### 아이콘 추천

- 합병: `GitMerge` 또는 `ArrowsMerge`
- 확정: `CheckFat`
- 취소/해제: `X` 또는 `ArrowCounterClockwise`

## 금지사항

- 훅 로직을 컴포넌트 안에 직접 구현하지 마라 (props로 전달받는다)
- store 직접 import 금지 (RightPanel에서 내려받는다)

## Acceptance Criteria

```bash
cd projects/llm-mindmap && npx tsc --noEmit
```

타입 에러 없이 통과해야 한다.
`src/components/mindmap/MergeBar.tsx`가 존재하고 `MergeBar`가 export 되어야 한다.

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/9-node-merge/index.json` step 3 상태를 `completed`로 업데이트한다.
4. `phases/9-node-merge/step3-output.json` handoff를 작성한다.

## 금지사항

- 현재 step 범위를 벗어난 기능을 추가하지 마라.
- 다음 세션을 위한 handoff 없이 종료하지 마라.
