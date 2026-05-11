# Step 0: model-settings

## 읽어야 할 파일

- `AGENTS.md`
- `docs/HARNESS.md`
- `src/types/index.ts`
- `src/store/providerSlice.ts`
- `src/lib/storage.ts`
- `src/components/settings/SettingsModal.tsx`
- `src/components/settings/ProviderForm.tsx`
- `phases/8-incremental-vector-mindmap/index.json`

## 배경

기존 앱은 LLM provider를 하나만 사용했다.
새 설계에서는 3가지 모델을 독립적으로 관리해야 한다.

| 역할 | 용도 |
|---|---|
| Strong LLM | 초기 마인드맵 전체 JSON 생성 |
| Light LLM | 추가 입력 서브트리 JSON 생성, 노드 병합 |
| Embedding | 노드 벡터 생성 (OpenAI 우선, local fallback) |

## 작업

### 1. `src/types/index.ts` 타입 추가

`AppSettings`에 아래 필드를 추가한다.

```typescript
strongModelId: string | null;       // providers 목록에서 선택
lightModelId: string | null;        // providers 목록에서 선택
embeddingMode: 'auto' | 'openai' | 'local';
embeddingApiKey: string;            // OpenAI embedding 전용 key
embeddingModel: string;             // 기본값: 'text-embedding-3-small'
similarityMergeThreshold: number;   // 기본값: 0.88 (이 이상이면 병합)
similarityAttachThreshold: number;  // 기본값: 0.60 (이 이하면 새 루트 가지)
```

기존 `SynthesisLanguage`, `SynthesisDepth` 타입은 이 step에서 **제거하지 않는다** (step3에서 처리).

### 2. `src/store/providerSlice.ts` 기본값 업데이트

`defaultSettings`에 새 필드 기본값을 추가한다.

```typescript
strongModelId: null,
lightModelId: null,
embeddingMode: 'auto',
embeddingApiKey: '',
embeddingModel: 'text-embedding-3-small',
similarityMergeThreshold: 0.88,
similarityAttachThreshold: 0.60,
```

### 3. `src/components/settings/SettingsModal.tsx` UI 추가

기존 설정 섹션 아래에 새 섹션 3개를 추가한다.

**Strong LLM 섹션**
- 레이블: "초기 마인드맵 생성 모델"
- providers 목록에서 선택하는 `<select>`
- 선택된 provider가 없으면 "기본 모델 사용" 표시

**Light LLM 섹션**
- 레이블: "추가 입력 / 병합 모델"
- providers 목록에서 선택하는 `<select>`
- 선택된 provider가 없으면 "기본 모델 사용" 표시

**Embedding 섹션**
- 레이블: "임베딩 설정"
- `embeddingMode` 선택 (`auto` / `openai` / `local`)
- `embeddingApiKey` 입력 필드 (type=password, `embeddingMode === 'local'`이면 비활성화)
- `embeddingModel` 입력 필드 (기본값 고정 표시, 수정 가능)
- `similarityMergeThreshold` 슬라이더 또는 숫자 입력 (0.0 ~ 1.0)
- `similarityAttachThreshold` 슬라이더 또는 숫자 입력 (0.0 ~ 1.0)

## Acceptance Criteria

```bash
cd projects/llm-mindmap
npm run build   # 빌드 오류 없음
npm test        # 기존 테스트 통과
```

브라우저 수동 확인:
- [ ] 설정 모달에 Strong LLM / Light LLM / Embedding 섹션이 표시됨
- [ ] Strong / Light LLM을 기존 provider 목록에서 선택 가능
- [ ] Embedding API key 입력 및 저장됨
- [ ] 새로고침 후 설정값이 유지됨

## 금지사항

- 기존 provider 관련 코드를 수정하거나 제거하지 마라
- synthesis 관련 코드는 이 step에서 건드리지 마라 (step3에서 처리)
- `SynthesisLanguage`, `SynthesisDepth` 타입 제거 금지

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/8-incremental-vector-mindmap/index.json`의 step0 status를 `completed`로 업데이트한다.
4. `phases/8-incremental-vector-mindmap/step0-output.json` handoff를 작성한다.
