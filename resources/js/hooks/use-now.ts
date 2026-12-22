import { useEffect, useState } from 'react';

/**
 * The current time, refreshed every interval.
 */
export function useNow(intervalMs: number): Date {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const interval = window.setInterval(
            () => setNow(new Date()),
            intervalMs,
        );

        return () => window.clearInterval(interval);
    }, [intervalMs]);

    return now;
}
