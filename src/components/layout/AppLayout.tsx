import { Header } from './Header.js';

interface AppLayoutProps {
    leftPanel: React.ReactNode;
    rightPanel: React.ReactNode;
}

export function AppLayout({ leftPanel, rightPanel }: AppLayoutProps) {
    return (
        <div className="flex flex-col" style={{ width: '100%', minHeight: '100dvh' }}>
            <Header />

            <div className="flex flex-1 overflow-hidden">
                {/* Left Panel - always 340px on desktop, full width on mobile */}
                <aside
                    className="shrink-0 border-r overflow-y-auto w-full md:w-[var(--panel-width)]"
                    style={{
                        backgroundColor: 'var(--color-surface)',
                        borderColor: 'var(--color-border)',
                    }}
                >
                    {leftPanel}
                </aside>

                {/* Right Panel - visible on desktop */}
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
