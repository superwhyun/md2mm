# Step 1: synthesize-flow

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md`
- `src/lib/llm/client.ts`
- `src/lib/llm/errors.ts`
- `src/store/inputSlice.ts`
- `src/store/providerSlice.ts`
- `phases/2-synthesis/step0-output.json`

## 작업

Synthesize 버튼의 실제 동작을 구현한다. LLM을 호출하고 결과를 상태에 저장한다.
JSON 파싱 및 검증은 step2에서 한다. 이 step은 "호출하고 raw 텍스트 받아오기"까지만.

### 1. Zustand synthesisSlice (`src/store/synthesisSlice.ts`)

```typescript
// 상태
status: 'idle' | 'loading' | 'success' | 'error'
rawResponse: string | null      // LLM이 반환한 원문 텍스트
error: { message: string; code: LLMError['code']; retryAfter?: number } | null
abortController: AbortController | null   // 취소용

// 액션
startSynthesis(): Promise<void>   // 전체 흐름 실행
cancelSynthesis(): void
clearError(): void
```

### 2. startSynthesis 흐름

```
1. status → 'loading', 새 AbortController 생성
2. inputs, selectedProvider, settings 읽기
3. buildSynthesisPrompt(inputs, language, depth) 호출
4. callLLM({ provider, messages, signal: abortController.signal }) 호출
5. 성공 → rawResponse 저장, status → 'success'
6. LLMError(rate_limit) → error 저장 + retryAfter countdown 시작
7. 기타 LLMError → error 저장, status → 'error'
8. AbortError (사용자 취소) → status → 'idle', error 초기화
```

### 3. Rate Limit 카운트다운 훅 (`src/hooks/useRateLimitCountdown.ts`)

```typescript
// synthesisSlice의 retryAfter를 받아 1초마다 감소
// 0이 되면 자동으로 clearError()
// 반환: remainingSeconds: number | null
```

### 4. SynthesisConfig 버튼 연결

`SynthesisConfig.tsx`의 Synthesize 버튼:
- `status === 'loading'` → 버튼 텍스트 "취합 중..." + 스피너, `[취소]` 버튼 표시
- `[취소]` 클릭 → `cancelSynthesis()`
- `status === 'error'`:
  - `code === 'rate_limit'` → "N초 후 재시도 가능" 카운트다운 배너
  - 그 외 → 에러 메시지 배너 + `[재시도]` 버튼 (`clearError` 후 재호출)

### 5. 에러 배너 컴포넌트 (`src/components/ui/ErrorBanner.tsx`)

```
┌──────────────────────────────────────┐
│ ⚠ API Key가 올바르지 않습니다.    [✕] │
│ [재시도]                              │
└──────────────────────────────────────┘
```
- 코드별 아이콘/메시지 분기
- rate_limit 시 `[재시도]` 대신 카운트다운 표시

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] Synthesize 클릭 → 로딩 스피너 + 취소 버튼 표시
- [ ] 취소 클릭 → 로딩 중단, idle 상태 복귀
- [ ] 잘못된 API Key → 에러 배너 "API Key가 올바르지 않습니다"
- [ ] 재시도 클릭 → 다시 호출
- [ ] 성공 시 rawResponse에 텍스트 저장 (콘솔에서 확인)

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 확인
3. `phases/2-synthesis/index.json`의 step1 status를 `completed`로 업데이트
4. `phases/2-synthesis/step1-output.json` handoff 작성

## 금지사항

- JSON 파싱 로직을 이 step에 포함하지 마라 (step2에서)
- 마인드맵 렌더링 트리거 금지 (step2 완료 후 Phase 3에서)
- 재시도 횟수 제한 구현 금지 (UX 저해)
