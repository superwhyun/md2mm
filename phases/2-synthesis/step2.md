# Step 2: response-guard

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md` (JSON 스키마, MindMapNode 타입)
- `src/types/index.ts`
- `src/store/synthesisSlice.ts`
- `phases/2-synthesis/step1-output.json`

## 작업

LLM 응답 텍스트를 파싱·검증하고, 마인드맵 데이터로 변환한다.
재취합 덮어쓰기 경고도 이 step에서 구현한다.

### 1. JSON 파서 (`src/lib/llm/parseResponse.ts`)

```typescript
export function parseMinMapResponse(raw: string): MindMapNode
// 실패 시 ParseError throw (code: 'parse')
```

파싱 전략 (순서대로 시도):
1. 원문 그대로 `JSON.parse`
2. ` ```json ... ``` ` 코드블록 추출 후 파싱
3. 원문에서 첫 `{` ~ 마지막 `}` 추출 후 파싱
4. 모두 실패 → `LLMError(code: 'parse')` throw

파싱 성공 후 Zod 스키마 검증:
```typescript
const MindMapNodeSchema: z.ZodType<MindMapNode> = z.object({
  root: z.object({
    id: z.string(),
    topic: z.string().min(1),
    children: z.lazy(() => MindMapNodeSchema.array()).default([])
  })
})
```
검증 실패 → `LLMError(code: 'parse', message: 'LLM이 올바른 형식으로 응답하지 않았습니다.')`

### 2. synthesisSlice 확장

```typescript
// 상태 추가
parsedResult: MindMapNode | null
parseError: string | null   // 파싱 실패 시 원문 표시용

// startSynthesis 흐름 확장
// rawResponse 수신 후:
// → parseMinMapResponse 호출
// → 성공: parsedResult 저장, mindmapSlice.setMindMap 호출 (Phase 3에서 구현)
// → 실패: parseError 저장 (rawResponse는 유지해서 UI에 표시)
```

### 3. 재취합 덮어쓰기 경고

`startSynthesis` 시작 시:
- `mindmapSlice.isDirty === true` (마인드맵이 존재하고 수동 편집 있음) → 경고 다이얼로그
- 다이얼로그: "현재 마인드맵과 수동 편집 내용이 사라집니다. 계속하시겠습니까?"
- `[취소]` → synthesis 중단
- `[계속]` → 진행

`isDirty` 플래그는 Phase 3에서 node-interactions 구현 시 설정한다.
이 step에서는 플래그가 항상 false라고 가정하고 다이얼로그 UI만 구현.

### 4. 파싱 실패 fallback UI (`src/components/synthesis/ParseErrorFallback.tsx`)

```
┌──────────────────────────────────────────┐
│ ⚠ 응답을 마인드맵으로 변환할 수 없습니다  │
│                                          │
│ LLM이 올바른 JSON 형식으로 응답하지       │
│ 않았습니다. 원문을 확인하거나 재시도하세요│
│                                          │
│ [원문 보기 ▼]                            │
│ (접이식: LLM 원문 텍스트 표시)            │
│                                          │
│ [🔄 재시도]                              │
└──────────────────────────────────────────┘
```

오른쪽 패널에 마인드맵 대신 이 컴포넌트 표시.

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] 유효한 JSON 응답 → parsedResult 저장 (콘솔에서 확인)
- [ ] ` ```json...``` ` 감싼 응답 → 파싱 성공
- [ ] 완전히 잘못된 텍스트 → ParseErrorFallback UI 표시
- [ ] 원문 보기 → 접이식으로 LLM 응답 텍스트 표시
- [ ] 재취합 시 더미 isDirty=true 설정 → 경고 다이얼로그 표시

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 확인
3. `phases/2-synthesis/index.json`의 step2 status를 `completed`로 업데이트
4. `phases/2-synthesis/step2-output.json` handoff 작성

## 금지사항

- 파싱 실패 시 앱을 크래시시키지 마라 — 반드시 fallback UI
- Zod 검증을 생략하지 마라 — 스키마 불일치는 런타임 에러로 이어짐
- 마인드맵 렌더링 구현 금지 (Phase 3에서)
