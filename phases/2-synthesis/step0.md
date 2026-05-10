# Step 0: llm-client

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md` (Vercel proxy 계약, LLMProvider 타입)
- `api/llm-proxy.ts` (proxy 인터페이스 재확인)
- `src/types/index.ts`

## 작업

Vercel proxy를 경유하는 LLM 클라이언트를 구현한다.
UI 없음. 순수 비즈니스 로직.

### 1. 에러 타입 정의 (`src/lib/llm/errors.ts`)

```typescript
export class LLMError extends Error {
  constructor(
    message: string,
    public code: 'auth' | 'rate_limit' | 'timeout' | 'parse' | 'network' | 'server',
    public retryAfter?: number   // rate_limit 시 초 단위
  ) { super(message) }
}
```

### 2. LLM 클라이언트 (`src/lib/llm/client.ts`)

```typescript
type CallOptions = {
  provider: LLMProvider
  messages: { role: 'user' | 'system'; content: string }[]
  maxTokens?: number
  timeoutMs?: number   // 기본값 30_000
  signal?: AbortSignal
}

export async function callLLM(options: CallOptions): Promise<string>
// 성공: LLM 응답 텍스트 반환
// 실패: LLMError throw
```

내부 동작:
1. `/api/llm-proxy`에 POST
2. `timeoutMs` 후 자동 abort (`AbortController`)
3. 외부에서 `signal`을 넘기면 그 signal도 같이 감시 (사용자 취소용)
4. 응답 `code` 필드로 LLMError 생성:
   - `auth` → "API Key가 올바르지 않습니다."
   - `rate_limit` → "요청 한도를 초과했습니다. {N}초 후 재시도하세요." (retryAfter 포함)
   - `timeout` → "응답 시간이 초과되었습니다. (30초)"
   - `server` → "LLM 서버 오류가 발생했습니다."
   - 네트워크 실패 → `network` 코드

### 3. 합성 프롬프트 빌더 (`src/lib/llm/prompt.ts`)

```typescript
export function buildSynthesisPrompt(
  inputs: LLMInput[],
  language: AppSettings['synthesisLanguage'],
  depth: AppSettings['synthesisDepth']
): { system: string; user: string }
```

- `DESIGN_SPEC.md`의 시스템 프롬프트 템플릿에 `{{language}}`, `{{depth}}`, `{{inputs}}` 치환
- `inputs`는 번호 붙여 나열: `[입력 1]\n{content}\n\n[입력 2]\n{content}...`
- `language === 'auto'` → "입력 텍스트와 동일한 언어로 출력"으로 치환

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

수동 확인 (브라우저 콘솔에서):
```javascript
// 실제 API Key가 있을 때
import { callLLM } from './src/lib/llm/client'
// 잘못된 key → LLMError { code: 'auth' } throw 확인
```

- [ ] 잘못된 API Key → `LLMError` code: `'auth'`
- [ ] 30초 타임아웃 → `LLMError` code: `'timeout'`
- [ ] `buildSynthesisPrompt` 결과에 inputs 내용 포함 확인

## 검증 절차

1. `npm run build` 성공
2. 콘솔에서 에러 타입 확인
3. `phases/2-synthesis/index.json`의 step0 status를 `completed`로 업데이트
4. `phases/2-synthesis/step0-output.json` handoff 작성

## 금지사항

- 브라우저에서 LLM API를 직접 호출하지 마라 (반드시 `/api/llm-proxy` 경유)
- API Key를 로그에 출력하지 마라
- 재시도 로직을 여기서 구현하지 마라 (step1에서)
