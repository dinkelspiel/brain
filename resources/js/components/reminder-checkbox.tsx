import { useFinishReminder } from '@/hooks/use-reminders';
import { cn } from '@/lib/utils';
import type { Reminder } from '@/types';

export function ReminderCheckbox({
    reminder,
    className,
}: {
    reminder: Reminder;
    className?: string;
}) {
    const finishReminder = useFinishReminder();

    return (
        <input
            type="checkbox"
            checked={reminder.completed_at !== null}
            onChange={(event) =>
                finishReminder.mutate({
                    id: reminder.id,
                    isFinished: event.target.checked,
                })
            }
            aria-label={`Finish ${reminder.title}`}
            className={cn(
                'size-3.5 shrink-0 cursor-pointer accent-mauve-800 dark:accent-mauve-300',
                className,
            )}
        />
    );
}
