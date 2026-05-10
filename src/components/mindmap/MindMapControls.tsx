import {
    Plus,
    Minus,
    CornersIn,
    CaretDown,
    ArrowUUpLeft,
    ArrowUUpRight,
    Chat
} from '@phosphor-icons/react';
import type MindElixir from 'mind-elixir';

interface MindMapControlsProps {
    mindRef: React.RefObject<InstanceType<typeof MindElixir> | null>;
    canUndo: boolean;
    canRedo: boolean;
    onUndo: () => void;
    onRedo: () => void;
    calloutVisible: boolean;
    onToggleCallout: () => void;
}

export function MindMapControls({
    mindRef,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
    calloutVisible,
    onToggleCallout,
}: MindMapControlsProps) {
    const handleZoomIn = () => {
        if (mindRef.current) {
            mindRef.current.scale(1.1);
        }
    };

    const handleZoomOut = () => {
        if (mindRef.current) {
            mindRef.current.scale(0.9);
        }
    };

    const handleFitToScreen = () => {
        if (mindRef.current) {
            mindRef.current.toCenter();
        }
    };

    const handleToggleExpand = () => {
        if (mindRef.current) {
            const mindData = mindRef.current.getData();
            if (mindData && mindData.nodeData) {
                const toggleNodes = (node: { expanded?: boolean; children?: unknown[] }) => {
                    if (node.children && node.children.length > 0) {
                        node.expanded = !node.expanded;
                        node.children.forEach((child) => {
                            if (typeof child === 'object' && child !== null) {
                                toggleNodes(child as { expanded?: boolean; children?: unknown[] });
                            }
                        });
                    }
                };
                toggleNodes(mindData.nodeData);
                mindRef.current.refresh(mindData);
            }
        }
    };

    return (
        <div className="absolute bottom-4 right-4 flex flex-col gap-1 bg-white border border-zinc-200/50 rounded-xl shadow-[0_4px_12px_-4px_rgba(0,0,0,0.1)] p-1">
            {/* Callout Toggle */}
            <button
                onClick={onToggleCallout}
                className={`
          p-2 rounded-lg transition-colors
          ${calloutVisible
                        ? 'bg-blue-50 text-blue-600'
                        : 'hover:bg-zinc-100 text-zinc-600'
                    }
        `}
                title={calloutVisible ? '메모 숨기기' : '메모 보이기'}
            >
                <Chat size={18} />
            </button>

            <div className="w-full h-px bg-zinc-200/50 my-1" />

            {/* Undo/Redo */}
            <button
                onClick={onUndo}
                disabled={!canUndo}
                className={`
          p-2 rounded-lg transition-colors
          ${canUndo
                        ? 'hover:bg-zinc-100 text-zinc-600'
                        : 'text-zinc-300 cursor-not-allowed'
                    }
        `}
                title="실행 취소 (Cmd+Z)"
            >
                <ArrowUUpLeft size={18} />
            </button>
            <button
                onClick={onRedo}
                disabled={!canRedo}
                className={`
          p-2 rounded-lg transition-colors
          ${canRedo
                        ? 'hover:bg-zinc-100 text-zinc-600'
                        : 'text-zinc-300 cursor-not-allowed'
                    }
        `}
                title="다시 실행 (Cmd+Shift+Z)"
            >
                <ArrowUUpRight size={18} />
            </button>

            <div className="w-full h-px bg-zinc-200/50 my-1" />

            {/* Zoom Controls */}
            <button
                onClick={handleZoomIn}
                className="p-2 rounded-lg hover:bg-zinc-100 transition-colors"
                title="확대"
            >
                <Plus size={18} className="text-zinc-600" />
            </button>
            <button
                onClick={handleZoomOut}
                className="p-2 rounded-lg hover:bg-zinc-100 transition-colors"
                title="축소"
            >
                <Minus size={18} className="text-zinc-600" />
            </button>
            <button
                onClick={handleFitToScreen}
                className="p-2 rounded-lg hover:bg-zinc-100 transition-colors"
                title="화면에 맞추기"
            >
                <CornersIn size={18} className="text-zinc-600" />
            </button>

            <div className="w-full h-px bg-zinc-200/50 my-1" />

            <button
                onClick={handleToggleExpand}
                className="p-2 rounded-lg hover:bg-zinc-100 transition-colors"
                title="전체 접기/펼치기"
            >
                <CaretDown size={18} className="text-zinc-600" />
            </button>
        </div>
    );
}
