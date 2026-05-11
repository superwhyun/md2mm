# Step 6: cosine-matching

## 읽어야 할 파일

- `AGENTS.md`
- `docs/HARNESS.md`
- `src/lib/mindmap/subtreeBuilder.ts` (step5 결과)
- `src/lib/embedding/embeddingService.ts` (step2 결과)
- `src/lib/db.ts` (step1 결과)
- `src/lib/mindmap/traverse.ts`
- `src/store/mindmapSlice.ts`
- `src/types/index.ts`
- `phases/8-incremental-vector-mindmap/step5-output.json`
- `phases/8-incremental-vector-mindmap/index.json`

## 배경

서브트리를 기존 마인드맵에 붙일 위치를 결정하는 로직이다.

**배치 규칙:**
| 조건 | 동작 |
|---|---|
| 매칭 노드 유사도 ≥ `similarityMergeThreshold` (0.88) | 병합 대상 표시 — step9에서 처리 |
| `similarityAttachThreshold` (0.60) ≤ 유사도 < `similarityMergeThreshold` | 매칭 노드의 child로 서브트리 붙이기 |
| 유사도 < `similarityAttachThreshold` | 루트 노드의 직접 child로 붙이기 |

서브트리는 통째로 붙인다 (루트 노드만 비교, 서브트리 내부 구조 유지).

## 작업

### 1. `src/lib/mindmap/nodePlacer.ts` 신규 생성

```typescript
export type PlacementResult = {
    targetNodeId: string;        // 붙일 위치
    placement: 'child' | 'root-child';  // child: 매칭 노드 하위, root-child: 루트 바로 하위
    similarity: number;
    shouldMerge: boolean;        // true면 step9에서 병합 처리
};

export async function placeSubtree(
    subtree: SubtreeNode,
    settings: AppSettings
): Promise<PlacementResult>
```

**구현 흐름:**
1. `embedText(subtree.topic, settings)`로 서브트리 루트 임베딩
2. `loadAllEmbeddings()`로 기존 노드 임베딩 맵 로드
3. `findMostSimilar()`로 가장 유사한 기존 노드 탐색
4. 유사도에 따라 `PlacementResult` 결정
5. 임베딩 맵이 비어있으면 → `placement: 'root-child'`

### 2. `src/store/mindmapSlice.ts` 액션 추가

```typescript
// 서브트리를 pending 상태로 기존 트리에 삽입
addPendingSubtree(state, action: PayloadAction<{
    subtree: SubtreeNode;
    placement: PlacementResult;
}>)
```

**pending 노드 표시:**
`MindMapNode` 타입에 `pending?: boolean` 필드 추가.
서브트리 모든 노드에 `pending: true` 설정 후 삽입.

### 3. `useSubmitHandler.ts` 추가 모드 구현

step4에서 `console.log`로 남긴 추가 모드 분기를 실제로 구현한다:

```
1. buildSubtree(inputText, lightProvider) → SubtreeNode
2. placeSubtree(subtree, settings) → PlacementResult
3. addPendingSubtree({ subtree, placement }) dispatch
4. 서브트리 루트 임베딩 → saveEmbedding() (pending 확정 전에도 저장)
```

## Acceptance Criteria

```bash
cd projects/llm-mindmap
npm run build   # 빌드 오류 없음
npm test        # 기존 + 신규 테스트 통과
```

`src/lib/mindmap/__tests__/nodePlacer.test.ts` 작성 및 통과:
- 유사도 0.90 → `shouldMerge: true`
- 유사도 0.75 → `placement: 'child'`, `shouldMerge: false`
- 유사도 0.40 → `placement: 'root-child'`
- 빈 임베딩 맵 → `placement: 'root-child'`

브라우저 수동 확인:
- [ ] 마인드맵 생성 후 새 텍스트 입력 → 제출 → 서브트리가 트리에 붙음
- [ ] 붙은 노드들이 pending 상태로 표시됨 (시각적 구분은 step7에서)

## 금지사항

- 병합 로직 구현 금지 (step9에서)
- pending 시각화 구현 금지 (step7에서)
- 확정/다시하기 버튼 구현 금지 (step8에서)

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/8-incremental-vector-mindmap/index.json`의 step6 status를 `completed`로 업데이트한다.
4. `phases/8-incremental-vector-mindmap/step6-output.json` handoff를 작성한다.
