import { Header } from './Header.js';

interface AppLayoutProps {
    leftPanel: React.ReactNode;
    rightPanel: React.ReactNode;
}

export function AppLayout({ leftPanel, rightPanel }: AppLayoutProps) {
    return (
        <div className="flex flex-col overflow-hidden" style={{ width: '100%', height: '100dvh' }}>
            <Header />

            <div className="flex flex-1 overflow-hidden">
                {/* Left Panel - 340px on desktop, full width on mobile */}
                <aside
                    className="shrink-0 border-r overflow-y-auto w-full md:w-[340px]"
                    style={{
                        backgroundColor: 'var(--color-surface)',
                        borderColor: 'var(--color-border)',
                    }}
                >
                    {leftPanel}
                </aside>

                {/* Right Panel - hidden on mobile, flex-1 on desktop */}
                <main
                    className="flex-1 overflow-hidden max-md:hidden"
                    style={{ backgroundColor: 'var(--color-bg)' }}
                >
                    {rightPanel}
                </main>
            </div>
        </div>
    );
}
