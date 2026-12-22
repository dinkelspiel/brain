import { Link } from '@inertiajs/react';
import { NodeViewWrapper } from '@tiptap/react';
import type { ReactNodeViewProps } from '@tiptap/react';
import { useState } from 'react';
import {
    calendarNodeUrl,
    createCalendarNode,
} from '@/components/editor-calendar-node';
import { EventDialog } from '@/components/event-dialog';
import { isNotFound, useEvent } from '@/hooks/use-events';
import { useNow } from '@/hooks/use-now';
import { formatCountdown, formatEventDate } from '@/lib/events';
import { cn } from '@/lib/utils';
import type { CalendarEvent } from '@/types';

function Countdown({ event }: { event: CalendarEvent }) {
    const now = useNow(1000);

    return (
        <span className="shrink-0 font-mono text-sm whitespace-nowrap">
            {formatCountdown(event, now)}
        </span>
    );
}

function EditorEventView({
    node,
    selected,
    deleteNode,
    updateAttributes,
}: ReactNodeViewProps) {
    const id = node.attrs.id as number;
    const event = useEvent(id);
    const [isEditing, setIsEditing] = useState(false);

    const isDeleted = isNotFound(event.error);
    const data = isDeleted ? undefined : event.data;
    const title = data?.title ?? (node.attrs.title as string);

    let status = '';

    if (isDeleted) {
        status = 'Event deleted';
    } else if (event.isError) {
        status = 'Could not load the event.';
    }

    return (
        <NodeViewWrapper
            className={cn(
                'w-full rounded-sm border bg-mauve-50 px-3 py-2 text-sm leading-6 dark:bg-mauve-900',
                selected
                    ? 'border-mauve-700 dark:border-mauve-300'
                    : 'border-mauve-200 dark:border-mauve-800',
            )}
        >
            <div className="flex items-baseline gap-3">
                <span
                    className={cn(
                        'min-w-0 flex-1 text-base font-semibold break-words dark:text-mauve-50',
                        isDeleted && 'line-through opacity-70',
                    )}
                >
                    {title}
                </span>
                {data && <Countdown event={data} />}
            </div>
            {data?.description && (
                <p className="break-words whitespace-pre-wrap">
                    {data.description}
                </p>
            )}
            <div className="flex items-baseline gap-3 text-xs text-mauve-600 dark:text-mauve-400">
                <span className="min-w-0 flex-1 font-mono">
                    {data ? (
                        <Link href={calendarNodeUrl('event', id)}>
                            {formatEventDate(data)}
                        </Link>
                    ) : (
                        status
                    )}
                </span>
                {data && (
                    <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="hover:underline"
                    >
                        edit
                    </button>
                )}
                <button
                    type="button"
                    onClick={deleteNode}
                    aria-label={`Remove ${title} from the document`}
                    className="opacity-70 hover:opacity-100"
                >
                    ×
                </button>
            </div>
            {data && (
                <EventDialog
                    event={data}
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

export const EditorEvent = createCalendarNode('event', EditorEventView);
