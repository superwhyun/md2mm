import { useState } from 'react';
import { CaretDown, CaretRight, PencilSimple, X } from '@phosphor-icons/react';
import type { LLMInput } from '../../types/index.js';

interface InputItemProps {
    input: LLMInput;
    onToggleCollapse: (id: string) => void;
    onUpdateLabel: (id: string, label: string) => void;
    onRemove: (id: string) => void;
}

export function InputItem({
    input,
    onToggleCollapse,
    onUpdateLabel,
    onRemove,
}: InputItemProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState(input.label);

    const handleSave = () => {
        onUpdateLabel(input.id, editValue);
        setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleSave();
        } else if (e.key === 'Escape') {
            setEditValue(input.label);
            setIsEditing(false);
        }
    };

    const contentPreview = input.content.slice(0, 100);
    const isLongContent = input.content.length > 100;

    return (
        <div className="bg-white border border-zinc-200/50 rounded-xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-2 px-3 py-2 bg-zinc-50/50">
                <button
                    onClick={() => onToggleCollapse(input.id)}
                    className="p-1 rounded-md hover:bg-zinc-200/50 transition-colors"
                >
                    {input.collapsed ? (
                        <CaretRight size={16} weight="bold" className="text-zinc-500" />
                    ) : (
                        <CaretDown size={16} weight="bold" className="text-zinc-500" />
                    )}
                </button>

                {isEditing ? (
                    <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onBlur={handleSave}
                        autoFocus
                        className="flex-1 px-2 py-1 text-sm bg-white border border-blue-500 rounded-md focus:outline-none"
                    />
                ) : (
                    <span className="flex-1 text-sm font-medium text-zinc-700 truncate">
                        {input.label}
                    </span>
                )}

                <span className="text-xs text-zinc-400">
                    ({input.content.length.toLocaleString()}자)
                </span>

                {!isEditing && (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="p-1 rounded-md hover:bg-zinc-200/50 transition-colors"
                    >
                        <PencilSimple size={14} className="text-zinc-400 hover:text-zinc-600" />
                    </button>
                )}

                <button
                    onClick={() => onRemove(input.id)}
                    className="p-1 rounded-md hover:bg-red-50 transition-colors"
                >
                    <X size={14} className="text-zinc-400 hover:text-red-500" />
                </button>
            </div>

            {/* Content Preview */}
            {!input.collapsed && (
                <div className="px-3 py-2 border-t border-zinc-200/50">
                    <p className="text-sm text-zinc-600 leading-relaxed">
                        {contentPreview}
                        {isLongContent && '...'}
                    </p>
                </div>
            )}
        </div>
    );
}
