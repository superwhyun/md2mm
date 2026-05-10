import { useEffect, useCallback } from 'react';
import { X, Copy, Check } from '@phosphor-icons/react';
import { useState } from 'react';

interface RawDataModalProps {
    isOpen: boolean;
    onClose: () => void;
    rawData: string | null;
}

export function RawDataModal({ isOpen, onClose, rawData }: RawDataModalProps) {
    const [copied, setCopied] = useState(false);

    // 모달 닫힐 때 copied 상태 초기화
    useEffect(() => {
        if (!isOpen) {
            setCopied(false);
        }
    }, [isOpen]);

    // Esc 키 핸들러
    const handleKeyDown = useCallback(
        (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        },
        [onClose]
    );

    useEffect(() => {
        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
            return () => document.removeEventListener('keydown', handleKeyDown);
        }
    }, [isOpen, handleKeyDown]);

    const handleBackdropClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    const handleCopy = async () => {
        if (!rawData) return;
        try {
            await navigator.clipboard.writeText(rawData);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy text: ', err);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={handleBackdropClick}
        >
            <div className="w-full max-w-3xl max-h-[80vh] flex flex-col bg-white rounded-[2.5rem] shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200/50">
                    <h2 className="text-lg font-semibold tracking-tight text-zinc-900 flex items-center gap-2">
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <polyline points="16 18 22 12 16 6"></polyline>
                            <polyline points="8 6 2 12 8 18"></polyline>
                        </svg>
                        합성된 데이터 원본
                    </h2>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={handleCopy}
                            disabled={!rawData}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-zinc-600 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {copied ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}
                            {copied ? '복사됨' : '복사'}
                        </button>
                        <button
                            onClick={onClose}
                            className="p-2 rounded-lg hover:bg-zinc-100 transition-colors"
                        >
                            <X size={20} className="text-zinc-500" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 flex-1 overflow-auto bg-zinc-50">
                    {rawData ? (
                        <pre className="text-sm font-mono text-zinc-800 whitespace-pre-wrap break-words">
                            {rawData}
                        </pre>
                    ) : (
                        <div className="h-full flex items-center justify-center text-zinc-500 text-sm">
                            아직 합성된 데이터가 없습니다.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
