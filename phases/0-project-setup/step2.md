# Step 2: infra-foundation

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `phases/0-project-setup/step1-output.json`

## 작업

비즈니스 로직이 의존할 인프라 레이어를 구축한다. 4가지를 만든다.

### 1. Vercel API Proxy (`api/llm-proxy.ts`)

브라우저에서 직접 Claude/OpenAI API를 호출하면 CORS로 차단된다.
Vercel serverless function이 중간에서 프록시 역할을 한다.

```typescript
// api/llm-proxy.ts
// 요청 형식:
// POST /api/llm-proxy
// Body: {
//   provider: 'anthropic' | 'openai' | 'compatible',
//   baseUrl?: string,      // compatible 타입일 때 사용
//   apiKey: string,
//   model: string,
//   messages: { role: 'user' | 'assistant' | 'system', content: string }[],
//   max_tokens?: number
// }
//
// 응답 형식:
// { content: string }   — 성공
// { error: string, code: 'auth' | 'rate_limit' | 'timeout' | 'server' }  — 실패
```

- `provider === 'anthropic'` → `https://api.anthropic.com/v1/messages` 로 포워딩
- `provider === 'openai'` → `https://api.openai.com/v1/chat/completions` 로 포워딩
- `provider === 'compatible'` → `baseUrl` + `/chat/completions` 로 포워딩
- API Key는 요청 body에서 받아 Authorization 헤더에 주입 (서버에 저장 안 함)
- 응답은 content 텍스트만 추출해서 반환
- HTTP 401/403 → code: `'auth'`, 429 → code: `'rate_limit'`, 타임아웃 → code: `'timeout'`

### 2. Toast 시스템 (`src/lib/toast.ts`)

`react-hot-toast`를 래핑한 헬퍼:

```typescript
export const toast = {
  success: (msg: string) => ...,
  error: (msg: string) => ...,
  info: (msg: string) => ...,
  loading: (msg: string) => ...,   // returns toast id
  dismiss: (id: string) => ...,
}
```

`src/App.tsx`에 `<Toaster />` 추가 (position: top-right).

### 3. React ErrorBoundary (`src/components/ui/ErrorBoundary.tsx`)

```typescript
// Class component
// fallback UI: "앱에 오류가 발생했습니다. 새로고침 해주세요." + 새로고침 버튼
// props: children, fallback?(optional custom fallback)
```

`src/App.tsx`에서 전체 앱을 감싼다.

### 4. localStorage 유틸 (`src/lib/storage.ts`)

```typescript
// JSON.parse 실패 시 기본값 반환 (앱 크래시 방지)
export function storageGet<T>(key: string, defaultValue: T): T
export function storageSet<T>(key: string, value: T): void
export function storageRemove(key: string): void

// 저장 키 상수 (다른 모듈에서 직접 문자열 사용 금지)
export const STORAGE_KEYS = {
  INPUTS: 'llm-mindmap:inputs',
  PROVIDERS: 'llm-mindmap:providers',
  SETTINGS: 'llm-mindmap:settings',
  MINDMAP: 'llm-mindmap:mindmap',
} as const
```

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

수동 확인:
- [ ] `curl -X POST http://localhost:3000/api/llm-proxy -H "Content-Type: application/json" -d '{"provider":"openai","apiKey":"invalid","model":"gpt-4o","messages":[{"role":"user","content":"hi"}]}'` → `{"error":"...","code":"auth"}` 형태 응답
- [ ] 브라우저 콘솔에서 `storageGet('nonexistent', 'default')` → `'default'` 반환
- [ ] 앱 어딘가에서 `throw new Error('test')` 시 ErrorBoundary fallback UI 표시

## 검증 절차

1. `npm run build` 성공
2. Vercel dev 환경(`npx vercel dev`) 또는 로컬에서 proxy 응답 확인
3. `phases/0-project-setup/index.json`의 step2 status를 `completed`로 업데이트
4. `phases/0-project-setup/step2-output.json` handoff 작성

## 금지사항

- API Key를 서버 환경변수에 저장하지 마라 — 요청마다 클라이언트에서 받아야 함
- localStorage 직접 접근 금지 — 반드시 `storageGet`/`storageSet` 사용
- Toast를 직접 `react-hot-toast`에서 import 금지 — 래퍼(`src/lib/toast.ts`) 통해서만
