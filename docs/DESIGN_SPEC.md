# LLM MindMap 설계 명세

## 0. 디자인 시스템 (Design Taste Guidelines)

### Baseline Configuration
- **DESIGN_VARIANCE**: 8 (Asymmetric layouts, fractional grid units)
- **MOTION_INTENSITY**: 6 (Spring physics, layout transitions)
- **VISUAL_DENSITY**: 4 (Daily App Mode - normal spacing)

### Typography
- **Display/Headlines**: `text-4xl md:text-6xl tracking-tighter leading-none`
- **Font Stack**: `Geist` (Sans) + `Geist Mono` (Mono) - NO Inter
- **Body**: `text-base text-zinc-600 leading-relaxed max-w-[65ch]`

### Color Palette
- **Background**: `#f9fafb` (Zinc-50)
- **Surface**: `#ffffff` (Pure white)
- **Surface-2**: `#f4f4f5` (Zinc-100)
- **Border**: `rgba(161, 161, 170, 0.3)` (Zinc-400/30)
- **Text**: `#18181b` (Zinc-950)
- **Text Muted**: `#71717a` (Zinc-500)
- **Accent**: `#2563eb` (Blue-600) - Single accent, desaturated
- **Accent Hover**: `#1d4ed8` (Blue-700)
- **Danger**: `#dc2626` (Red-600)

### Layout Principles
- **NO Pure Black**: Use Zinc-950 (#18181b)
- **NO Emoji**: Use Phosphor Icons exclusively
- **NO Center Bias**: Asymmetric layouts (split screen, left-aligned)
- **NO Generic Cards**: Use spacing/1px borders for grouping
- **Grid over Flex-Math**: CSS Grid with fractional units
- **Card Border**: `1px solid rgba(161, 161, 170, 0.3)` with `rounded-[2.5rem]`
- **Shadow**: `shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]` (diffusion shadow)

### Motion System
- **Easing**: Spring physics `type: "spring", stiffness: 100, damping: 20`
- **NO Linear**: All transitions use spring or cubic-bezier(0.16, 1, 0.3, 1)
- **Layout Transitions**: Use Framer Motion `layout` and `layoutId`
- **Stagger**: `staggerChildren` for lists (100ms delay per item)
- **Active States**: `-translate-y-[1px]` or `scale-[0.98]` on :active

### Icon System
- **Library**: `@phosphor-icons/react`
- **Stroke Width**: 1.5 (consistent)
- **Size**: 20px default, 16px for compact

---

## 1. 핵심 TypeScript 타입

```typescript
// src/types/index.ts

export type LLMProviderType = 'anthropic' | 'openai' | 'compatible';

export type LLMProvider = {
  id: string;
  name: string;
  type: LLMProviderType;
  apiKey: string;
  model: string;
  baseUrl?: string;
};

export type LLMInput = {
  id: string;
  label: string;
  content: string;
  createdAt: number;
  collapsed: boolean;
};

export type Callout = {
  nodeId: string;
  text: string;
  updatedAt: number;
};

export type MindMapNode = {
  id: string;
  topic: string;
  children?: MindMapNode[];
};

export type MindMapData = {
  nodeData: MindMapNode;
  callouts: Record<string, Callout>;
};

export type SynthesisLanguage = 'ko' | 'en' | 'auto';
export type SynthesisDepth = 'shallow' | 'medium' | 'deep';

export type AppSettings = {
  defaultProviderId: string | null;
  synthesisLanguage: SynthesisLanguage;
  synthesisDepth: SynthesisDepth;
};

export type SynthesisStatus = 'idle' | 'loading' | 'success' | 'error';

export type SynthesisState = {
  status: SynthesisStatus;
  error: string | null;
  lastResult: MindMapData | null;
};

export type MindMapHistoryItem = {
  data: MindMapData;
  timestamp: number;
};

export type MindMapHistory = {
  past: MindMapHistoryItem[];
  present: MindMapData;
  future: MindMapHistoryItem[];
};
```

---

## 2. LLM 합성 JSON 스키마

```json
{
  "root": {
    "id": "root",
    "topic": "중심 주제",
    "children": [
      {
        "id": "n1",
        "topic": "하위 주제 1",
        "children": [
          { "id": "n1-1", "topic": "세부 항목", "children": [] }
        ]
      }
    ]
  }
}
```

### 스키마 규칙
- `id`: 고유 문자열 ("root"는 루트 노드 고정)
- `topic`: 간결한 노드 텍스트 (1~15자 권장)
- `children`: 빈 배열 `[]` 허용, `undefined` 불허
- 최대 depth: shallow=2, medium=3, deep=4

### Zod 검증 스키마

```typescript
import { z } from 'zod';

const mindMapNodeSchema: z.ZodType<MindMapNode> = z.lazy(() =>
  z.object({
    id: z.string(),
    topic: z.string().min(1).max(50),
    children: z.array(mindMapNodeSchema).optional(),
  })
);

export const synthesisResponseSchema = z.object({
  root: mindMapNodeSchema,
});
```

---

## 3. 합성 시스템 프롬프트 템플릿

```
당신은 여러 AI의 답변을 분석해 마인드맵 구조로 정리하는 전문가입니다.

[지시사항]
- 입력된 여러 답변의 핵심 내용을 파악하고, 공통점과 차이점을 분석하세요.
- 결과를 계층적 마인드맵 JSON으로만 출력하세요. 설명 텍스트 없이 JSON만.
- 출력 언어: {{language}}
- 트리 깊이: {{depth}} (shallow=2단계, medium=3단계, deep=4단계)
- 각 노드의 topic은 간결하게 (15자 이내)
- children 필드는 항상 배열로, 없으면 빈 배열 []

[출력 형식]
반드시 아래 JSON 스키마를 따르세요:
{"root":{"id":"root","topic":"중심주제","children":[{"id":"n1","topic":"항목","children":[]}]}}

[입력 답변들]
{{inputs}}
```

---

## 4. Zustand Store 구조

```
src/store/
├── index.ts          # store 합성 및 export
├── inputSlice.ts     # LLMInput[] 관리
├── providerSlice.ts  # LLMProvider[] + AppSettings 관리
├── synthesisSlice.ts # 취합 상태 관리
└── mindmapSlice.ts   # MindMapData + undo/redo 관리
```

### Store 슬라이스별 인터페이스

```typescript
// inputSlice
interface InputSlice {
  inputs: LLMInput[];
  addInput: (content: string) => void;
  removeInput: (id: string) => void;
  updateInput: (id: string, updates: Partial<LLMInput>) => void;
  reorderInputs: (fromIndex: number, toIndex: number) => void;
}

// providerSlice
interface ProviderSlice {
  providers: LLMProvider[];
  settings: AppSettings;
  addProvider: (provider: Omit<LLMProvider, 'id'>) => void;
  removeProvider: (id: string) => void;
  updateProvider: (id: string, updates: Partial<LLMProvider>) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
}

// synthesisSlice
interface SynthesisSlice {
  synthesis: SynthesisState;
  startSynthesis: () => void;
  setSynthesisSuccess: (data: MindMapData) => void;
  setSynthesisError: (error: string) => void;
  resetSynthesis: () => void;
}

// mindmapSlice
interface MindmapSlice {
  mindmap: MindMapHistory;
  setMindMap: (data: MindMapData) => void;
  updateNode: (nodeId: string, updates: Partial<MindMapNode>) => void;
  addChildNode: (parentId: string, node: MindMapNode) => void;
  removeNode: (nodeId: string) => void;
  addCallout: (nodeId: string, text: string) => void;
  updateCallout: (nodeId: string, text: string) => void;
  removeCallout: (nodeId: string) => void;
  undo: () => void;
  redo: () => void;
}
```

---

## 5. mind-elixir 연동 방식

### 변환 함수 (`src/lib/mindmap/transform.ts`)

```typescript
import type { NodeObj } from 'mind-elixir';
import type { MindMapData, MindMapNode } from '@/types';

export function toMindElixirData(data: MindMapData): NodeObj {
  return {
    id: data.nodeData.id,
    topic: data.nodeData.topic,
    children: data.nodeData.children?.map(convertNode) || [],
  };
}

function convertNode(node: MindMapNode): NodeObj {
  return {
    id: node.id,
    topic: node.topic,
    children: node.children?.map(convertNode) || [],
  };
}

export function fromMindElixirData(nodeObj: NodeObj): MindMapData {
  return {
    nodeData: {
      id: nodeObj.id,
      topic: nodeObj.topic,
      children: nodeObj.children?.map(parseNode) || [],
    },
    callouts: {},
  };
}

function parseNode(nodeObj: NodeObj): MindMapNode {
  return {
    id: nodeObj.id,
    topic: nodeObj.topic,
    children: nodeObj.children?.map(parseNode) || [],
  };
}
```

### MindMapCanvas 컴포넌트 (`src/components/mindmap/MindMapCanvas.tsx`)

```typescript
'use client';

import { useEffect, useRef } from 'react';
import MindElixir from 'mind-elixir';
import type { MindMapData } from '@/types';
import { toMindElixirData, fromMindElixirData } from '@/lib/mindmap/transform';

interface MindMapCanvasProps {
  data: MindMapData;
  onChange: (data: MindMapData) => void;
}

export function MindMapCanvas({ data, onChange }: MindMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mindElixirRef = useRef<MindElixir | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const mind = new MindElixir({
      el: containerRef.current,
      direction: MindElixir.SIDE,
      draggable: true,
      contextMenu: true,
      toolBar: true,
      nodeMenu: true,
    });

    mind.init(toMindElixirData(data));
    mindElixirRef.current = mind;

    mind.bus.addListener('operation', () => {
      const updatedData = fromMindElixirData(mind.getData());
      onChange(updatedData);
    });

    return () => {
      mind.destroy();
    };
  }, []);

  useEffect(() => {
    if (mindElixirRef.current) {
      mindElixirRef.current.refresh(toMindElixirData(data));
    }
  }, [data]);

  return <div ref={containerRef} className="w-full h-full" />;
}
```

---

## 6. UI 컴포넌트 스펙 (Design Taste Applied)

### 6.1 Button Variants

```typescript
// Primary Button
<button className="
  px-4 py-2 
  bg-blue-600 text-white
  rounded-lg
  font-medium
  transition-all
  hover:bg-blue-700
  active:scale-[0.98]
  disabled:opacity-50 disabled:cursor-not-allowed
">
```

```typescript
// Secondary Button
<button className="
  px-4 py-2
  bg-white text-zinc-700
  border border-zinc-200/50
  rounded-lg
  font-medium
  transition-all
  hover:bg-zinc-50
  active:scale-[0.98]
">
```

```typescript
// Ghost Button
<button className="
  px-3 py-1.5
  text-zinc-500
  rounded-md
  transition-all
  hover:bg-zinc-100 hover:text-zinc-700
  active:scale-[0.98]
">
```

### 6.2 Input Field

```typescript
<input className="
  w-full
  px-3 py-2
  bg-white
  border border-zinc-200/50
  rounded-lg
  text-zinc-900
  placeholder:text-zinc-400
  focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500
  transition-all
">
```

### 6.3 Card Container (Bento Style)

```typescript
<div className="
  bg-white
  border border-zinc-200/50
  rounded-[2.5rem]
  p-8
  shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]
">
```

### 6.4 Panel (Left Sidebar)

```typescript
<aside className="
  w-[340px]
  h-full
  bg-white
  border-r border-zinc-200/50
  flex flex-col
  overflow-hidden
">
  {/* Header */}
  <div className="h-[52px] border-b border-zinc-200/50 flex items-center px-4">
    <span className="font-semibold text-zinc-900 tracking-tight">입력 패널</span>
  </div>
  
  {/* Content */}
  <div className="flex-1 overflow-y-auto p-4">
    {/* Items */}
  </div>
</aside>
```

### 6.5 Modal/Dialog

```typescript
// Overlay
<div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
  {/* Modal */}
  <div className="
    w-full max-w-md
    bg-white
    rounded-[2.5rem]
    p-8
    shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)]
  ">
    {/* Content */}
  </div>
</div>
```

### 6.6 Loading States

```typescript
// Skeleton Loader
<div className="animate-pulse">
  <div className="h-4 bg-zinc-200 rounded w-3/4 mb-2" />
  <div className="h-4 bg-zinc-200 rounded w-1/2" />
</div>

// Shimmer Effect
<div className="relative overflow-hidden">
  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
</div>
```

---

## 7. Callout 시스템

### 저장 구조

```typescript
// MindMapData.callouts: Record<string, Callout>
{
  "n1": { nodeId: "n1", text: "중요 포인트", updatedAt: 1234567890 }
}
```

### 렌더링 (`src/components/mindmap/CalloutLayer.tsx`)

```typescript
'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { Callout } from '@/types';

interface CalloutLayerProps {
  callouts: Record<string, Callout>;
  mindElixirRef: React.RefObject<MindElixir | null>;
}

export function CalloutLayer({ callouts, mindElixirRef }: CalloutLayerProps) {
  const [positions, setPositions] = useState<Record<string, DOMRect>>({});

  useEffect(() => {
    const updatePositions = () => {
      const mind = mindElixirRef.current;
      if (!mind) return;

      const newPositions: Record<string, DOMRect> = {};
      Object.keys(callouts).forEach((nodeId) => {
        const nodeEl = mind.container.querySelector(`[data-id="${nodeId}"]`);
        if (nodeEl) {
          newPositions[nodeId] = nodeEl.getBoundingClientRect();
        }
      });
      setPositions(newPositions);
    };

    updatePositions();
    const handleOperation = () => requestAnimationFrame(updatePositions);
    
    mind.bus.addListener('operation', handleOperation);
    window.addEventListener('resize', updatePositions);

    return () => {
      mind.bus.removeListener('operation', handleOperation);
      window.removeEventListener('resize', updatePositions);
    };
  }, [callouts, mindElixirRef]);

  return (
    <div className="absolute inset-0 pointer-events-none">
      {Object.entries(callouts).map(([nodeId, callout]) => {
        const pos = positions[nodeId];
        if (!pos) return null;

        return (
          <motion.div
            key={nodeId}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 100, damping: 20 }}
            className="absolute pointer-events-auto"
            style={{ left: pos.right + 8, top: pos.top }}
          >
            <div className="
              bg-white
              border border-zinc-200/50
              rounded-xl
              px-3 py-2
              text-xs text-zinc-600
              max-w-[200px]
              shadow-[0_4px_12px_-4px_rgba(0,0,0,0.1)]
            ">
              {callout.text}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
```

---

## 8. Markdown Export 형식

```typescript
// src/lib/mindmap/export.ts
export function exportToMarkdown(data: MindMapData): string {
  const lines: string[] = [];

  function traverse(node: MindMapNode, depth: number) {
    const heading = '#'.repeat(Math.min(depth + 1, 4));
    lines.push(`${heading} ${node.topic}`);

    const callout = data.callouts[node.id];
    if (callout) {
      lines.push(`> ${callout.text}`);
      lines.push('');
    }

    if (node.children) {
      for (const child of node.children) {
        traverse(child, depth + 1);
      }
    }
  }

  traverse(data.nodeData, 0);
  return lines.join('\n');
}
```

### 출력 예시

```markdown
# 중심 주제

## 하위 주제 1
> 중요 포인트

### 세부 항목 A
### 세부 항목 B

## 하위 주제 2
> 참고사항

### 세부 항목 C
#### 더 깊은 항목
```

---

## 9. 애니메이션 사양 (Framer Motion)

### Stagger Container

```typescript
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 100,
      damping: 20,
    },
  },
};
```

### Layout Transitions

```typescript
<motion.div
  layout
  transition={{ type: 'spring', stiffness: 100, damping: 20 }}
>
```

### Page Transitions

```typescript
const pageVariants = {
  initial: { opacity: 0, x: -20 },
  animate: { 
    opacity: 1, 
    x: 0,
    transition: { type: 'spring', stiffness: 100, damping: 20 }
  },
  exit: { 
    opacity: 0, 
    x: 20,
    transition: { duration: 0.2 }
  },
};
```

---

## 10. 의존성 체크리스트

```bash
# 필수 패키지 (이미 설치됨 확인)
npm list react react-dom zustand zod mind-elixir react-hot-toast lucide-react

# 추가 필요 시
npm install framer-motion @phosphor-icons/react
npm install -D @types/mind-elixir
```

---

## 변경 이력

| 날짜 | 버전 | 변경 내용 |
|------|------|-----------|
| 2024-05-10 | 1.0 | 초안 작성 |
| 2024-05-10 | 1.1 | Design Taste Guidelines 적용 |
