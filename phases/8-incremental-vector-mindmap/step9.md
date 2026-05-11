# Step 9: merge-logic

## 읽어야 할 파일

- `AGENTS.md`
- `docs/HARNESS.md`
- `src/lib/mindmap/nodePlacer.ts` (step6 결과)
- `src/lib/llm/client.ts`
- `src/store/mindmapSlice.ts`
- `src/store/providerSlice.ts`
- `src/types/index.ts`
- `src/lib/db.ts` (step1 결과)
- `phases/8-incremental-vector-mindmap/step8-output.json`
- `phases/8-incremental-vector-mindmap/index.json`

## 배경

step6에서 `shouldMerge: true`로 판정된 경우 (유사도 ≥ 0.88),
두 노드의 텍스트를 Light LLM으로 합쳐 하나의 노드로 만든다.

**병합 결과도 pending 상태로 표시**한다.
사용자가 확정 전에 병합 결과를 보고 다시하기를 선택할 수 있다.

## 작업

### 1. `src/lib/mindmap/nodeMerger.ts` 신규 생성

```typescript
export async function mergeNodes(
    existingTopic: string,
    newTopic: string,
    lightLLMProvider: LLMProvider
): Promise<string>
```

**Light LLM 프롬프트 (system):**

```
두 문장을 하나의 간결한 마인드맵 노드 텍스트로 합쳐주세요.
- 두 문장의 핵심 정보를 모두 포함하세요.
- 한 문장 이하로 작성하세요.
- 설명 없이 결과 텍스트만 출력하세요.
```

**user:** `문장1: {existingTopic}\n문장2: {newTopic}`

### 2. `useSubmitHandler.ts` 병합 분기 추가

step6의 `placeSubtree` 결과에서 `shouldMerge: true`이면:
```
1. mergeNodes(existingTopic, subtree.topic, lightProvider) → mergedTopic
2. 기존 노드의 topic을 mergedTopic으로 교체 (pending 상태로)
3. 서브트리의 children은 기존 노드의 children에 추가 (pending 상태)
4. 서브트리 루트는 별도로 붙이지 않음 (기존 노드에 흡수)
```

### 3. `src/store/mindmapSlice.ts` 액션 추가

```typescript
// 기존 노드를 병합 결과로 교체 (pending 상태로)
mergeNode(state, action: PayloadAction<{
    targetNodeId: string;
    mergedTopic: string;
    additionalChildren: SubtreeNode[];
}>)
```

병합된 노드는 `pending: true` 상태로 유지 — 확정 전까지 amber 테두리.

### 4. 병합된 노드의 임베딩 업데이트

병합 후 새 topic으로 임베딩 재생성:
```
embedText(mergedTopic, settings) → saveEmbedding(targetNodeId, newVector)
```

## Acceptance Criteria

```bash
cd projects/llm-mindmap
npm run build   # 빌드 오류 없음
npm test        # 기존 + 신규 테스트 통과
```

`src/lib/mindmap/__tests__/nodeMerger.test.ts` 작성 및 통과:
- LLM mock → `mergeNodes` 반환값 검증
- 빈 topic 입력 처리

브라우저 수동 확인:
- [ ] 기존 노드와 매우 유사한 텍스트 입력 → 병합 발생
- [ ] 병합된 노드가 amber 테두리로 표시됨
- [ ] 확정 시 병합 노드 스타일 정상화
- [ ] 다시하기 시 병합 취소, Strong LLM으로 재시도

## 금지사항

- 병합 임계값(`similarityMergeThreshold`)을 하드코딩하지 마라 — 항상 `settings`에서 읽는다
- 병합 시 기존 노드의 children 외 다른 속성(id 등) 변경 금지

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/8-incremental-vector-mindmap/index.json`의 step9 status를 `completed`로 업데이트한다.
4. `phases/8-incremental-vector-mindmap/step9-output.json` handoff를 작성한다.
