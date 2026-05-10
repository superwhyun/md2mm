# Step 1: export

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md` (Markdown export 형식, MindMapData 타입)
- `src/store/mindmapSlice.ts`
- `src/store/inputSlice.ts`
- `src/components/layout/Header.tsx` (Export 버튼 연결)
- `phases/4-polish/step0-output.json`

## 작업

내보내기(Markdown/JSON)와 불러오기(JSON) 기능을 구현한다.
미저장 경고와 키보드 단축키는 step2에서 구현한다.

### 1. Markdown 변환기 (`src/lib/export/toMarkdown.ts`)

```typescript
export function mindMapToMarkdown(data: MindMapData): string
```

변환 규칙 (`DESIGN_SPEC.md` 기준):
```
root → # 제목
depth 1 → ## 항목
depth 2 → ### 세부
depth 3+ → #### 더 깊은 항목
callout → 해당 heading 바로 아래 > 📝 {text}
```

예시:
```markdown
# 중심 주제

## 하위 주제 1
> 📝 이 노드에 대한 메모입니다

### 세부 항목 1-1

## 하위 주제 2
```

### 2. JSON 세션 직렬화 (`src/lib/export/session.ts`)

```typescript
type SessionData = {
  version: '1.0'
  exportedAt: number
  mindmap: MindMapData
  inputs: LLMInput[]
}

export function exportSession(mindmap: MindMapData, inputs: LLMInput[]): string
// JSON.stringify(SessionData)

export function importSession(json: string): SessionData
// JSON.parse + Zod 검증
// 검증 실패 → Error throw ("올바른 세션 파일이 아닙니다.")
```

### 3. 파일 다운로드 유틸 (`src/lib/export/download.ts`)

```typescript
export function downloadText(content: string, filename: string, mimeType: string): void
// Blob + URL.createObjectURL + a.click() 방식
// 다운로드 후 URL.revokeObjectURL 호출
```

### 4. ExportMenu 컴포넌트 (`src/components/export/ExportMenu.tsx`)

Header의 `[↓ Export]` 버튼 클릭 시 드롭다운:
```
┌──────────────────────┐
│ ↓ Markdown로 내보내기│
│ ↓ JSON으로 저장      │
│ ─────────────────── │
│ ↑ JSON에서 불러오기  │
└──────────────────────┘
```

**Markdown 내보내기**: `mindMapToMarkdown` → `mindmap-{날짜}.md` 다운로드

**JSON 저장**: `exportSession` → `llm-mindmap-{날짜}.json` 다운로드

**JSON 불러오기**: `<input type="file" accept=".json">` 트리거
- 파일 읽기 → `importSession` 파싱
- 현재 마인드맵이 있으면: "현재 작업이 대체됩니다. 계속하시겠습니까?" 확인
- 성공 → mindmapSlice.setMindMap + inputSlice 복원 + Toast "불러오기 완료"
- 실패 → Toast "올바른 세션 파일이 아닙니다."

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] Export 버튼 → 드롭다운 표시
- [ ] Markdown 내보내기 → .md 파일 다운로드, callout 포함 확인
- [ ] JSON 저장 → .json 파일 다운로드
- [ ] JSON 불러오기 → 마인드맵 + 입력 목록 복원
- [ ] 잘못된 JSON 불러오기 → Toast 에러
- [ ] 불러오기 시 기존 작업 덮어쓰기 경고 확인

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 확인
3. `phases/4-polish/index.json`의 step1 status를 `completed`로 업데이트
4. `phases/4-polish/step1-output.json` handoff 작성

## 금지사항

- localStorage를 직접 백업 저장소로 쓰지 마라 — 내보내기는 파일 다운로드만
- Markdown 형식을 DESIGN_SPEC.md 명세와 다르게 구현하지 마라
- 키보드 단축키, beforeunload 구현 금지 (step2에서)
