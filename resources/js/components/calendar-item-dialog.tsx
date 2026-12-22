import { useState } from 'react';
import { EventForm } from '@/components/event-dialog';
import { FormDialog } from '@/components/form-dialog';
import { ReminderForm } from '@/components/reminder-dialog';
import type { CalendarItem } from '@/lib/events';
import { reminderInput } from '@/lib/reminders';
import { cn } from '@/lib/utils';
import type { EventInput } from '@/types';

const KINDS = [
    { kind: 'event', label: 'Event' },
    { kind: 'reminder', label: 'Reminder' },
] as const;

/**
 * Edits an event or reminder of the calendar, or creates one for a selected interval.
 */
export function CalendarItemDialog({
    item,
    initial,
    open,
    onClose,
}: {
    item?: CalendarItem;
    initial?: Partial<EventInput>;
    open: boolean;
    onClose: () => void;
}) {
    let label = 'New event or reminder';

    if (item) {
        label = item.reminder ? 'Edit reminder' : 'Edit event';
    }

    return (
        <FormDialog open={open} label={label} onClose={onClose}>
            {item?.reminder && (
                <ReminderForm reminder={item.reminder} onClose={onClose} />
            )}
            {item && !item.reminder && (
                <EventForm event={item} onClose={onClose} />
            )}
            {!item && <NewItemForm initial={initial} onClose={onClose} />}
        </FormDialog>
    );
}

function NewItemForm({
    initial,
    onClose,
}: {
    initial?: Partial<EventInput>;
    onClose: () => void;
}) {
    const [kind, setKind] = useState<'event' | 'reminder'>('event');
    const [draft, setDraft] = useState<Partial<EventInput>>({});
    const values = { ...initial, ...draft };

    return (
        <>
            <div className="flex px-3 pt-3">
                {KINDS.map((item) => (
                    <button
                        key={item.kind}
                        type="button"
                        onClick={() => setKind(item.kind)}
                        aria-pressed={kind === item.kind}
                        className={cn(
                            'border border-mauve-300 px-2 py-0.5 text-xs not-first:-ml-px first:rounded-l-sm last:rounded-r-sm dark:border-mauve-700',
                            kind === item.kind
                                ? 'bg-mauve-800 text-white dark:bg-mauve-800 dark:text-mauve-50'
                                : 'bg-mauve-50 text-mauve-950 hover:bg-mauve-100 dark:bg-mauve-900 dark:text-mauve-100 dark:hover:bg-mauve-800',
                        )}
                    >
                        {item.label}
                    </button>
                ))}
            </div>
            {kind === 'event' ? (
                <EventForm
                    initial={values}
                    onDraft={setDraft}
                    onClose={onClose}
                />
            ) : (
                <ReminderForm
                    initial={reminderInput(values)}
                    onDraft={setDraft}
                    onClose={onClose}
                />
            )}
        </>
    );
}
