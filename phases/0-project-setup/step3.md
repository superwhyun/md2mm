# Step 3: design-spec

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `phases/0-project-setup/step2-output.json`
- `src/lib/storage.ts` (STORAGE_KEYS 확인)
- `api/llm-proxy.ts` (proxy 인터페이스 확인)

## 작업

코드를 작성하기 전에 확정해야 할 설계를 `docs/DESIGN_SPEC.md` 한 파일에 문서화한다.
이후 모든 step은 이 파일을 참조한다.

### 문서에 포함해야 할 항목

#### 1. 핵심 TypeScript 타입

```typescript
// 아래를 모두 정의하고 src/types/index.ts에 위치시킬 것

type LLMProvider = {
  id: string          // uuid
  name: string        // 사용자 표시명
  type: 'anthropic' | 'openai' | 'compatible'
  apiKey: string
  model: string
  baseUrl?: string    // compatible 타입일 때만
}

type LLMInput = {
  id: string
  label: string       // "입력 1", "입력 2" 또는 사용자 편집값
  content: string
  createdAt: number   // Date.now()
  collapsed: boolean  // 미리보기 접힘 상태
}

type Callout = {
  nodeId: string
  text: string
  updatedAt: number
}

type MindMapNode = {
  id: string
  topic: string       // mind-elixir의 노드 텍스트 필드명
  children?: MindMapNode[]
}

type MindMapData = {
  nodeData: MindMapNode   // mind-elixir root node format
  callouts: Record<string, Callout>  // nodeId → Callout
}

type AppSettings = {
  defaultProviderId: string | null
  synthesisLanguage: 'ko' | 'en' | 'auto'
  synthesisDepth: 'shallow' | 'medium' | 'deep'
}
```

#### 2. LLM 합성 JSON 스키마

LLM이 반환해야 하는 정확한 JSON 구조:

```json
{
  "root": {
    "id": "root",
    "topic": "중심 주제",
    "children": [
      {
        "id": "n1",
        "topic": "하위 주제 1",
        "children": [
          { "id": "n1-1", "topic": "세부 항목", "children": [] }
        ]
      }
    ]
  }
}
```

- `id`는 고유 문자열 (LLM이 생성)
- `topic`은 간결한 노드 텍스트 (1~15자 권장)
- `children`은 빈 배열 허용, `undefined` 불허
- 최대 depth: shallow=2, medium=3, deep=4

#### 3. 합성 시스템 프롬프트 템플릿

```
당신은 여러 AI의 답변을 분석해 마인드맵 구조로 정리하는 전문가입니다.

[지시사항]
- 입력된 여러 답변의 핵심 내용을 파악하고, 공통점과 차이점을 분석하세요.
- 결과를 계층적 마인드맵 JSON으로만 출력하세요. 설명 텍스트 없이 JSON만.
- 출력 언어: {{language}}
- 트리 깊이: {{depth}} (shallow=2단계, medium=3단계, deep=4단계)
- 각 노드의 topic은 간결하게 (15자 이내)

[출력 형식]
반드시 아래 JSON 스키마를 따르세요:
{"root":{"id":"root","topic":"중심주제","children":[{"id":"n1","topic":"항목","children":[]}]}}

[입력 답변들]
{{inputs}}
```

#### 4. Zustand Store 구조

```typescript
// src/store/ 아래 slice별로 분리

// inputSlice: LLMInput[] 관리
// providerSlice: LLMProvider[] + AppSettings 관리
// synthesisSlice: 취합 상태 (loading, error, lastResult)
// mindmapSlice: MindMapData + undo/redo 스택 관리

// 각 slice는 localStorage와 동기화 (persist middleware)
```

#### 5. mind-elixir 연동 방식

- `MindMapNode` → mind-elixir `NodeObj` 변환 함수 위치: `src/lib/mindmap/transform.ts`
- mind-elixir 인스턴스는 `useRef`로 관리 (`src/components/mindmap/MindMapCanvas.tsx`)
- callout은 mind-elixir 외부 DOM 레이어로 구현 (mind-elixir가 callout을 지원하지 않으므로)
- 노드 위치 변경 이벤트: `mind.bus.addListener('operation', handler)`

#### 6. Callout 저장 및 렌더링

- `MindMapData.callouts`에 `nodeId → Callout` 맵으로 저장
- 렌더링: mind-elixir 캔버스 위에 절대 위치 overlay div
- 노드 DOM 위치를 `getBoundingClientRect()`로 추적, 노드 우상단에 말풍선 배치
- 드래그/줌 시 `requestAnimationFrame`으로 위치 재계산

#### 7. Markdown export 형식

```markdown
# 중심 주제

## 하위 주제 1
### 세부 항목
> 📝 callout 텍스트 (해당 노드에 callout이 있을 때)

## 하위 주제 2
```

- 계층 = heading level (root=h1, depth1=h2, depth2=h3, depth3+=h4)
- callout은 해당 heading 바로 아래 blockquote로

## Acceptance Criteria

- [ ] `docs/DESIGN_SPEC.md` 파일이 위 7개 항목을 모두 포함
- [ ] `src/types/index.ts` 파일에 모든 타입 정의 작성 완료
- [ ] 타입 파일이 `npm run build`에서 오류 없이 컴파일됨
- [ ] **사용자가 설계 문서를 읽고 승인** (이 step은 사용자 승인 없이 completed 처리 불가)

```bash
npm run build   # 타입 오류 없음
```

## 검증 절차

1. `docs/DESIGN_SPEC.md` 작성
2. `src/types/index.ts` 작성
3. `npm run build` 타입 오류 없음 확인
4. **사용자에게 문서 검토 요청** — 승인받으면 다음 진행
5. `phases/0-project-setup/index.json`의 step3 status를 `completed`로 업데이트
6. `phases/0-project-setup/step3-output.json` handoff 작성

## 금지사항

- 이 step에서 컴포넌트 구현 금지 — 타입과 문서만
- 사용자 승인 없이 step을 completed로 처리하지 마라
- 설계를 임의로 단순화하지 마라 — 불명확한 부분은 사용자에게 물어보라
