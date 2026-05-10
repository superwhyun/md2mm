# Step 2: synthesis-config

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md` (AppSettings 타입, 합성 프롬프트 템플릿)
- `src/store/providerSlice.ts` (providers, settings 상태 확인)
- `phases/1-input-panel/step1-output.json`

## 작업

왼쪽 패널 하단의 취합 설정 영역과 Synthesize 버튼을 구현한다.
실제 LLM 호출은 하지 않는다 — 버튼은 핸들러 연결 없이 UI만 완성한다.

### 1. SynthesisConfig 컴포넌트 (`src/components/input-panel/SynthesisConfig.tsx`)

```
┌─────────────────────────────────────┐
│ 취합 설정                            │
│                                     │
│ 모델  [내 Claude (claude-opus-4-5)▼] │
│ 언어  [한국어 ▼]                     │
│ 깊이  [보통 ▼]                       │
│                                     │
│ [🔄 Synthesize]                      │
└─────────────────────────────────────┘
```

#### 모델 드롭다운
- `providers` 목록에서 선택 (표시: `{name} ({model})`)
- 기본값: `settings.defaultProviderId`에 해당하는 Provider
- providers가 비어있으면:
  - 드롭다운 비활성화
  - "등록된 LLM이 없습니다" 안내 텍스트
  - `[⚙ 설정 열기]` 링크 버튼 → SettingsModal 열기

#### 언어 드롭다운
- 한국어 (`ko`) / 영어 (`en`) / 자동 (`auto`, "입력 언어 자동 감지")
- 선택값 → `updateSettings({ synthesisLanguage: value })`

#### 깊이 드롭다운
- 얕게 (`shallow`, "핵심만, 2단계") / 보통 (`medium`, "일반, 3단계") / 깊게 (`deep`, "상세, 4단계")
- 선택값 → `updateSettings({ synthesisDepth: value })`

#### Synthesize 버튼
비활성화 조건:
- `inputs.length === 0` → 툴팁: "입력을 먼저 추가하세요"
- `providers.length === 0` → 툴팁: "LLM을 먼저 등록하세요"
- `isSynthesizing === true` (Phase 2에서 추가될 상태) → 로딩 표시

이 step에서는 `onClick` 핸들러를 빈 함수로 둔다.

### 2. LeftPanel에 SynthesisConfig 조립

`src/components/layout/LeftPanel.tsx`:
- 하단 고정 영역에 SynthesisConfig 배치
- InputList와 SynthesisConfig 사이 구분선

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] Provider 등록 시 모델 드롭다운에 표시됨
- [ ] Provider 없을 때 "등록된 LLM이 없습니다" + 설정 열기 링크
- [ ] 언어/깊이 선택 → 새로고침 후 값 유지 (localStorage)
- [ ] 입력 0개 → Synthesize 버튼 비활성화
- [ ] 비활성 버튼에 마우스 올리면 툴팁 표시

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 직접 확인
3. `phases/1-input-panel/index.json`의 step2 status를 `completed`로 업데이트
4. `phases/1-input-panel/step2-output.json` handoff 작성

## 금지사항

- 이 step에서 실제 LLM API 호출 구현 금지
- Synthesize 버튼 onClick에 실제 로직 연결 금지 (Phase 2에서)
- 설정값을 컴포넌트 로컬 state로 관리하지 마라 — Zustand store 사용
