# Step 0: scaffold

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `phases/0-project-setup/index.json`

## 작업

`projects/llm-mindmap/` 아래에 Vite + React + TypeScript 프로젝트를 생성하고 의존성을 설치한다.

### 1. 프로젝트 생성

```bash
cd projects/llm-mindmap
npm create vite@latest . -- --template react-ts
npm install
```

### 2. 의존성 설치

```bash
# 스타일
npm install -D tailwindcss @tailwindcss/vite

# 마인드맵
npm install mind-elixir

# 상태 관리
npm install zustand

# 스키마 검증
npm install zod

# 토스트 알림
npm install react-hot-toast

# 아이콘
npm install lucide-react
```

### 3. Tailwind 설정

`vite.config.ts`에 `@tailwindcss/vite` 플러그인 추가.
`src/index.css`에 `@import "tailwindcss";` 추가.

### 4. 폴더 구조 생성

```
src/
├── components/
│   ├── layout/
│   ├── input-panel/
│   ├── mindmap/
│   └── ui/
├── store/
├── lib/
│   └── llm/
├── hooks/
└── types/
```

### 5. Vercel 설정

프로젝트 루트에 `vercel.json` 생성:
```json
{
  "rewrites": [{ "source": "/api/(.*)", "destination": "/api/$1" }]
}
```

`api/` 디렉터리 생성 (Vercel serverless functions 위치).

### 6. 불필요한 보일러플레이트 제거

- `src/App.css` 삭제
- `src/assets/` 내 기본 파일 삭제
- `src/App.tsx`를 빈 컴포넌트로 교체

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
npm run dev     # 로컬 서버 기동, 브라우저에서 빈 화면 렌더링 확인
```

## 검증 절차

1. `npm run build` 성공 확인
2. `npm run dev` 후 브라우저 http://localhost:5173 접속 — 오류 없이 빈 화면 표시
3. `phases/0-project-setup/index.json`의 step0 status를 `completed`로 업데이트
4. `phases/0-project-setup/step0-output.json` handoff 작성

## 금지사항

- 비즈니스 로직, UI 컴포넌트 구현 금지 (레이아웃은 step1에서)
- `src/` 구조 외 다른 곳에 소스 파일 생성 금지
- 이 step에서 API route 구현 금지 (step2에서)
