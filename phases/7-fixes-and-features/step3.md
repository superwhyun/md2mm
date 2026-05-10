# Step 3: streaming-mindmap

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md`
- `api/llm-proxy.ts`
- `src/lib/llm/client.ts`
- `src/store/synthesisSlice.ts`
- `src/components/mindmap/MindMapCanvas.tsx`
- `src/store/mindmapSlice.ts`
- `phases/7-fixes-and-features/step2-output.json`

## 작업

Synthesize 시 LLM 응답이 스트리밍되면서 오른쪽 마인드맵이 실시간으로 점진적으로 그려지도록 구현한다.

### 아키텍처 개요

```
LLM API (SSE)
  → Vercel Edge proxy (스트림 통과)
  → 브라우저 fetch ReadableStream
  → 텍스트 청크 누적
  → 청크마다 파싱 시도
  → 파싱 성공한 노드부터 마인드맵에 추가
```

### 1. Vercel proxy를 Edge Function으로 전환 (`api/llm-proxy.ts`)

일반 Serverless Function은 응답을 버퍼링한다.
스트리밍을 통과시키려면 **Edge Runtime**으로 전환해야 한다.

```typescript
// 파일 상단에 추가
export const config = { runtime: 'edge' }
```

스트리밍 모드 처리:
- 요청 body에 `stream: true`가 있으면 LLM API에도 `stream: true`로 포워딩
- LLM API의 SSE 응답을 그대로 클라이언트에 `TransformStream`으로 통과
- 각 SSE chunk에서 content 텍스트만 추출해 plain text stream으로 내보냄

```typescript
// 스트리밍 응답 형식: text/event-stream
// 각 이벤트: data: {chunk 텍스트}\n\n
// 스트림 종료: data: [DONE]\n\n
```

provider별 SSE 파싱:
- **anthropic**: `event: content_block_delta` → `delta.text`
- **openai/grok/compatible**: `data: {...}` → `choices[0].delta.content`

### 2. 스트리밍 클라이언트 (`src/lib/llm/client.ts`)

기존 `callLLM` (non-streaming) 유지, 스트리밍 버전 추가:

```typescript
export async function* streamLLM(
  options: CallOptions
): AsyncGenerator<string, void, unknown>
// 각 yield: 텍스트 청크 (단어 또는 토큰 단위)
// 완료: generator 종료
// 오류: LLMError throw
```

내부 구현:
```typescript
const response = await fetch('/api/llm-proxy', {
  method: 'POST',
  body: JSON.stringify({ ...payload, stream: true }),
  signal: options.signal,
})
const reader = response.body!.getReader()
const decoder = new TextDecoder()

while (true) {
  const { done, value } = await reader.read()
  if (done) break
  const text = decoder.decode(value)
  // "data: [DONE]" 감지 → break
  // "data: {chunk}" → chunk 파싱 후 yield
}
```

### 3. 점진적 JSON 파싱 전략 (`src/lib/llm/streamParser.ts`)

LLM이 JSON을 토큰 단위로 출력하므로 완성된 JSON을 기다리되,
중간에 완성된 노드 단위를 감지해 먼저 렌더링한다.

```typescript
export class StreamingMindMapParser {
  private buffer = ''

  feed(chunk: string): MindMapNode | null {
    this.buffer += chunk
    // 전체 JSON 파싱 시도
    // 성공 → 완성된 MindMapNode 반환
    // 실패 → null 반환 (계속 누적)
  }

  // 부분 트리 추출 전략:
  // buffer에서 닫힌 노드 객체 ({...}) 를 정규식으로 탐지
  // 유효한 subtree이면 조기 반환 가능 (선택적 구현)

  getBuffer(): string {
    return this.buffer
  }
}
```

**실용적 구현 전략** (복잡도 균형):
1. 청크 누적 중 매 청크마다 전체 JSON 파싱 시도
2. 파싱 성공 시 즉시 마인드맵 렌더링 (보통 응답 후반부에 성공)
3. 파싱 실패 중에는 "스트리밍 중..." 애니메이션 + 누적 텍스트 프리뷰 표시
4. 스트림 완료 후 마지막으로 한 번 더 파싱 시도 (fallback)

### 4. synthesisSlice 확장 (`src/store/synthesisSlice.ts`)

```typescript
// 상태 추가
streamingText: string        // 누적된 raw 텍스트 (실시간 표시용)
isStreaming: boolean          // 스트리밍 진행 중 여부

// startSynthesis 로직 분기
// settings에 streaming 옵션이 있으면 streamLLM 사용
// 기본값: streaming 활성화
```

### 5. 스트리밍 UI (`src/components/mindmap/StreamingOverlay.tsx`)

마인드맵 캔버스 위에 오버레이로 표시 (스트리밍 중에만):

```
┌─────────────────────────────────────────┐
│  ✦ 마인드맵을 생성하는 중...             │
│                                         │
│  ┌──────────────────────────────────┐   │
│  │ {"root":{"id":"root","topic":"AI │   │  ← 누적 텍스트 실시간 표시
│  │ 트렌드","children":[{"id":"n1".. │   │    (마지막 100자만 표시)
│  └──────────────────────────────────┘   │
│                                         │
│  [취소]                                 │
└─────────────────────────────────────────┘
```

- 스트리밍 중: overlay 표시, 배경 blur
- 파싱 성공 시: overlay 사라지고 마인드맵 표시 (애니메이션)
- `isStreaming === false` 시: overlay 숨김

### 6. 마인드맵 점진적 렌더링

스트리밍 중 파싱 성공한 시점:
```typescript
// synthesisSlice에서 감지
if (parsed) {
  mindmapSlice.setMindMap(parsed)  // 마인드맵 즉시 렌더링
  // overlay는 0.3s 후 fade out
}
```

스트림 완료 후에도 파싱 실패 시:
- `ParseErrorFallback` UI 표시 (기존 Phase 2 step2 구현)

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] Synthesize 클릭 → 오른쪽 패널에 스트리밍 overlay 표시
- [ ] 누적 텍스트가 실시간으로 업데이트됨
- [ ] JSON 파싱 성공 시 overlay fade out + 마인드맵 렌더링
- [ ] 스트리밍 중 취소 → 중단, idle 상태 복귀
- [ ] 네트워크 느린 환경에서도 부분 텍스트 보이며 진행
- [ ] 스트리밍 완료 후 파싱 실패 → ParseErrorFallback 표시
- [ ] Grok, Claude, OpenAI 모두 스트리밍 동작 (실제 API key로 확인)

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 확인
3. `phases/7-fixes-and-features/index.json`의 step3 status를 `completed`로 업데이트
4. `phases/7-fixes-and-features/step3-output.json` handoff 작성
5. `phases/index.json`의 Phase 7 status를 `completed`로 업데이트
6. `git tag llm-mindmap-phase7-done`

## 금지사항

- 기존 non-streaming `callLLM`을 제거하지 마라 — 스트리밍 미지원 환경 fallback으로 유지
- Edge Runtime 전환 후 기존 proxy 기능(auth/rate_limit 에러 처리)이 깨지지 않는지 반드시 확인
- 스트리밍 중 누적 텍스트를 localStorage에 저장하지 마라 — 메모리만 사용
- `TransformStream` 미지원 환경(구형 브라우저)에 대한 예외 처리 추가
