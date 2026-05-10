import { Toaster } from 'react-hot-toast';
import { AppLayout } from './components/layout/AppLayout.js';
import { LeftPanel } from './components/layout/LeftPanel.js';
import { RightPanel } from './components/layout/RightPanel.js';
import { ErrorBoundary } from './components/ui/ErrorBoundary.js';
import { useBeforeUnload } from './hooks/useBeforeUnload.js';
import { useExportShortcuts } from './hooks/useExportShortcuts.js';
import { useStore } from './store/index.js';

function AppInner() {
    const { isDirty } = useStore();

    // 미저장 경고 (beforeunload)
    useBeforeUnload(isDirty);

    // Export 단축키 (Cmd+S, Cmd+Shift+E)
    useExportShortcuts();

    return (
        <AppLayout
            leftPanel={<LeftPanel />}
            rightPanel={<RightPanel />}
        />
    );
}

function App() {
    return (
        <ErrorBoundary>
            <AppInner />
            <Toaster
                position="top-right"
                toastOptions={{
                    style: {
                        background: '#ffffff',
                        border: '1px solid rgba(161, 161, 170, 0.3)',
                        borderRadius: '0.75rem',
                        boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.1)',
                        fontFamily: 'Geist, sans-serif',
                        fontSize: '14px',
                    },
                    success: {
                        iconTheme: {
                            primary: '#2563eb',
                            secondary: '#ffffff',
                        },
                    },
                    error: {
                        iconTheme: {
                            primary: '#dc2626',
                            secondary: '#ffffff',
                        },
                    },
                }}
            />
        </ErrorBoundary>
    );
}

export default App;
