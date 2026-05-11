import { useEffect } from 'react';
import { useStore } from '../store/index.js';
import { mindMapToMarkdown } from '../lib/export/toMarkdown.js';
import { exportSession } from '../lib/export/session.js';
import { downloadText } from '../lib/export/download.js';

export function useExportShortcuts(): void {
    const { data } = useStore();

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            if (
                target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.isContentEditable
            ) {
                return;
            }

            const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
            const mod = isMac ? e.metaKey : e.ctrlKey;

            if (!data) return;

            if (mod) {
                if (e.key === 's' && !e.shiftKey) {
                    e.preventDefault();
                    const json = exportSession(data);
                    const date = new Date().toISOString().split('T')[0];
                    downloadText(json, `llm-mindmap-${date}.json`, 'application/json');
                }
                else if (e.key === 'E' && e.shiftKey) {
                    e.preventDefault();
                    const markdown = mindMapToMarkdown(data);
                    const date = new Date().toISOString().split('T')[0];
                    downloadText(markdown, `mindmap-${date}.md`, 'text/markdown');
                }
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [data]);
}
