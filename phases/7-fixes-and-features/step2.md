# Step 2: grok-provider

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md` (LLMProvider 타입)
- `src/types/index.ts`
- `src/store/providerSlice.ts`
- `src/components/settings/ProviderForm.tsx`
- `api/llm-proxy.ts`
- `phases/7-fixes-and-features/step1-output.json`

## 작업

### Grok API 스펙 (xAI)

Grok은 OpenAI 호환 API를 사용한다.

```
Base URL: https://api.x.ai/v1
Endpoint: POST /chat/completions
Auth: Authorization: Bearer {apiKey}
```

요청 형식은 OpenAI `chat/completions`와 동일하나, reasoning 옵션이 추가된다:

```json
{
  "model": "grok-3-mini",
  "messages": [...],
  "reasoning_effort": "low" | "high"
}
```

현재 주요 모델:
- `grok-3` — 일반 모델
- `grok-3-mini` — 경량, reasoning 지원
- `grok-3-mini-fast` — 빠른 reasoning

### 1. 타입 확장 (`src/types/index.ts`)

```typescript
type LLMProvider = {
  id: string
  name: string
  type: 'anthropic' | 'openai' | 'compatible' | 'grok'  // 'grok' 추가
  apiKey: string
  model: string
  baseUrl?: string
  // reasoning 옵션 추가
  reasoningEffort?: 'low' | 'high'   // grok, anthropic extended thinking 등에서 사용
}
```

### 2. Vercel proxy 확장 (`api/llm-proxy.ts`)

`provider === 'grok'` 처리 추가:
```typescript
// grok은 OpenAI 호환이므로 baseUrl만 다름
// https://api.x.ai/v1/chat/completions 로 포워딩
// reasoningEffort가 있으면 요청 body에 reasoning_effort 필드 추가
```

### 3. ProviderForm 확장 (`src/components/settings/ProviderForm.tsx`)

**타입 드롭다운에 Grok 추가**:
```
anthropic / openai / grok / compatible
```

**Grok 선택 시**:
- Base URL 필드 숨김 (자동으로 `https://api.x.ai/v1` 사용)
- 모델 필드 placeholder: `grok-3-mini`
- Reasoning 옵션 표시:

```
Reasoning  ○ 사용 안 함  ○ Low  ○ High
```

**Anthropic/compatible 선택 시에도 Reasoning 옵션 표시** (미래 확장성):
- anthropic: `extended_thinking` 파라미터로 매핑 (지금은 UI만, 실제 연결은 선택)
- compatible: reasoning_effort 필드로 전달

**OpenAI 선택 시**: Reasoning 옵션 숨김

### 4. providerSlice 확장

기존 `LLMProvider` 타입에 `reasoningEffort` 추가에 따른 store/persist 호환성 확인:
- 기존 저장된 provider 데이터에 `reasoningEffort` 없어도 오류 없이 동작해야 함 (`undefined` 허용)

### 5. llm-client 확장 (`src/lib/llm/client.ts`)

`callLLM` 함수에서 `provider.reasoningEffort`가 있으면 proxy 요청 body에 포함:
```typescript
body: {
  ...existingBody,
  ...(provider.reasoningEffort && { reasoningEffort: provider.reasoningEffort })
}
```

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] Settings → Provider 추가 → 타입 드롭다운에 "Grok" 표시
- [ ] Grok 선택 시 Base URL 필드 숨겨짐
- [ ] Reasoning 옵션 라디오 버튼 표시 (사용 안 함 / Low / High)
- [ ] Reasoning 설정 저장 → 새로고침 후 유지
- [ ] 기존 anthropic/openai provider가 오류 없이 정상 동작
- [ ] Grok API Key + 모델 입력 후 Synthesize → proxy가 `api.x.ai/v1`으로 요청

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 확인
3. `phases/7-fixes-and-features/index.json`의 step2 status를 `completed`로 업데이트
4. `phases/7-fixes-and-features/step2-output.json` handoff 작성
5. `phases/index.json`의 Phase 7 status를 `completed`로 업데이트
6. `git tag llm-mindmap-phase7-done`

## 금지사항

- Grok API를 브라우저에서 직접 호출하지 마라 — 반드시 `/api/llm-proxy` 경유
- anthropic extended thinking 실제 연결은 이 step 범위 밖 — UI만 추가
- 기존 provider 타입의 저장된 데이터가 깨지지 않도록 하위 호환성 유지
