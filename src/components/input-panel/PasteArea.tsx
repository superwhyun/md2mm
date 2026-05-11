import { useState } from 'react';
import { toast } from '../../lib/toast.js';

interface PasteAreaProps {
    value: string;
    onChange: (text: string) => void;
    onSubmit: () => void;
    disabled?: boolean;
    placeholder?: string;
    buttonText?: string;
}

export function PasteArea({ value, onChange, onSubmit, disabled, placeholder, buttonText }: PasteAreaProps) {
    const [localText, setLocalText] = useState(value);

    const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        e.preventDefault();
        const content = e.clipboardData.getData('text');
        const trimmed = content.trim();
        if (!trimmed) return;

        if (trimmed.length > 5000) {
            toast.warning('5,000자를 초과했습니다. 내용이 길어 처리에 시간이 걸릴 수 있습니다.');
        }

        setLocalText(trimmed);
        onChange(trimmed);
    };

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setLocalText(e.target.value);
        onChange(e.target.value);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            if (localText.trim() && !disabled) {
                onSubmit();
            }
        }
    };

    return (
        <div className="p-4 border-b border-zinc-200/50">
            <div className="relative">
                <textarea
                    value={localText}
                    onChange={handleChange}
                    onPaste={handlePaste}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder ?? '여기에 텍스트를 입력하거나 붙여넣으세요...'}
                    disabled={disabled}
                    className="w-full h-32 px-3 py-2 bg-white border border-zinc-200/50 rounded-xl text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none disabled:bg-zinc-100 disabled:text-zinc-400"
                />
                <div className="absolute bottom-2 right-2 text-xs text-zinc-400">
                    {disabled ? '' : 'Ctrl+V / Cmd+V'}
                </div>
            </div>
            <button
                onClick={onSubmit}
                disabled={disabled || !localText.trim()}
                className="mt-3 w-full px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
                {buttonText || '제출'}
            </button>
        </div>
    );
}
