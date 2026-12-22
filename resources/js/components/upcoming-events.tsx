import { Link } from '@inertiajs/react';
import { useEvents } from '@/hooks/use-events';
import { useNow } from '@/hooks/use-now';
import {
    formatCountdown,
    formatEventDate,
    hasPassed,
    toDateString,
} from '@/lib/events';
import { calendar } from '@/routes';

/**
 * Every event that has not ended yet, the first one to start on top.
 */
export function UpcomingEvents() {
    const now = useNow(1000);
    const events = useEvents(toDateString(now));

    if (events.isError) {
        return (
            <p className="py-2 text-center text-red-700 dark:text-red-400">
                Could not load the events.
            </p>
        );
    }

    const upcoming = (events.data ?? []).filter(
        (event) => !hasPassed(event, now),
    );

    if (upcoming.length === 0) {
        return null;
    }

    return (
        <table className="mb-6 w-full">
            <thead>
                <tr className="border-b border-mauve-200 text-left text-xs dark:border-mauve-800">
                    <th className="px-2 py-1 font-bold">Upcoming event</th>
                    <th className="px-2 py-1 text-right font-bold">Date</th>
                    <th className="px-2 py-1 text-right font-bold">
                        Countdown
                    </th>
                </tr>
            </thead>
            <tbody className="divide-y divide-mauve-100 dark:divide-mauve-900">
                {upcoming.map((event) => (
                    <tr
                        key={event.id}
                        className="hover:bg-mauve-50 dark:hover:bg-mauve-900"
                    >
                        <td className="px-2 py-1">
                            <Link
                                href={calendar.url({
                                    query: { event: event.id },
                                })}
                                className="text-mauve-800 hover:underline dark:text-mauve-300"
                            >
                                {event.title}
                            </Link>
                        </td>
                        <td className="px-2 py-1 text-right font-mono text-xs text-mauve-600 dark:text-mauve-400">
                            {formatEventDate(event)}
                        </td>
                        <td className="px-2 py-1 text-right font-mono text-xs whitespace-nowrap text-mauve-600 dark:text-mauve-400">
                            {formatCountdown(event, now)}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
