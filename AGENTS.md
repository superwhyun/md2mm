# llm-mindmap

여러 LLM의 출력을 취합해 인터랙티브 마인드맵으로 시각화하는 웹 앱.

## 중요: phases/ 디렉터리

`phases/` 디렉터리는 이미 완성된 구현 계획이다. **절대 삭제하거나 재생성하지 마라.**

- `phases/index.json` — 전체 phase 상태
- `phases/{phase}/index.json` — step 상태
- `phases/{phase}/stepN.md` — 구현 지시서 (이미 작성 완료)

새 세션을 시작할 때는 반드시 `phases/index.json`을 읽고 첫 번째 `pending` step부터 이어서 진행한다.

## 현재 상태

- 설계 및 phase 계획: **완료**
- 구현: **미시작** (Phase 0 step0부터 시작)

## 기술 스택

- React + TypeScript + Vite
- Tailwind CSS
- mind-elixir (마인드맵)
- Zustand (상태 관리)
- Zod (스키마 검증)
- Vercel (배포, API proxy 포함)

## 프로젝트 구조 (구현 후 예상)

```
projects/llm-mindmap/
├── AGENTS.md          ← 이 파일
├── phases/            ← 구현 계획 (건드리지 마라)
├── src/               ← 앱 소스 (Phase 0 step0에서 생성)
├── api/               ← Vercel serverless functions
├── docs/              ← 설계 문서 (Phase 0 step3에서 생성)
└── package.json
```

## 실행 순서

1. 이 파일 (`AGENTS.md`) 읽기
2. `phases/index.json` 읽기 — 현재 상태 파악
3. 첫 `pending` step의 `stepN.md` 읽기
4. 지시서대로 구현
