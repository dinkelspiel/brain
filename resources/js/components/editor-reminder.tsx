import { Link } from '@inertiajs/react';
import { NodeViewWrapper } from '@tiptap/react';
import type { ReactNodeViewProps } from '@tiptap/react';
import { useState } from 'react';
import {
    calendarNodeUrl,
    createCalendarNode,
} from '@/components/editor-calendar-node';
import { ReminderCheckbox } from '@/components/reminder-checkbox';
import { ReminderDialog } from '@/components/reminder-dialog';
import { isNotFound } from '@/hooks/use-events';
import { useNow } from '@/hooks/use-now';
import { useReminder } from '@/hooks/use-reminders';
import {
    formatDeadline,
    formatReminderStatus,
    isUnfinished,
} from '@/lib/reminders';
import { cn } from '@/lib/utils';
import type { Reminder } from '@/types';

function Status({ reminder }: { reminder: Reminder }) {
    const now = useNow(1000);

    return (
        <span
            className={cn(
                'shrink-0 whitespace-nowrap',
                isUnfinished(reminder, now) && 'text-red-700 dark:text-red-400',
            )}
        >
            {formatReminderStatus(reminder, now)}
        </span>
    );
}

function EditorReminderView({
    node,
    selected,
    deleteNode,
    updateAttributes,
}: ReactNodeViewProps) {
    const id = node.attrs.id as number;
    const reminder = useReminder(id);
    const [isEditing, setIsEditing] = useState(false);

    const isDeleted = isNotFound(reminder.error);
    const data = isDeleted ? undefined : reminder.data;
    const title = data?.title ?? (node.attrs.title as string);

    let error = '';

    if (isDeleted) {
        error = 'Reminder deleted';
    } else if (reminder.isError) {
        error = 'Could not load the reminder.';
    }

    return (
        <NodeViewWrapper
            className={cn(
                'flex w-full flex-wrap items-center gap-x-3 border-y py-1 font-mono text-xs text-mauve-600 dark:text-mauve-400',
                selected
                    ? 'border-mauve-700 dark:border-mauve-300'
                    : 'border-mauve-200 dark:border-mauve-800',
            )}
        >
            {data && <ReminderCheckbox reminder={data} />}
            <span
                className={cn(
                    'min-w-32 flex-1 font-sans text-base break-words text-mauve-950 dark:text-mauve-100',
                    (isDeleted || data?.completed_at) &&
                        'line-through opacity-70',
                )}
            >
                {title}
            </span>
            {data ? (
                <>
                    <Link href={calendarNodeUrl('reminder', id)}>
                        {formatDeadline(data)}
                    </Link>
                    <Status reminder={data} />
                    <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="font-sans hover:underline"
                    >
                        edit
                    </button>
                </>
            ) : (
                error
            )}
            <button
                type="button"
                onClick={deleteNode}
                aria-label={`Remove ${title} from the document`}
                className="opacity-70 hover:opacity-100"
            >
                ×
            </button>
            {data && (
                <ReminderDialog
                    reminder={data}
                    open={isEditing}
                    onClose={() => setIsEditing(false)}
                    onSaved={(saved) =>
                        updateAttributes({ title: saved.title })
                    }
                    onDeleted={deleteNode}
                />
            )}
        </NodeViewWrapper>
    );
}

export const EditorReminder = createCalendarNode(
    'reminder',
    EditorReminderView,
);
