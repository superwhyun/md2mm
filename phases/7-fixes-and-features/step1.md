# Step 1: markdown-import-export

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md`
- `src/lib/export/toMarkdown.ts`
- `src/components/export/ExportMenu.tsx`
- `src/components/layout/Header.tsx`
- `phases/7-fixes-and-features/step0-output.json`

## 작업

### 1. Markdown export 형식 변경 (`src/lib/export/toMarkdown.ts`)

**현재 형식** (변경 전):
```markdown
# 중심 주제
## 하위 주제 1
### 세부 항목
#### 더 깊은 항목
```

**새 형식** (변경 후):
```markdown
## 중심 주제

- 하위 주제 1
  - 세부 항목
    - 더 깊은 항목
  - 세부 항목 2
- 하위 주제 2
```

변환 규칙:
- root 노드 → `## {topic}` (h2)
- depth 1 이하 → 중첩 bullet (`-`)
- 들여쓰기: depth마다 `  ` (공백 2개)
- callout → 해당 bullet 바로 다음 줄에 `  > 📝 {text}` (같은 들여쓰기 + blockquote)

예시 (callout 포함):
```markdown
## 중심 주제

- 하위 주제 1
  > 📝 이 노드에 대한 메모
  - 세부 항목 1-1
- 하위 주제 2
```

### 2. Markdown import → 마인드맵 (`src/lib/export/fromMarkdown.ts`)

위 형식의 Markdown 파일을 읽어 `MindMapNode` 트리로 변환하는 파서.

```typescript
export function markdownToMindMap(markdown: string): MindMapNode
// 실패 시 Error throw ("올바른 마인드맵 Markdown 형식이 아닙니다.")
```

파싱 규칙:
- `## ` 로 시작하는 첫 줄 → root 노드의 topic
- `- ` bullet → 자식 노드, 들여쓰기 수준으로 depth 결정 (공백 2개 = 1 depth)
- `  > 📝 ` → 직전 노드의 callout 텍스트
- `## `가 없으면 → Error
- bullet이 없으면 → root만 있는 단일 노드 트리 반환 (오류 아님)
- id는 `crypto.randomUUID()`로 생성

### 3. Import 버튼 추가 (`src/components/layout/Header.tsx` 또는 `ExportMenu.tsx`)

헤더 우측 Export 버튼 옆에 **Import** 아이콘 버튼 추가:
```
[↓ Export] [↑ Import .md]
```

Import 클릭 시:
- `<input type="file" accept=".md">` 트리거
- 파일 읽기 → `markdownToMindMap` 파싱
- 현재 마인드맵이 있으면: "현재 마인드맵이 대체됩니다. 계속하시겠습니까?" 확인
- 성공 → `mindmapSlice.setMindMap` + Toast "마인드맵을 불러왔습니다"
- 실패 → Toast "올바른 마인드맵 Markdown 형식이 아닙니다"

### 4. Markdown export 단위 테스트 업데이트

`src/lib/export/__tests__/toMarkdown.test.ts`의 기존 테스트를 새 형식에 맞게 수정:
- `## root` 형식 확인
- depth 1 이상이 bullet으로 출력되는지 확인
- callout이 bullet 바로 다음 blockquote로 출력되는지 확인

`fromMarkdown.test.ts` 새로 작성:
```typescript
describe('markdownToMindMap', () => {
  it('## 제목을 root 노드로 파싱한다')
  it('- bullet을 depth 1 자식으로 파싱한다')
  it('  - 들여쓰기 bullet을 depth 2 자식으로 파싱한다')
  it('> 📝 callout을 직전 노드의 callout으로 파싱한다')
  it('export → import 왕복 후 동일한 트리 구조가 복원된다')
  it('## 없으면 Error를 throw한다')
  it('bullet 없이 ## 만 있으면 단일 노드 트리를 반환한다')
})
```

## Acceptance Criteria

```bash
npm run build
npm run test   # 기존 + 신규 테스트 모두 PASS
```

브라우저 수동 확인:
- [ ] Markdown 내보내기 → `## root\n\n- 항목1\n  - 세부` 형식으로 다운로드
- [ ] callout 있는 노드 → export 시 bullet 다음 줄에 `> 📝` 포함
- [ ] Import .md 버튼 클릭 → 파일 선택 → 마인드맵 렌더링
- [ ] 내보내기 → 다시 불러오기 → 동일한 마인드맵 복원
- [ ] 잘못된 .md 파일 → Toast 에러

## 검증 절차

1. `npm run build` 성공
2. `npm run test` 통과
3. 브라우저에서 체크리스트 항목 확인
4. `phases/7-fixes-and-features/index.json`의 step1 status를 `completed`로 업데이트
5. `phases/7-fixes-and-features/step1-output.json` handoff 작성

## 금지사항

- 기존 JSON export/import 기능을 변경하지 마라
- Grok 관련 작업 금지 (step2에서)
- 테스트를 새 형식에 맞게 업데이트하지 않고 건너뛰지 마라
