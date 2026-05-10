# Step 1: layout-shell

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `phases/0-project-setup/step0-output.json`
- `src/App.tsx` (현재 상태 파악)

## 작업

앱의 전체 레이아웃 셸을 구현한다. 비즈니스 로직 없음. 구조와 스타일만.

### 1. 색상 토큰 (`src/index.css`)

```css
:root {
  --color-bg: oklch(97% 0 0);
  --color-surface: oklch(100% 0 0);
  --color-surface-2: oklch(95% 0 0);
  --color-border: oklch(88% 0 0);
  --color-text: oklch(18% 0 0);
  --color-text-muted: oklch(52% 0 0);
  --color-accent: oklch(55% 0.2 250);
  --color-accent-hover: oklch(48% 0.2 250);
  --color-danger: oklch(55% 0.22 25);

  --panel-width: 340px;
  --header-height: 52px;
  --radius: 8px;
  --shadow: 0 1px 3px oklch(0% 0 0 / 0.08);
}
```

### 2. 헤더 컴포넌트 (`src/components/layout/Header.tsx`)

- 앱 타이틀 "🧠 LLM MindMap"
- 우측: Settings 버튼 (⚙ 아이콘), Export 버튼 (↓ 아이콘)
- 버튼은 props로 `onSettingsClick`, `onExportClick` 받음 (지금은 빈 핸들러)
- 높이: `var(--header-height)`

### 3. 메인 레이아웃 (`src/components/layout/AppLayout.tsx`)

```
┌──────────────────────────────────────────┐
│  Header (height: --header-height)        │
├──────────────┬───────────────────────────┤
│  LeftPanel   │  RightPanel               │
│  (340px 고정)│  (flex-1)                 │
│              │                           │
└──────────────┴───────────────────────────┘
```

- 전체 높이 `100dvh`
- 패널 간 border 구분선
- 왼쪽 패널 내부 스크롤 가능 (`overflow-y: auto`)

### 4. Empty State 컴포넌트 (`src/components/ui/EmptyState.tsx`)

왼쪽 패널용:
```
📋
LLM 결과를 붙여넣으세요
여러 모델의 답변을 취합해
마인드맵으로 만들어드립니다
```

오른쪽 패널용:
```
🗺
마인드맵이 여기에 표시됩니다
왼쪽에 내용을 입력하고
Synthesize를 눌러주세요
```

### 5. `src/App.tsx` 업데이트

AppLayout에 두 EmptyState를 좌우에 배치.

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
npm run dev     # 브라우저에서 레이아웃 확인
```

브라우저에서 직접 확인:
- [ ] 헤더가 상단에 고정됨
- [ ] 좌측 340px 패널, 우측 나머지 영역
- [ ] 좌우 empty state 텍스트 표시됨
- [ ] 브라우저 창 리사이즈 시 우측 패널이 늘어남
- [ ] 모바일 너비(375px)에서 레이아웃이 깨지지 않음 (좌측 패널 숨김 처리 또는 스크롤)

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 직접 확인
3. `phases/0-project-setup/index.json`의 step1 status를 `completed`로 업데이트
4. `phases/0-project-setup/step1-output.json` handoff 작성

## 금지사항

- 실제 입력 리스트, 마인드맵 구현 금지
- 색상 토큰을 하드코딩하지 마라 — 반드시 CSS 변수 사용
- Tailwind arbitrary value 남용 금지 (토큰으로 대체)
