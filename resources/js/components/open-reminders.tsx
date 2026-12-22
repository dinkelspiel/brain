import { Link } from '@inertiajs/react';
import { ReminderCheckbox } from '@/components/reminder-checkbox';
import { useNow } from '@/hooks/use-now';
import { useReminders } from '@/hooks/use-reminders';
import {
    formatDeadline,
    formatReminderStatus,
    isUnfinished,
} from '@/lib/reminders';
import { cn } from '@/lib/utils';
import { calendar } from '@/routes';

/**
 * Every reminder that still has to be done, the ones past their deadline on top.
 */
export function OpenReminders() {
    const now = useNow(1000);
    const reminders = useReminders({ isOpen: true });

    if (reminders.isError) {
        return (
            <p className="py-2 text-center text-red-700 dark:text-red-400">
                Could not load the reminders.
            </p>
        );
    }

    const open = (reminders.data ?? [])
        .filter((reminder) => !reminder.completed_at)
        .toSorted(
            (a, b) =>
                Number(isUnfinished(b, now)) - Number(isUnfinished(a, now)),
        );

    if (open.length === 0) {
        return null;
    }

    return (
        <table className="mb-6 w-full">
            <thead>
                <tr className="border-b border-mauve-200 text-left text-xs dark:border-mauve-800">
                    <th className="px-2 py-1 font-bold">Reminder</th>
                    <th className="px-2 py-1 text-right font-bold">Deadline</th>
                    <th className="px-2 py-1 text-right font-bold">Status</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-mauve-100 dark:divide-mauve-900">
                {open.map((reminder) => (
                    <tr
                        key={reminder.id}
                        className="hover:bg-mauve-50 dark:hover:bg-mauve-900"
                    >
                        <td className="px-2 py-1">
                            <div className="flex items-center gap-2">
                                <ReminderCheckbox reminder={reminder} />
                                <Link
                                    href={calendar.url({
                                        query: { reminder: reminder.id },
                                    })}
                                    className="text-mauve-800 hover:underline dark:text-mauve-300"
                                >
                                    {reminder.title}
                                </Link>
                            </div>
                        </td>
                        <td className="px-2 py-1 text-right font-mono text-xs text-mauve-600 dark:text-mauve-400">
                            {formatDeadline(reminder)}
                        </td>
                        <td
                            className={cn(
                                'px-2 py-1 text-right font-mono text-xs whitespace-nowrap',
                                isUnfinished(reminder, now)
                                    ? 'text-red-700 dark:text-red-400'
                                    : 'text-mauve-600 dark:text-mauve-400',
                            )}
                        >
                            {formatReminderStatus(reminder, now)}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
