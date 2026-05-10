import { Toaster } from 'react-hot-toast';
import { AppLayout } from './components/layout/AppLayout';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { EmptyState } from './components/ui/EmptyState';

function App() {
    const handleSettingsClick = () => {
        console.log('Settings clicked');
    };

    const handleExportClick = () => {
        console.log('Export clicked');
    };

    return (
        <ErrorBoundary>
            <AppLayout
                onSettingsClick={handleSettingsClick}
                onExportClick={handleExportClick}
                leftPanel={
                    <EmptyState
                        variant="input"
                        title="LLM 결과를 붙여넣으세요"
                        description={[
                            '여러 모델의 답변을 취합해',
                            '마인드맵으로 만들어드립니다',
                        ]}
                    />
                }
                rightPanel={
                    <EmptyState
                        variant="mindmap"
                        title="마인드맵이 여기에 표시됩니다"
                        description={[
                            '왼쪽에 내용을 입력하고',
                            'Synthesize를 눌러주세요',
                        ]}
                    />
                }
            />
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
