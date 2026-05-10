# Step 1: settings-modal

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md` (LLMProvider 타입, AppSettings 타입)
- `src/types/index.ts`
- `src/lib/storage.ts`
- `src/components/layout/Header.tsx` (Settings 버튼 연결 확인)

## 작업

LLM Provider 등록/관리 설정 모달을 구현한다.

### 1. Zustand providerSlice (`src/store/providerSlice.ts`)

```typescript
// 상태
providers: LLMProvider[]
settings: AppSettings

// 액션
addProvider(p: Omit<LLMProvider, 'id'>): void   // uuid 자동 생성
updateProvider(id: string, p: Partial<LLMProvider>): void
removeProvider(id: string): void
setDefaultProvider(id: string): void
updateSettings(s: Partial<AppSettings>): void

// localStorage: STORAGE_KEYS.PROVIDERS, STORAGE_KEYS.SETTINGS
```

### 2. ProviderForm 컴포넌트 (`src/components/settings/ProviderForm.tsx`)

Provider 추가/수정 폼:

| 필드 | 타입 | 설명 |
|------|------|------|
| 이름 | text | 표시명 (예: "내 Claude") |
| 타입 | select | anthropic / openai / compatible |
| API Key | password | 마스킹 표시, 눈 아이콘으로 토글 |
| 모델명 | text | 예: claude-opus-4-5, gpt-4o |
| Base URL | text | type=compatible일 때만 표시 |

유효성 검사 (저장 시):
- 이름 필수
- API Key 필수
- 모델명 필수
- type=compatible이면 Base URL 필수, URL 형식 검증

### 3. SettingsModal 컴포넌트 (`src/components/settings/SettingsModal.tsx`)

```
┌─────────────────────────────────────┐
│ ⚙ 설정                          [✕] │
├─────────────────────────────────────┤
│ LLM Providers                       │
│                                     │
│  [내 Claude]  anthropic  [수정][삭제]│
│  [GPT-4o]     openai    [수정][삭제] │
│                                     │
│  [+ Provider 추가]                  │
│                                     │
├─────────────────────────────────────┤
│ ⚠ API Key는 브라우저 localStorage에  │
│   저장됩니다. 공용 PC에서 주의하세요. │
└─────────────────────────────────────┘
```

- 모달 외부 클릭 또는 Esc → 닫기
- `[+ Provider 추가]` → ProviderForm 인라인 펼침
- `[수정]` → 해당 Provider ProviderForm으로 펼침
- `[삭제]` → "삭제하시겠습니까?" 확인 후 삭제
- 삭제하는 Provider가 기본 Provider면 기본값 null로 초기화
- 보안 경고 문구는 항상 표시

### 4. Header에 연결

`Header.tsx`의 `onSettingsClick` → SettingsModal 표시

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] Settings 버튼 클릭 → 모달 열림
- [ ] Provider 추가 → 목록에 표시
- [ ] API Key 마스킹/해제 토글
- [ ] 유효성 실패 시 에러 메시지 표시 (저장 안 됨)
- [ ] 수정 → 기존 값 채워진 폼
- [ ] 삭제 → 확인 후 제거
- [ ] 새로고침 후 → Provider 목록 복원
- [ ] Esc → 모달 닫힘

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 직접 확인
3. `phases/1-input-panel/index.json`의 step1 status를 `completed`로 업데이트
4. `phases/1-input-panel/step1-output.json` handoff 작성

## 금지사항

- API Key를 콘솔에 출력하지 마라 (보안)
- API Key를 암호화하지 않아도 되지만 평문 경고는 반드시 표시
- Provider 목록을 하드코딩하지 마라
