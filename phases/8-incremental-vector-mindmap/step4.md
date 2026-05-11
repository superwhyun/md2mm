# Step 4: initial-creation-flow

## 읽어야 할 파일

- `AGENTS.md`
- `docs/HARNESS.md`
- `src/lib/llm/client.ts`
- `src/lib/llm/prompt.ts`
- `src/lib/llm/parseResponse.ts`
- `src/lib/db.ts` (step1 결과)
- `src/lib/embedding/embeddingService.ts` (step2 결과)
- `src/lib/mindmap/traverse.ts`
- `src/store/mindmapSlice.ts`
- `src/store/providerSlice.ts`
- `src/store/inputSlice.ts` (step3 결과)
- `src/components/layout/LeftPanel.tsx` (step3 결과)
- `phases/8-incremental-vector-mindmap/step3-output.json`
- `phases/8-incremental-vector-mindmap/index.json`

## 배경

제출 버튼을 누를 때 동작이 두 가지로 갈린다.

| 조건 | 동작 |
|---|---|
| IndexedDB에 마인드맵 없음 | **생성 모드**: Strong LLM → 전체 JSON → 렌더링 → 임베딩 일괄 저장 |
| IndexedDB에 마인드맵 있음 | **추가 모드**: step5-6에서 구현 (이 step에서는 미구현) |

이 step은 생성 모드와 초기화 버튼만 구현한다.

## 작업

### 1. `src/lib/llm/prompt.ts` 수정

`buildSynthesisPrompt` → `buildCreationPrompt`로 이름 변경.
다중 입력 지원 제거, 단일 텍스트 입력으로 단순화.

```typescript
export function buildCreationPrompt(
    text: string,
    language: 'ko' | 'en' | 'auto'
): { system: string; user: string }
```

### 2. 앱 시작 시 IndexedDB에서 마인드맵 로드

`src/store/mindmapSlice.ts` 또는 `App.tsx`에서:
- 앱 초기화 시 `loadMindmap()`으로 저장된 마인드맵 복원
- 있으면 렌더링, 없으면 빈 상태 유지

### 3. 제출 핸들러 (생성 모드)

`LeftPanel.tsx` 또는 별도 hook `src/hooks/useSubmitHandler.ts`에서:

```
1. IndexedDB 마인드맵 있으면 → 추가 모드로 분기 (이 step에서는 console.log만)
2. 없으면 생성 모드:
   a. Strong LLM으로 전체 마인드맵 JSON 생성 (스트리밍 지원)
   b. 마인드맵 렌더링
   c. IndexedDB에 마인드맵 저장
   d. 모든 노드 텍스트 수집 (traverse 사용)
   e. embedBatch()로 일괄 임베딩 생성
   f. saveEmbeddingsBatch()로 IndexedDB 저장
```

**Strong LLM 선택 로직:**
- `settings.strongModelId`가 있으면 해당 provider 사용
- 없으면 `settings.defaultProviderId` 사용

### 4. 초기화 버튼

위치: `LeftPanel.tsx` 하단 또는 헤더.
클릭 시:
- 확인 다이얼로그 표시 ("새 마인드맵을 시작합니다. 현재 마인드맵이 삭제됩니다.")
- 확인하면 `clearAll()` 호출 → 마인드맵 + 임베딩 모두 삭제
- store 상태 초기화 → 빈 화면으로 복귀

### 5. 버튼 텍스트 동적 변경 (step3 연동)

- IndexedDB 마인드맵 없음 → "마인드맵 생성"
- 있음 → "추가하기"

## Acceptance Criteria

```bash
cd projects/llm-mindmap
npm run build   # 빌드 오류 없음
npm test        # 기존 + 신규 테스트 통과
```

브라우저 수동 확인:
- [ ] 첫 실행 시 빈 화면, 버튼 텍스트 "마인드맵 생성"
- [ ] 텍스트 입력 → 제출 → Strong LLM으로 마인드맵 생성됨
- [ ] 새로고침 후 마인드맵 복원됨
- [ ] 초기화 버튼 → 확인 다이얼로그 → 빈 화면으로 복귀
- [ ] 초기화 후 버튼 텍스트 다시 "마인드맵 생성"

## 금지사항

- 추가 모드 (step5-6) 구현 금지 — 분기 지점에서 `console.log`만
- 기존 스트리밍 렌더링 로직을 깨뜨리지 마라

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/8-incremental-vector-mindmap/index.json`의 step4 status를 `completed`로 업데이트한다.
4. `phases/8-incremental-vector-mindmap/step4-output.json` handoff를 작성한다.
