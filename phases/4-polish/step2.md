# Step 2: persist-shortcuts

## 읽어야 할 파일

- `/AGENTS.md`
- `/docs/HARNESS.md`
- `docs/DESIGN_SPEC.md`
- `src/store/mindmapSlice.ts` (isDirty 상태 확인)
- `src/components/export/ExportMenu.tsx` (export 함수 재사용)
- `phases/4-polish/step1-output.json`

## 작업

미저장 경고(beforeunload)와 키보드 단축키를 구현한다.
export 로직은 step1에서 완성됐으므로 재사용만 한다.

### 1. 미저장 경고 훅 (`src/hooks/useBeforeUnload.ts`)

```typescript
export function useBeforeUnload(isDirty: boolean): void
// isDirty === true 이면:
//   window.addEventListener('beforeunload', handler) 등록
//   handler: e.preventDefault(); e.returnValue = ''
// isDirty === false 이면:
//   리스너 제거
// cleanup: 컴포넌트 unmount 시 반드시 리스너 제거
```

`App.tsx`에서 `mindmapSlice.isDirty`를 구독해 훅 호출.

### 2. 키보드 단축키 훅 (`src/hooks/useExportShortcuts.ts`)

```typescript
// Cmd+S / Ctrl+S → JSON 저장 (exportSession + downloadText)
// Cmd+Shift+E / Ctrl+Shift+E → Markdown 내보내기 (mindMapToMarkdown + downloadText)
// 기본 브라우저 동작 preventDefault (특히 Cmd+S)
// 마인드맵 data가 null이면 동작 안 함
// input/textarea 포커스 중이면 동작 안 함
```

`App.tsx`의 `useEffect`에서 전역 등록.

### 3. Header에 단축키 힌트 표시

ExportMenu 드롭다운 항목 옆에 단축키 표시:
```
┌──────────────────────────────┐
│ ↓ Markdown로 내보내기  ⌘⇧E  │
│ ↓ JSON으로 저장         ⌘S  │
│ ──────────────────────────── │
│ ↑ JSON에서 불러오기          │
└──────────────────────────────┘
```

Windows에서는 `Ctrl`로 표시 (`navigator.platform` 기반 분기).

## Acceptance Criteria

```bash
npm run build   # 빌드 오류 없음
```

브라우저 수동 확인:
- [ ] 마인드맵 편집 후 탭 닫기 → 브라우저 미저장 경고 팝업
- [ ] 편집 없는 상태에서 탭 닫기 → 경고 없이 닫힘
- [ ] JSON 저장 후 탭 닫기 → isDirty 초기화, 경고 없음
- [ ] Cmd+S → JSON 파일 다운로드
- [ ] Cmd+Shift+E → Markdown 파일 다운로드
- [ ] 마인드맵 없을 때 Cmd+S → 아무 동작 없음
- [ ] 입력 필드 포커스 중 Cmd+S → 단축키 미발동
- [ ] 드롭다운에 단축키 힌트 표시

## 검증 절차

1. `npm run build` 성공
2. 브라우저에서 체크리스트 항목 확인
3. `phases/4-polish/index.json`의 step2 status를 `completed`로 업데이트
4. `phases/4-polish/step2-output.json` handoff 작성
5. `phases/index.json`의 Phase 4 status를 `completed`로 업데이트
6. `git tag llm-mindmap-phase4-done`

## 금지사항

- beforeunload 핸들러를 isDirty 상태와 무관하게 항상 등록하지 마라
- export 로직을 중복 구현하지 마라 — step1의 함수 재사용
- 단축키를 하드코딩된 문자열로 UI에 표시하지 마라 — platform 감지 후 분기
