import { useEffect, useState } from 'react';

export function useRateLimitCountdown(
    retryAfter: number | undefined,
    onComplete: () => void
): number | null {
    const [remaining, setRemaining] = useState<number | null>(
        retryAfter ?? null
    );

    useEffect(() => {
        if (retryAfter === undefined || retryAfter <= 0) {
            setRemaining(null);
            return;
        }

        setRemaining(retryAfter);

        const interval = setInterval(() => {
            setRemaining((prev) => {
                if (prev === null || prev <= 1) {
                    clearInterval(interval);
                    onComplete();
                    return null;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [retryAfter, onComplete]);

    return remaining;
}
