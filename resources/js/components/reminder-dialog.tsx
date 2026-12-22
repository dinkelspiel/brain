import { useState } from 'react';
import type { FormEvent } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { FormField, FormTextarea } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { useDeleteReminder, useSaveReminder } from '@/hooks/use-reminders';
import { ApiError } from '@/lib/api';
import { toDateString } from '@/lib/events';
import type { Reminder, ReminderInput } from '@/types';

type ReminderFormProps = {
    reminder?: Reminder;
    /** What a new reminder starts out with. */
    initial?: Partial<ReminderInput>;
    onClose: () => void;
    onSaved?: (reminder: Reminder) => void;
    onDeleted?: () => void;
    /** Called with the text while it is typed. */
    onDraft?: (draft: { title: string; description: string }) => void;
};

/**
 * Creates a reminder, or edits the given one.
 */
export function ReminderDialog({
    open,
    ...props
}: ReminderFormProps & { open: boolean }) {
    return (
        <FormDialog
            open={open}
            label={props.reminder ? 'Edit reminder' : 'New reminder'}
            onClose={props.onClose}
        >
            <ReminderForm {...props} />
        </FormDialog>
    );
}

export function ReminderForm({
    reminder,
    initial,
    onClose,
    onSaved,
    onDeleted,
    onDraft,
}: ReminderFormProps) {
    const values = reminder ?? initial;
    const saveReminder = useSaveReminder(reminder?.id);
    const deleteReminder = useDeleteReminder();
    const [title, setTitle] = useState(values?.title ?? '');
    const [description, setDescription] = useState(values?.description ?? '');
    const [dueDate, setDueDate] = useState(
        values?.due_date ?? toDateString(new Date()),
    );
    const [dueTime, setDueTime] = useState(values?.due_time ?? '');

    const isPending = saveReminder.isPending || deleteReminder.isPending;
    const errors =
        saveReminder.error instanceof ApiError ? saveReminder.error.errors : {};

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (isPending) {
            return;
        }

        saveReminder.mutate(
            {
                title,
                description: description || null,
                due_date: dueDate,
                due_time: dueTime || null,
            },
            {
                onSuccess: (saved) => {
                    onSaved?.(saved);
                    onClose();
                },
            },
        );
    }

    function remove() {
        if (!reminder || isPending) {
            return;
        }

        deleteReminder.mutate(reminder, {
            onSuccess: () => {
                onDeleted?.();
                onClose();
            },
        });
    }

    return (
        <form onSubmit={submit} noValidate className="space-y-3 p-3">
            <FormField
                label="Title"
                autoFocus
                value={title}
                onChange={(event) => {
                    setTitle(event.target.value);
                    onDraft?.({ title: event.target.value, description });
                }}
                error={errors.title?.[0]}
                autoComplete="off"
            />
            <FormTextarea
                label="Description"
                rows={3}
                value={description}
                onChange={(event) => {
                    setDescription(event.target.value);
                    onDraft?.({ title, description: event.target.value });
                }}
                error={errors.description?.[0]}
            />
            <div className="grid grid-cols-2 gap-3">
                <FormField
                    label="Deadline"
                    type="date"
                    value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)}
                    error={errors.due_date?.[0]}
                />
                <FormField
                    label="Time (optional)"
                    type="time"
                    value={dueTime}
                    onChange={(event) => setDueTime(event.target.value)}
                    error={errors.due_time?.[0]}
                />
            </div>
            <div className="flex items-center gap-2">
                <Button type="submit" disabled={isPending}>
                    {reminder ? 'Save' : 'Create reminder'}
                </Button>
                <Button onClick={onClose}>Cancel</Button>
                {reminder && (
                    <Button
                        onClick={remove}
                        disabled={isPending}
                        className="ml-auto text-red-700 dark:text-red-400"
                    >
                        Delete
                    </Button>
                )}
            </div>
        </form>
    );
}
