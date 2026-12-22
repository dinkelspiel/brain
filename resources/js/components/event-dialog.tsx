import { useState } from 'react';
import type { FormEvent } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { FormField, FormTextarea } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { useDeleteEvent, useSaveEvent } from '@/hooks/use-events';
import { ApiError } from '@/lib/api';
import { toDateString } from '@/lib/events';
import type { CalendarEvent, EventInput } from '@/types';

type EventFormProps = {
    event?: CalendarEvent;
    /** What a new event starts out with. */
    initial?: Partial<EventInput>;
    onClose: () => void;
    onSaved?: (event: CalendarEvent) => void;
    onDeleted?: () => void;
    /** Called with the text while it is typed. */
    onDraft?: (draft: { title: string; description: string }) => void;
};

/**
 * Creates an event, or edits the given one.
 */
export function EventDialog({
    open,
    ...props
}: EventFormProps & { open: boolean }) {
    return (
        <FormDialog
            open={open}
            label={props.event ? 'Edit event' : 'New event'}
            onClose={props.onClose}
        >
            <EventForm {...props} />
        </FormDialog>
    );
}

export function EventForm({
    event,
    initial,
    onClose,
    onSaved,
    onDeleted,
    onDraft,
}: EventFormProps) {
    const values = event ?? initial;
    const saveEvent = useSaveEvent(event?.id);
    const deleteEvent = useDeleteEvent();
    const [title, setTitle] = useState(values?.title ?? '');
    const [description, setDescription] = useState(values?.description ?? '');
    const [startDate, setStartDate] = useState(
        values?.start_date ?? toDateString(new Date()),
    );
    const [startTime, setStartTime] = useState(values?.start_time ?? '');
    const [endDate, setEndDate] = useState(values?.end_date ?? '');
    const [endTime, setEndTime] = useState(values?.end_time ?? '');

    const isPending = saveEvent.isPending || deleteEvent.isPending;
    const errors =
        saveEvent.error instanceof ApiError ? saveEvent.error.errors : {};

    function submit(formEvent: FormEvent<HTMLFormElement>) {
        formEvent.preventDefault();

        if (isPending) {
            return;
        }

        saveEvent.mutate(
            {
                title,
                description: description || null,
                start_date: startDate,
                start_time: startTime || null,
                end_date: endDate || null,
                end_time: endTime || null,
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
        if (!event || isPending) {
            return;
        }

        deleteEvent.mutate(event, {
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
                    label="Date"
                    type="date"
                    value={startDate}
                    onChange={(event) => setStartDate(event.target.value)}
                    error={errors.start_date?.[0]}
                />
                <FormField
                    label="From (optional)"
                    type="time"
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                    error={errors.start_time?.[0]}
                />
                <FormField
                    label="End date (optional)"
                    type="date"
                    min={startDate}
                    value={endDate}
                    onChange={(event) => setEndDate(event.target.value)}
                    error={errors.end_date?.[0]}
                />
                <FormField
                    label="To (optional)"
                    type="time"
                    value={endTime}
                    onChange={(event) => setEndTime(event.target.value)}
                    error={errors.end_time?.[0]}
                />
            </div>
            <div className="flex items-center gap-2">
                <Button type="submit" disabled={isPending}>
                    {event ? 'Save' : 'Create event'}
                </Button>
                <Button onClick={onClose}>Cancel</Button>
                {event && (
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
