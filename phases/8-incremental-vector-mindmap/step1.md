# Step 1: storage-layer

## 읽어야 할 파일

- `AGENTS.md`
- `docs/HARNESS.md`
- `src/types/index.ts`
- `src/lib/storage.ts`
- `src/store/mindmapSlice.ts`
- `phases/8-incremental-vector-mindmap/step0-output.json`
- `phases/8-incremental-vector-mindmap/index.json`

## 배경

기존 앱은 localStorage만 사용한다.
새 설계에서는 두 가지 데이터를 IndexedDB에 영속 저장해야 한다.

| 데이터 | 이유 |
|---|---|
| 마인드맵 트리 | 새로고침 후에도 유지, 명시적 초기화 전까지 보존 |
| 노드 임베딩 벡터 | localStorage 5MB 한계 초과 가능, 수백 노드 × 1536차원 벡터 |

## 작업

### 1. `fake-indexeddb` 패키지 설치

```bash
npm install -D fake-indexeddb
```

### 2. `src/lib/db.ts` 신규 생성

IndexedDB 네이티브 API를 Promise로 감싼 저수준 레이어.
외부 라이브러리(idb 등) 사용 금지 — 네이티브 API만 사용한다.

- DB 이름: `llm-mindmap-db`
- DB 버전: `1`
- Object Store: `mindmap` (키: `'current'`), `embeddings` (키: `nodeId`)

**내보낼 함수:**

```typescript
export async function saveMindmap(data: MindMapData): Promise<void>
export async function loadMindmap(): Promise<MindMapData | null>
export async function clearMindmap(): Promise<void>

export async function saveEmbedding(nodeId: string, vector: number[]): Promise<void>
export async function saveEmbeddingsBatch(entries: { nodeId: string; vector: number[] }[]): Promise<void>
export async function loadEmbedding(nodeId: string): Promise<number[] | null>
export async function loadAllEmbeddings(): Promise<Map<string, number[]>>
export async function deleteEmbedding(nodeId: string): Promise<void>
export async function clearEmbeddings(): Promise<void>

export async function clearAll(): Promise<void>
```

### 3. `src/types/index.ts`에 타입 추가

```typescript
export type NodeEmbedding = {
    nodeId: string;
    vector: number[];
};
```

## Acceptance Criteria

```bash
cd projects/llm-mindmap
npm run build   # 빌드 오류 없음
npm test        # 기존 테스트 + 신규 테스트 통과
```

`src/lib/__tests__/db.test.ts` 작성 및 통과:
- `saveMindmap` → `loadMindmap` 왕복 일치
- `saveEmbedding` → `loadEmbedding` 왕복 일치
- `saveEmbeddingsBatch` → `loadAllEmbeddings` 맵 크기 검증
- `clearAll` 후 `loadMindmap` → null, `loadAllEmbeddings` → 빈 맵

## 금지사항

- `src/lib/storage.ts` (localStorage) 수정 금지 — 기존 provider/settings는 유지
- EmbeddingService 구현은 이 step에서 하지 마라 (step2에서)
- store 연결은 이 step에서 하지 마라 (step4에서)

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/8-incremental-vector-mindmap/index.json`의 step1 status를 `completed`로 업데이트한다.
4. `phases/8-incremental-vector-mindmap/step1-output.json` handoff를 작성한다.
