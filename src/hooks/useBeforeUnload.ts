import { useEffect } from 'react';

export function useBeforeUnload(isDirty: boolean): void {
    useEffect(() => {
        if (!isDirty) return;

        const handler = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            // 레거시 브라우저 지원
            e.returnValue = '';
        };

        window.addEventListener('beforeunload', handler);

        return () => {
            window.removeEventListener('beforeunload', handler);
        };
    }, [isDirty]);
}
