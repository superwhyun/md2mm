import { Header } from './Header';

interface AppLayoutProps {
    leftPanel: React.ReactNode;
    rightPanel: React.ReactNode;
    onSettingsClick?: () => void;
    onExportClick?: () => void;
}

export function AppLayout({
    leftPanel,
    rightPanel,
    onSettingsClick,
    onExportClick,
}: AppLayoutProps) {
    return (
        <div
            className="flex flex-col"
            style={{ width: '100%', minHeight: '100dvh' }}
        >
            <Header onSettingsClick={onSettingsClick} onExportClick={onExportClick} />

            <div className="flex flex-1 overflow-hidden">
                {/* Left Panel - Desktop */}
                <aside
                    className="shrink-0 border-r overflow-y-auto hidden md:block"
                    style={{
                        width: 'var(--panel-width)',
                        backgroundColor: 'var(--color-surface)',
                        borderColor: 'var(--color-border)',
                    }}
                >
                    {leftPanel}
                </aside>

                {/* Left Panel - Mobile (shown when no mindmap) */}
                <aside
                    className="shrink-0 border-r overflow-y-auto md:hidden w-full"
                    style={{
                        backgroundColor: 'var(--color-surface)',
                        borderColor: 'var(--color-border)',
                    }}
                >
                    {leftPanel}
                </aside>

                {/* Right Panel - Desktop only */}
                <main
                    className="flex-1 overflow-hidden hidden md:block"
                    style={{ backgroundColor: 'var(--color-bg)' }}
                >
                    {rightPanel}
                </main>
            </div>
        </div>
    );
}
