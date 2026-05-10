# Step 0: unit-tests

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md`
- `src/lib/llm/parseResponse.ts`
- `src/lib/llm/prompt.ts`
- `src/lib/llm/errors.ts`
- `src/lib/mindmap/transform.ts`
- `src/lib/mindmap/traverse.ts`
- `src/lib/export/toMarkdown.ts`
- `src/lib/export/session.ts`
- `src/lib/storage.ts`
- `phases/5-testing/index.json`

## 작업

Vitest로 순수 함수들의 단위 테스트를 작성한다.
테스트 파일 위치: `src/lib/**/__tests__/` 또는 `src/lib/**/*.test.ts`

### 설치

```bash
npm install -D vitest @vitest/coverage-v8
```

`package.json`에 추가:
```json
"scripts": {
  "test": "vitest run",
  "test:watch": "vitest",
  "test:coverage": "vitest run --coverage"
}
```

### 1. parseResponse 테스트 (`src/lib/llm/__tests__/parseResponse.test.ts`)

```typescript
describe('parseMinMapResponse', () => {
  // 정상 케이스
  it('유효한 JSON 문자열을 파싱한다')
  it('```json 코드블록에 감싸인 JSON을 파싱한다')
  it('``` 코드블록(언어 없음)에 감싸인 JSON을 파싱한다')
  it('앞뒤 텍스트가 있어도 JSON 부분만 추출해 파싱한다')
  it('중첩된 children 배열을 올바르게 파싱한다')
  it('children이 빈 배열인 노드를 허용한다')

  // 에러 케이스
  it('완전히 잘못된 텍스트는 LLMError(parse)를 throw한다')
  it('JSON이지만 root 필드가 없으면 LLMError(parse)를 throw한다')
  it('topic이 빈 문자열인 노드는 LLMError(parse)를 throw한다')
  it('children이 undefined인 노드는 LLMError(parse)를 throw한다')
  it('빈 문자열 입력은 LLMError(parse)를 throw한다')
})
```

### 2. buildSynthesisPrompt 테스트 (`src/lib/llm/__tests__/prompt.test.ts`)

```typescript
describe('buildSynthesisPrompt', () => {
  it('inputs가 번호 붙여 나열된다')
  it('language=ko 이면 한국어 지시가 포함된다')
  it('language=en 이면 영어 지시가 포함된다')
  it('language=auto 이면 자동 감지 지시가 포함된다')
  it('depth=shallow 이면 2단계 지시가 포함된다')
  it('depth=medium 이면 3단계 지시가 포함된다')
  it('depth=deep 이면 4단계 지시가 포함된다')
  it('inputs가 비어있어도 크래시 없이 동작한다')
  it('inputs가 여러 개이면 모두 포함된다')
  it('{{language}}, {{depth}}, {{inputs}} 치환 문자열이 남아있지 않다')
})
```

### 3. mindMapToMarkdown 테스트 (`src/lib/export/__tests__/toMarkdown.test.ts`)

```typescript
describe('mindMapToMarkdown', () => {
  it('root 노드가 h1(#)으로 변환된다')
  it('depth 1 노드가 h2(##)으로 변환된다')
  it('depth 2 노드가 h3(###)으로 변환된다')
  it('depth 3 이상 노드가 h4(####)으로 변환된다')
  it('callout이 있는 노드는 heading 바로 아래 > 📝 텍스트로 출력된다')
  it('callout이 없는 노드는 blockquote 없이 출력된다')
  it('children이 없는 노드도 정상 출력된다')
  it('여러 depth가 혼재해도 올바른 heading 레벨로 출력된다')
  it('특수문자가 포함된 topic도 그대로 출력된다')
  it('callouts가 빈 객체이면 blockquote 없이 출력된다')
})
```

### 4. session 직렬화 테스트 (`src/lib/export/__tests__/session.test.ts`)

```typescript
describe('exportSession', () => {
  it('유효한 SessionData JSON 문자열을 반환한다')
  it('version이 "1.0"으로 포함된다')
  it('exportedAt이 현재 timestamp로 포함된다')
  it('mindmap과 inputs가 모두 포함된다')
})

describe('importSession', () => {
  it('유효한 SessionData JSON을 파싱한다')
  it('version이 "1.0"인 데이터를 허용한다')
  it('mindmap 필드가 없으면 Error를 throw한다')
  it('inputs 필드가 없으면 Error를 throw한다')
  it('완전히 잘못된 JSON은 Error를 throw한다')
  it('빈 문자열은 Error를 throw한다')
  it('export → import 왕복 후 동일한 데이터가 복원된다')
})
```

### 5. transform 테스트 (`src/lib/mindmap/__tests__/transform.test.ts`)

```typescript
describe('toMindElixirData', () => {
  it('MindMapNode를 mind-elixir 포맷으로 변환한다')
  it('중첩된 children이 올바르게 변환된다')
  it('빈 children 배열도 처리된다')
})

describe('fromMindElixirData', () => {
  it('mind-elixir 포맷을 MindMapNode로 역변환한다')
  it('toMindElixirData → fromMindElixirData 왕복 후 동일한 데이터가 복원된다')
})
```

### 6. traverseNodes 테스트 (`src/lib/mindmap/__tests__/traverse.test.ts`)

```typescript
describe('traverseNodes', () => {
  it('단일 노드 트리에서 callback이 1번 호출된다')
  it('3개 노드 트리에서 모든 노드에 callback이 호출된다')
  it('깊은 중첩 트리에서 모든 노드를 방문한다')
  it('children이 빈 배열인 노드에서 크래시 없이 동작한다')
  it('callback에서 수집한 topic 목록이 올바른 순서로 반환된다')
})
```

### 7. storage 테스트 (`src/lib/__tests__/storage.test.ts`)

```typescript
// localStorage 모킹 필요 (vitest의 vi.stubGlobal 사용)
describe('storageGet', () => {
  it('존재하는 키의 값을 반환한다')
  it('존재하지 않는 키는 defaultValue를 반환한다')
  it('JSON 파싱 실패 시 defaultValue를 반환한다 (크래시 없음)')
  it('null이 저장된 키는 defaultValue를 반환한다')
})

describe('storageSet', () => {
  it('값을 JSON으로 직렬화해 저장한다')
  it('객체를 저장하고 storageGet으로 복원할 수 있다')
})

describe('storageRemove', () => {
  it('키를 제거한다')
  it('존재하지 않는 키 제거도 에러 없이 동작한다')
})
```

## Acceptance Criteria

```bash
npm run test          # 전체 테스트 통과
npm run test:coverage # 순수 함수 커버리지 80% 이상
```

- [ ] 위 모든 describe/it 케이스가 구현되어 있다
- [ ] `npm run test` 결과 전체 PASS
- [ ] 커버리지 리포트에서 `src/lib/` 80% 이상

## 검증 절차

1. `npm run test` 실행 → 전체 PASS 확인
2. `npm run test:coverage` → `src/lib/` 커버리지 확인
3. `phases/5-testing/index.json`의 step0 status를 `completed`로 업데이트
4. `phases/5-testing/step0-output.json` handoff 작성

## 금지사항

- 구현 코드를 수정해서 테스트를 통과시키지 마라 — 테스트가 실패하면 구현 버그다
- 테스트를 위한 테스트(의미 없는 assertion) 작성 금지
- API 호출 테스트를 이 step에 포함하지 마라 (step1에서)
