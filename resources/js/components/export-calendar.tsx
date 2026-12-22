import { useRef } from 'react';
import { toast } from 'sonner';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { useCalendarFeed } from '@/hooks/use-calendar-feed';

/**
 * Opens a dialog with the link other calendars can subscribe to.
 */
export function ExportCalendar() {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const feed = useCalendarFeed();
    const url = feed.data?.url;

    function open() {
        feed.mutate();
        dialogRef.current?.showModal();
    }

    async function copy() {
        try {
            await navigator.clipboard.writeText(url ?? '');
            toast.success('Link copied');
        } catch {
            toast.error('Could not copy the link');
        }
    }

    return (
        <>
            <Button size="sm" onClick={open}>
                Export calendar
            </Button>
            <dialog
                ref={dialogRef}
                aria-label="Export calendar"
                onMouseDown={(event) => {
                    if (event.target === event.currentTarget) {
                        dialogRef.current?.close();
                    }
                }}
                className="mx-auto mt-[12vh] mb-auto w-full max-w-xl rounded-sm border border-mauve-300 bg-white p-0 text-sm text-mauve-950 backdrop:bg-mauve-950/30 dark:border-mauve-700 dark:bg-mauve-950 dark:text-mauve-100 dark:backdrop:bg-black/50"
            >
                <div className="space-y-3 p-3">
                    <FormField
                        label="iCal link"
                        readOnly
                        value={url ?? ''}
                        onFocus={(event) => event.target.select()}
                        error={
                            feed.isError
                                ? 'Could not load the link.'
                                : undefined
                        }
                    />
                    <p className="text-xs text-mauve-600 dark:text-mauve-400">
                        Anyone with this link can see all events.
                    </p>
                    <div className="flex gap-2">
                        <Button onClick={copy} disabled={!url}>
                            Copy link
                        </Button>
                        <Button onClick={() => dialogRef.current?.close()}>
                            Close
                        </Button>
                    </div>
                </div>
            </dialog>
        </>
    );
}
