import { useState } from 'react';
import { Gear, Download, Code } from '@phosphor-icons/react';
import { SettingsModal } from '../settings/SettingsModal.js';
import { ExportMenu } from '../export/ExportMenu.js';
import { RawDataModal } from '../raw-data/RawDataModal.js';
import { useStore } from '../../store/index.js';

export function Header() {
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
    const [isRawDataOpen, setIsRawDataOpen] = useState(false);
    const rawResponse = useStore((state) => state.rawResponse);

    return (
        <>
            <header
                className="flex items-center justify-between px-4 border-b shrink-0"
                style={{
                    height: 'var(--header-height)',
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                }}
            >
                <h1 className="text-lg font-semibold flex items-center gap-2 tracking-tight">
                    <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="text-blue-600"
                    >
                        <path
                            d="M12 2L2 7L12 12L22 7L12 2Z"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M2 17L12 22L22 17"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M2 12L12 17L22 12"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                    <span style={{ color: 'var(--color-text)' }}>LLM MindMap</span>
                </h1>

                <div className="flex items-center gap-1">
                    <button
                        onClick={() => setIsRawDataOpen(true)}
                        className="p-2 rounded-lg transition-all hover:bg-zinc-100 active:scale-[0.98]"
                        aria-label="View Raw Data"
                        style={{ color: 'var(--color-text-muted)' }}
                        title="합성된 데이터 원본 보기"
                    >
                        <Code size={20} weight="regular" />
                    </button>
                    <button
                        onClick={() => setIsSettingsOpen(true)}
                        className="p-2 rounded-lg transition-all hover:bg-zinc-100 active:scale-[0.98]"
                        aria-label="Settings"
                        style={{ color: 'var(--color-text-muted)' }}
                    >
                        <Gear size={20} weight="regular" />
                    </button>
                    <div className="relative">
                        <button
                            onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
                            className="p-2 rounded-lg transition-all hover:bg-zinc-100 active:scale-[0.98]"
                            aria-label="Export"
                            style={{ color: 'var(--color-text-muted)' }}
                        >
                            <Download size={20} weight="regular" />
                        </button>
                        <ExportMenu
                            isOpen={isExportMenuOpen}
                            onClose={() => setIsExportMenuOpen(false)}
                        />
                    </div>
                </div>
            </header>

            <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
            <RawDataModal
                isOpen={isRawDataOpen}
                onClose={() => setIsRawDataOpen(false)}
                rawData={rawResponse}
            />
        </>
    );
}
