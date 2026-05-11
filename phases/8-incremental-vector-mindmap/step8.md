# Step 8: confirm-bar

## 읽어야 할 파일

- `AGENTS.md`
- `docs/HARNESS.md`
- `src/store/mindmapSlice.ts`
- `src/components/layout/AppLayout.tsx`
- `src/components/layout/RightPanel.tsx`
- `src/hooks/useSubmitHandler.ts` (step6 결과)
- `src/lib/db.ts` (step1 결과)
- `phases/8-incremental-vector-mindmap/step7-output.json`
- `phases/8-incremental-vector-mindmap/index.json`

## 배경

pending 노드가 있을 때 사용자에게 두 가지 선택지를 제공한다.

| 버튼 | 동작 |
|---|---|
| **확정** | 모든 pending 노드를 확정 상태로 전환, IndexedDB 저장 |
| **다시하기** | 현재 pending 서브트리 제거 → Strong LLM으로 재시도 |

pending 중에는 새 입력 제출을 차단한다.

## 작업

### 1. `src/components/mindmap/ConfirmBar.tsx` 신규 생성

**표시 조건:** pending 노드 수 > 0

**레이아웃:** 마인드맵 캔버스 하단 또는 상단에 오버레이 바

**내용:**
- "N개 노드가 추가 대기 중" 텍스트
- **확정** 버튼 (primary 스타일)
- **다시하기** 버튼 (secondary 스타일)

```typescript
interface ConfirmBarProps {
    pendingCount: number;
    onConfirm: () => void;
    onRetry: () => void;
}
```

### 2. `src/store/mindmapSlice.ts` 액션 추가

```typescript
// 모든 pending 노드의 pending 플래그 제거 (확정)
confirmPendingNodes(state)

// pending 노드 전체 제거 (다시하기 전 초기화)
removePendingNodes(state)
```

### 3. 확정 핸들러

```
1. confirmPendingNodes() dispatch
2. 현재 마인드맵 전체를 IndexedDB에 저장 (saveMindmap)
3. pending 노드들의 임베딩 영구 저장 확인 (step6에서 이미 저장됨)
```

### 4. 다시하기 핸들러

```
1. removePendingNodes() dispatch
2. deleteEmbedding() — pending 서브트리 루트 임베딩 삭제
3. Strong LLM으로 서브트reeGeneration 재실행 (buildSubtree with strongProvider)
4. placeSubtree → addPendingSubtree 다시 실행
```

**Strong LLM 선택:** `settings.strongModelId` → `settings.defaultProviderId` 순서.

### 5. 입력 차단

pending 노드 수 > 0일 때:
- `PasteArea`의 textarea와 제출 버튼 `disabled` 처리
- disabled 상태에서 시각적 피드백 (opacity 낮추기 또는 툴팁)

### 6. `AppLayout.tsx` 또는 `RightPanel.tsx`에 `ConfirmBar` 마운트

pending 노드 수를 store에서 구독하여 조건부 렌더링.

## Acceptance Criteria

```bash
cd projects/llm-mindmap
npm run build   # 빌드 오류 없음
npm test        # 기존 + 신규 테스트 통과
```

브라우저 수동 확인:
- [ ] 추가 입력 후 ConfirmBar가 나타남 ("N개 노드가 추가 대기 중")
- [ ] ConfirmBar 표시 중 입력창과 제출 버튼이 비활성화됨
- [ ] 확정 클릭 → pending 스타일 사라짐, ConfirmBar 사라짐
- [ ] 확정 후 새로고침 → 마인드맵 유지, pending 없음
- [ ] 다시하기 클릭 → pending 노드 제거 → Strong LLM으로 재생성 → 새 pending 노드 표시

## 금지사항

- 병합 관련 로직 구현 금지 (step9에서)
- ConfirmBar를 LeftPanel 안에 넣지 마라 — 마인드맵 영역에 오버레이로 배치

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/8-incremental-vector-mindmap/index.json`의 step8 status를 `completed`로 업데이트한다.
4. `phases/8-incremental-vector-mindmap/step8-output.json` handoff를 작성한다.
