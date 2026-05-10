import { useEffect } from 'react';

interface UseUndoRedoShortcutOptions {
    onUndo: () => void;
    onRedo: () => void;
    enabled?: boolean;
}

export function useUndoRedoShortcut({
    onUndo,
    onRedo,
    enabled = true,
}: UseUndoRedoShortcutOptions) {
    useEffect(() => {
        if (!enabled) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            // 입력 필드에 포커스 중일 때는 무시
            const target = e.target as HTMLElement;
            if (
                target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.isContentEditable
            ) {
                return;
            }

            const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
            const isCmdOrCtrl = isMac ? e.metaKey : e.ctrlKey;

            if (isCmdOrCtrl) {
                // Cmd/Ctrl + Z → Undo
                if (e.key === 'z' && !e.shiftKey) {
                    e.preventDefault();
                    onUndo();
                }
                // Cmd/Ctrl + Shift + Z 또는 Cmd/Ctrl + Y → Redo
                else if ((e.key === 'z' && e.shiftKey) || e.key === 'y') {
                    e.preventDefault();
                    onRedo();
                }
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [onUndo, onRedo, enabled]);
}
