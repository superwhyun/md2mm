# Step 1: api-tests

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md` (proxy 요청/응답 형식)
- `api/llm-proxy.ts`
- `phases/5-testing/step0-output.json`

## 작업

`/api/llm-proxy` 엔드포인트를 두 가지 방법으로 테스트한다.

### 방법 A: curl 스크립트 (`tests/api/test-proxy.sh`)

`vercel dev`로 로컬 서버를 띄운 상태에서 실행하는 수동 검증 스크립트.

```bash
#!/bin/bash
BASE="http://localhost:3000/api/llm-proxy"

echo "=== 1. 잘못된 API Key → auth 에러 ==="
curl -s -X POST $BASE \
  -H "Content-Type: application/json" \
  -d '{"provider":"anthropic","apiKey":"invalid-key","model":"claude-haiku-4-5-20251001","messages":[{"role":"user","content":"hi"}]}' \
  | jq '.code'
# 기대값: "auth"

echo "=== 2. provider 필드 없음 → 400 에러 ==="
curl -s -X POST $BASE \
  -H "Content-Type: application/json" \
  -d '{"apiKey":"test","model":"test","messages":[]}' \
  | jq '.'

echo "=== 3. messages 빈 배열 → 서버 에러 또는 빈 응답 ==="
curl -s -X POST $BASE \
  -H "Content-Type: application/json" \
  -d '{"provider":"openai","apiKey":"invalid","model":"gpt-4o","messages":[]}' \
  | jq '.'

echo "=== 4. compatible provider + baseUrl ==="
curl -s -X POST $BASE \
  -H "Content-Type: application/json" \
  -d '{"provider":"compatible","apiKey":"test","model":"test","baseUrl":"http://localhost:9999","messages":[{"role":"user","content":"hi"}]}' \
  | jq '.code'
# 기대값: "network" (연결 불가)

echo "=== 5. Content-Type 없이 요청 → 에러 ==="
curl -s -X POST $BASE \
  -d '{"provider":"anthropic","apiKey":"test","model":"test","messages":[]}' \
  | jq '.'

echo "=== 6. GET 요청 → 405 또는 에러 ==="
curl -s -X GET $BASE | jq '.'
```

### 방법 B: supertest 자동화 (`tests/api/proxy.test.ts`)

Vitest + supertest로 실제 HTTP 요청 없이 핸들러 로직을 테스트한다.

```typescript
// api/llm-proxy.ts의 핸들러 함수를 직접 import해서 테스트
// 외부 fetch는 vi.mock으로 모킹

describe('/api/llm-proxy', () => {
  // 요청 유효성 검사
  it('provider 필드가 없으면 400을 반환한다')
  it('apiKey 필드가 없으면 400을 반환한다')
  it('messages 필드가 없으면 400을 반환한다')
  it('provider=compatible이고 baseUrl이 없으면 400을 반환한다')
  it('GET 요청은 405를 반환한다')

  // anthropic provider
  it('anthropic provider는 api.anthropic.com으로 포워딩한다')
  it('anthropic 401 응답은 code: auth로 변환된다')
  it('anthropic 429 응답은 code: rate_limit으로 변환된다')
  it('anthropic 500 응답은 code: server로 변환된다')
  it('anthropic 정상 응답은 { content: string }을 반환한다')

  // openai provider
  it('openai provider는 api.openai.com으로 포워딩한다')
  it('openai 401 응답은 code: auth로 변환된다')
  it('openai 429 응답은 code: rate_limit으로 변환된다')
  it('openai 정상 응답은 { content: string }을 반환한다')

  // compatible provider
  it('compatible provider는 baseUrl + /chat/completions으로 포워딩한다')
  it('네트워크 연결 실패는 code: network로 변환된다')

  // 공통
  it('응답 body에 API Key가 포함되지 않는다')
  it('타임아웃은 code: timeout으로 변환된다')
})
```

### 설치

```bash
npm install -D supertest @types/supertest
```

## Acceptance Criteria

```bash
# 자동화 테스트
npm run test          # proxy.test.ts 포함 전체 PASS

# 수동 검증 (vercel dev 실행 후)
bash tests/api/test-proxy.sh
```

- [ ] `proxy.test.ts`의 모든 케이스 PASS
- [ ] curl 스크립트 실행 시 각 케이스 기대값과 일치
- [ ] 응답에 API Key가 노출되지 않음 확인
- [ ] rate_limit 응답에 `retryAfter` 필드 포함 확인

## 검증 절차

1. `npm run test` 실행 → 전체 PASS 확인
2. `vercel dev` 띄운 후 `bash tests/api/test-proxy.sh` 실행
3. `phases/5-testing/index.json`의 step1 status를 `completed`로 업데이트
4. `phases/5-testing/step1-output.json` handoff 작성
5. `phases/index.json`의 Phase 5 status를 `completed`로 업데이트
6. `git tag llm-mindmap-phase5-done`

## 금지사항

- 실제 LLM API Key를 테스트 코드에 하드코딩하지 마라
- 외부 API를 실제로 호출하는 테스트를 자동화 테스트에 포함하지 마라 — 반드시 mock 사용
- curl 스크립트를 CI에 포함하지 마라 (수동 검증용)
