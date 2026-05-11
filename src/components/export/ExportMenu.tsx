import { useRef } from 'react';
import { Upload, FileText, Code } from '@phosphor-icons/react';
import { useStore } from '../../store/index.js';
import { mindMapToMarkdown } from '../../lib/export/toMarkdown.js';
import { markdownToMindMap } from '../../lib/export/fromMarkdown.js';
import { exportSession, importSession } from '../../lib/export/session.js';
import { downloadText } from '../../lib/export/download.js';
import { toast } from '../../lib/toast.js';
import type { MindMapData } from '../../types/index.js';

interface ExportMenuProps {
    isOpen: boolean;
    onClose: () => void;
}

function getShortcutModifier(): string {
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    return isMac ? '⌘' : 'Ctrl';
}

export function ExportMenu({ isOpen, onClose }: ExportMenuProps) {
    const { data, setMindMap } = useStore();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const mdInputRef = useRef<HTMLInputElement>(null);
    const mod = getShortcutModifier();

    const formatDate = () => {
        const now = new Date();
        return now.toISOString().split('T')[0];
    };

    const handleExportMarkdown = () => {
        if (!data) {
            toast.error('내보낼 마인드맵이 없습니다.');
            return;
        }
        const markdown = mindMapToMarkdown(data);
        downloadText(markdown, `mindmap-${formatDate()}.md`, 'text/markdown');
        toast.success('Markdown 파일이 다운로드되었습니다.');
        onClose();
    };

    const handleExportJSON = () => {
        if (!data) {
            toast.error('내보낼 마인드맵이 없습니다.');
            return;
        }
        const json = exportSession(data);
        downloadText(json, `llm-mindmap-${formatDate()}.json`, 'application/json');
        toast.success('세션 파일이 다운로드되었습니다.');
        onClose();
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleImportMdClick = () => {
        mdInputRef.current?.click();
    };

    const handleMdFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (data) {
            const confirmed = window.confirm(
                '현재 작업이 대체됩니다. 계속하시겠습니까?'
            );
            if (!confirmed) {
                e.target.value = '';
                return;
            }
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const content = event.target?.result as string;
                const mindmapData = markdownToMindMap(content);
                setMindMap(mindmapData);
                toast.success('마인드맵을 불러왔습니다.');
                onClose();
            } catch (err) {
                toast.error(err instanceof Error ? err.message : '올바른 마인드맵 Markdown 형식이 아닙니다.');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (data) {
            const confirmed = window.confirm(
                '현재 작업이 대체됩니다. 계속하시겠습니까?'
            );
            if (!confirmed) {
                e.target.value = '';
                return;
            }
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const content = event.target?.result as string;
                const session = importSession(content);
                setMindMap(session.mindmap as MindMapData);
                toast.success('세션을 불러왔습니다.');
                onClose();
            } catch {
                toast.error('올바른 세션 파일이 아닙니다.');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    if (!isOpen) return null;

    return (
        <>
            <div
                className="fixed inset-0 z-[999]"
                onClick={onClose}
            />

            <div className="absolute top-full right-0 mt-2 bg-white border border-zinc-200/50 rounded-xl shadow-[0_8px_24px_-8px_rgba(0,0,0,0.15)] py-1 min-w-[220px] z-[1000]">
                <button
                    onClick={handleExportMarkdown}
                    className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                >
                    <span className="flex items-center gap-3">
                        <FileText size={18} className="text-zinc-500" />
                        Markdown로 내보내기
                    </span>
                    <span className="text-xs text-zinc-400">{mod}⇧E</span>
                </button>
                <button
                    onClick={handleExportJSON}
                    className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                >
                    <span className="flex items-center gap-3">
                        <Code size={18} className="text-zinc-500" />
                        JSON으로 저장
                    </span>
                    <span className="text-xs text-zinc-400">{mod}S</span>
                </button>

                <div className="my-1 border-t border-zinc-200/50" />

                <button
                    onClick={handleImportMdClick}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                >
                    <Upload size={18} className="text-zinc-500" />
                    Markdown에서 불러오기
                </button>
                <button
                    onClick={handleImportClick}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                >
                    <Upload size={18} className="text-zinc-500" />
                    JSON에서 불러오기
                </button>
            </div>

            <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="hidden"
            />
            <input
                ref={mdInputRef}
                type="file"
                accept=".md"
                onChange={handleMdFileChange}
                className="hidden"
            />
        </>
    );
}
