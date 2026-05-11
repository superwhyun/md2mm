# Step 2: embedding-service

## 읽어야 할 파일

- `AGENTS.md`
- `docs/HARNESS.md`
- `src/types/index.ts`
- `src/store/providerSlice.ts`
- `src/lib/llm/client.ts`
- `src/lib/db.ts` (step1 결과)
- `phases/8-incremental-vector-mindmap/step1-output.json`
- `phases/8-incremental-vector-mindmap/index.json`

## 배경

노드 유사도 계산을 위해 텍스트를 벡터로 변환하는 서비스가 필요하다.

| 모드 | 방법 | 조건 |
|---|---|---|
| `openai` | OpenAI Embeddings API (`text-embedding-3-small`) | embeddingApiKey 있을 때 |
| `local` | `@xenova/transformers` (`all-MiniLM-L6-v2`, WASM) | API key 없을 때 fallback |
| `auto` | openai 우선, 실패 시 local fallback | 기본값 |

## 작업

### 1. `@xenova/transformers` 패키지 설치

```bash
npm install @xenova/transformers
```

### 2. `src/lib/embedding/embeddingService.ts` 신규 생성

```typescript
// 단일 텍스트 임베딩
export async function embedText(
    text: string,
    settings: AppSettings
): Promise<number[]>

// 배치 임베딩 (API 콜 최소화)
export async function embedBatch(
    texts: string[],
    settings: AppSettings
): Promise<number[][]>

// 코사인 유사도 (-1 ~ 1)
export function cosineSimilarity(a: number[], b: number[]): number

// 가장 유사한 노드 찾기
export function findMostSimilar(
    query: number[],
    candidates: Map<string, number[]>
): { nodeId: string; similarity: number } | null
```

**OpenAI 임베딩 API 호출 형식:**

```
POST https://api.openai.com/v1/embeddings
Authorization: Bearer {embeddingApiKey}
{ "input": ["텍스트1", "텍스트2"], "model": "text-embedding-3-small" }
```

**Local 모드:**
- `@xenova/transformers`의 `pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2')` 사용
- 첫 호출 시 모델 로드 (이후 캐시됨)
- mean pooling 후 normalize

**`findMostSimilar`:**
- candidates 맵을 순회하며 query와 코사인 유사도 계산
- 가장 높은 유사도의 nodeId 반환
- candidates가 비어있으면 null 반환

### 3. 에러 처리

- OpenAI API 실패 시: `embeddingMode === 'auto'`면 local로 fallback, `'openai'`면 에러 throw
- local 모델 로드 실패 시: 에러 throw

## Acceptance Criteria

```bash
cd projects/llm-mindmap
npm run build   # 빌드 오류 없음
npm test        # 기존 + 신규 테스트 통과
```

`src/lib/embedding/__tests__/embeddingService.test.ts` 작성 및 통과:
- `cosineSimilarity([1,0,0], [1,0,0])` → `1`
- `cosineSimilarity([1,0,0], [0,1,0])` → `0`
- `cosineSimilarity([1,0,0], [-1,0,0])` → `-1`
- `findMostSimilar` — 가장 유사한 nodeId 반환 검증
- `findMostSimilar` — 빈 candidates에서 null 반환

> OpenAI API 콜은 테스트에서 mock 처리한다.
> local 모델 로드는 테스트에서 mock 처리한다.

## 금지사항

- db.ts와의 연동은 이 step에서 하지 마라 (step4에서 통합)
- 실제 API 콜 발생하는 테스트 작성 금지

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/8-incremental-vector-mindmap/index.json`의 step2 status를 `completed`로 업데이트한다.
4. `phases/8-incremental-vector-mindmap/step2-output.json` handoff를 작성한다.
