# Step 3: input-simplification

## 읽어야 할 파일

- `AGENTS.md`
- `docs/HARNESS.md`
- `src/components/input-panel/InputList.tsx`
- `src/components/input-panel/InputItem.tsx`
- `src/components/input-panel/PasteArea.tsx`
- `src/components/input-panel/SynthesisConfig.tsx`
- `src/components/layout/LeftPanel.tsx`
- `src/components/layout/AppLayout.tsx`
- `src/store/inputSlice.ts`
- `src/store/synthesisSlice.ts`
- `src/store/index.ts`
- `phases/8-incremental-vector-mindmap/step2-output.json`
- `phases/8-incremental-vector-mindmap/index.json`

## 배경

기존 앱은 여러 입력을 목록으로 관리하고 한번에 합성하는 방식이다.
새 설계는 단일 텍스트 입력 → 첫 입력이면 마인드맵 생성, 이후 입력이면 증분 추가다.

**제거 대상:**
- `InputList.tsx`, `InputItem.tsx` — 다중 입력 목록 컴포넌트
- `SynthesisConfig.tsx` — 합성 설정 UI (언어, 깊이, 커스텀 프롬프트)
- `inputSlice.ts` — 다중 입력 상태 관리
- `synthesisSlice.ts` — 합성 플로우 상태 관리

**유지 대상:**
- `PasteArea.tsx` — 텍스트 입력 영역 (재활용, 수정 최소화)

## 작업

### 1. `src/store/inputSlice.ts` 단순화

다중 입력 목록 대신 단일 텍스트 상태만 관리한다.

```typescript
interface InputSlice {
    inputText: string;
    setInputText: (text: string) => void;
    clearInputText: () => void;
}
```

### 2. `src/store/synthesisSlice.ts` 제거

`src/store/index.ts`에서 synthesisSlice 연결을 제거한다.
`SynthesisState`, `SynthesisStatus` 타입은 `src/types/index.ts`에서 제거한다.

### 3. `src/components/input-panel/` 정리

- `InputList.tsx`, `InputItem.tsx`, `SynthesisConfig.tsx` 파일 삭제
- `PasteArea.tsx`를 단일 입력용으로 수정:
  - props: `value`, `onChange`, `onSubmit`, `disabled`, `placeholder`
  - 하단에 제출 버튼 포함 ("마인드맵 생성" 또는 "추가하기" — 실제 모드 구분은 step4에서)
  - 이 step에서는 버튼 텍스트를 "제출"로 통일해도 무방

### 4. `src/components/layout/LeftPanel.tsx` 수정

`InputList`, `SynthesisConfig` 대신 단순화된 `PasteArea` 하나만 렌더링한다.

### 5. `src/types/index.ts` 정리

제거:
- `LLMInput` 타입
- `SynthesisLanguage`, `SynthesisDepth` 타입
- `SynthesisStatus`, `SynthesisState` 타입
- `AppSettings`에서 `synthesisLanguage`, `synthesisDepth`, `customPrompt` 필드

## Acceptance Criteria

```bash
cd projects/llm-mindmap
npm run build   # 빌드 오류 없음
npm test        # 기존 테스트 통과 (synthesis 관련 테스트는 삭제)
```

브라우저 수동 확인:
- [ ] 좌측 패널에 단일 텍스트 입력 영역만 표시됨
- [ ] 다중 입력 목록, 합성 설정 UI 사라짐
- [ ] 텍스트 입력 및 제출 버튼 동작함

## 금지사항

- `PasteArea.tsx`를 완전히 새로 만들지 마라 — 기존 파일을 수정하라
- 마인드맵 렌더링(`MindMapCanvas`) 관련 코드 수정 금지
- 실제 LLM 호출 연결은 이 step에서 하지 마라 (step4에서)

## 검증 절차

1. Acceptance Criteria 명령을 실행한다.
2. 결과를 확인한다.
3. `phases/8-incremental-vector-mindmap/index.json`의 step3 status를 `completed`로 업데이트한다.
4. `phases/8-incremental-vector-mindmap/step3-output.json` handoff를 작성한다.
