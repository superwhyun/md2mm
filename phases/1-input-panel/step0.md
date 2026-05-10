# Step 0: paste-list

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md` (LLMInput 타입, STORAGE_KEYS 확인)
- `src/types/index.ts`
- `src/lib/storage.ts`
- `phases/1-input-panel/index.json`

## 작업

왼쪽 패널의 입력 리스트 UI와 상태를 구현한다.

### 1. Zustand inputSlice (`src/store/inputSlice.ts`)

```typescript
// 상태
inputs: LLMInput[]

// 액션
addInput(content: string): void     // 새 LLMInput 생성, inputs 배열 앞에 추가
removeInput(id: string): void
updateLabel(id: string, label: string): void
toggleCollapse(id: string): void
clearAll(): void

// localStorage 동기화: zustand persist middleware 사용
// key: STORAGE_KEYS.INPUTS
```

### 2. PasteArea 컴포넌트 (`src/components/input-panel/PasteArea.tsx`)

- `<textarea>` — placeholder: "여기에 LLM 결과를 붙여넣으세요..."
- `Ctrl+V` / `Cmd+V` 붙여넣기 후 자동으로 `addInput` 호출, textarea 초기화
- 붙여넣기 이벤트(`onPaste`)로 처리 (버튼 불필요)
- 빈 내용 붙여넣기 시 무시
- **중복 감지**: 동일 content가 이미 있으면 Toast 경고 후 추가하지 않음
- **길이 경고**: 5,000자 초과 시 Toast 경고 표시 (추가는 허용)

### 3. InputItem 컴포넌트 (`src/components/input-panel/InputItem.tsx`)

각 항목 UI:
```
┌─────────────────────────────────┐
│ [▼] 입력 1           [편집] [✕] │  ← 헤더
│ content 미리보기 (3줄)...        │  ← collapsed=false일 때
└─────────────────────────────────┘
```
- `[▼]` / `[▶]` 클릭 → `toggleCollapse`
- 라벨 클릭 또는 `[편집]` → 인라인 `<input>` 편집 모드
- `[✕]` → `removeInput`
- collapsed=true 시 content 숨김 (헤더만 표시)
- content 길이 표시: `(1,234자)`

### 4. InputList 컴포넌트 (`src/components/input-panel/InputList.tsx`)

- `inputs` 배열을 InputItem으로 렌더링
- 상단: `N개 입력됨` 카운터
- 하단: `[🗑 전체 삭제]` 버튼 (inputs.length > 0 일 때만 표시)
- 전체 삭제 클릭 시 확인 다이얼로그: "모든 입력을 삭제하시겠습니까?"
- inputs가 비어있으면 EmptyState 표시

### 5. 왼쪽 패널에 조립

`src/components/layout/LeftPanel.tsx`:
- 상단: PasteArea
- 중간: InputList (스크롤)
- 하단: synthesis-config 영역 (step2에서 채움, 지금은 빈 div placeholder)

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] 텍스트 붙여넣기 → 리스트에 추가됨
- [ ] 같은 내용 다시 붙여넣기 → Toast 경고, 중복 추가 안 됨
- [ ] X 버튼 → 해당 항목 삭제
- [ ] 라벨 편집 후 Enter → 저장됨
- [ ] 전체 삭제 → 확인 후 삭제
- [ ] 새로고침 후 → 입력 목록 복원됨
- [ ] 접기/펼치기 동작

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 직접 확인
3. `phases/1-input-panel/index.json`의 step0 status를 `completed`로 업데이트
4. `phases/1-input-panel/step0-output.json` handoff 작성

## 금지사항

- LLM 호출 로직 포함 금지 (Phase 2에서)
- Synthesize 버튼 구현 금지 (step2에서)
- 드래그&드롭 정렬 구현 금지 (scope 외)
