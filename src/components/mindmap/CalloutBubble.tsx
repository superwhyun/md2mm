import { useState, useRef, useEffect } from 'react';
import { X } from '@phosphor-icons/react';

interface CalloutBubbleProps {
    text: string;
    x: number;
    y: number;
    nodeWidth: number;
    onSave: (text: string) => void;
    onDelete: () => void;
    isEditing?: boolean;
    onEditEnd?: () => void;
}

export function CalloutBubble({
    text,
    x,
    y,
    nodeWidth,
    onSave,
    onDelete,
    isEditing: initialEditing = false,
    onEditEnd,
}: CalloutBubbleProps) {
    const [isEditing, setIsEditing] = useState(initialEditing);
    const [editText, setEditText] = useState(text);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // 편집 모드 진입 시 자동 포커스
    useEffect(() => {
        if (isEditing && textareaRef.current) {
            textareaRef.current.focus();
            textareaRef.current.select();
        }
    }, [isEditing]);

    // 외부에서 isEditing prop 변경 시 동기화
    useEffect(() => {
        setIsEditing(initialEditing);
    }, [initialEditing]);

    const handleSave = () => {
        const trimmed = editText.trim();
        if (trimmed === '') {
            onDelete();
        } else {
            onSave(trimmed);
        }
        setIsEditing(false);
        onEditEnd?.();
    };

    const handleCancel = () => {
        setEditText(text);
        setIsEditing(false);
        onEditEnd?.();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSave();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            handleCancel();
        }
    };

    const handleBlur = () => {
        handleSave();
    };

    // 노드 우상단 기준 위치
    const bubbleStyle: React.CSSProperties = {
        position: 'absolute',
        left: x + nodeWidth + 8,
        top: y - 8,
        zIndex: 100,
        pointerEvents: 'auto',
    };

    if (isEditing) {
        return (
            <div
                style={bubbleStyle}
                className="bg-white border border-zinc-200/50 rounded-xl shadow-[0_4px_12px_-4px_rgba(0,0,0,0.15)] p-3 min-w-[150px] max-w-[250px]"
            >
                <textarea
                    ref={textareaRef}
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={handleBlur}
                    rows={3}
                    className="w-full text-sm bg-transparent border-none outline-none resize-none"
                    placeholder="메모를 입력하세요..."
                />
                <div className="mt-2 text-xs text-zinc-400">
                    Enter: 저장, Esc: 취소, Shift+Enter: 줄바꿈
                </div>
            </div>
        );
    }

    return (
        <div
            style={bubbleStyle}
            onClick={() => setIsEditing(true)}
            className="group bg-white border border-zinc-200/50 rounded-xl shadow-[0_4px_12px_-4px_rgba(0,0,0,0.1)] p-2.5 min-w-[100px] max-w-[200px] cursor-pointer hover:border-zinc-300 transition-colors"
        >
            <div className="flex items-start gap-2">
                <p className="text-sm text-zinc-700 flex-1 break-words">{text}</p>
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete();
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-zinc-100 transition-all"
                >
                    <X size={12} className="text-zinc-400 hover:text-zinc-600" />
                </button>
            </div>
        </div>
    );
}
