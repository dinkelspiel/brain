import { Head, usePage } from '@inertiajs/react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { CalendarItemDialog } from '@/components/calendar-item-dialog';
import { ExportCalendar } from '@/components/export-calendar';
import { ReminderCheckbox } from '@/components/reminder-checkbox';
import { Button } from '@/components/ui/button';
import { useEvent, useEvents, useMoveEvent } from '@/hooks/use-events';
import { useNow } from '@/hooks/use-now';
import {
    useMoveReminder,
    useReminder,
    useReminders,
} from '@/hooks/use-reminders';
import type { CalendarView } from '@/lib/calendar';
import {
    HOURS,
    formatHour,
    isSameDay,
    isSameMonth,
    monthWeeks,
    periodTitle,
    shiftDate,
    shortMonthFormat,
    startOfDay,
    weekDays,
    weekNumber,
    weekdayFormat,
} from '@/lib/calendar';
import {
    dayInterval,
    eventToItem,
    isAllDay,
    isOnDay,
    layoutDay,
    moveByDays,
    moveByMinutes,
    parseDate,
    resizeEvent,
    timedInterval,
    toDateString,
} from '@/lib/events';
import type { CalendarItem, EventEdge } from '@/lib/events';
import { isUnfinished, itemToReminder, reminderToItem } from '@/lib/reminders';
import { cn } from '@/lib/utils';
import type { EventInput, Reminder } from '@/types';

const VIEWS: { view: CalendarView; label: string; shortcut: string }[] = [
    { view: 'day', label: 'Day', shortcut: 'd' },
    { view: 'week', label: 'Week', shortcut: 'w' },
    { view: 'month', label: 'Month', shortcut: 'm' },
];

const HOUR_HEIGHT = 48;

const SCROLL_TO_HOUR = 7;

/** Dragging in the hour grid selects steps of 15 minutes. */
const SLOTS_PER_HOUR = 4;

const SLOT_MINUTES = 60 / SLOTS_PER_HOUR;

const SLOTS_PER_DAY = 24 * SLOTS_PER_HOUR;

/** Dragging this close to the top or bottom of the hour grid scrolls it. */
const SCROLL_EDGE = 24;

const MONTH_CELL_EVENTS = 3;

/**
 * The id in /calendar?event={id} or /calendar?reminder={id}, which documents link to.
 */
function linkedId(url: string, name: 'event' | 'reminder'): number | undefined {
    const id = Number(url.split(`?${name}=`)[1]);

    return Number.isInteger(id) && id > 0 ? id : undefined;
}

function visibleDays(date: Date, view: CalendarView): Date[] {
    if (view === 'month') {
        return monthWeeks(date).flat();
    }

    return view === 'week' ? weekDays(date) : [date];
}

function isTypingTarget(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
            target.closest('input, textarea, select, dialog') !== null)
    );
}

export default function CalendarIndex() {
    const now = useNow(60_000);
    const [view, setView] = useState<CalendarView>('week');
    const [today] = useState(() => startOfDay(new Date()));
    const [pickedDate, setDate] = useState<Date | null>(null);
    const [dialog, setDialog] = useState<{
        item?: CalendarItem;
        initial?: Partial<EventInput>;
    } | null>(null);
    const openItem = (item: CalendarItem) => setDialog({ item });
    const createItem = (initial: Partial<EventInput>) => setDialog({ initial });

    const { url } = usePage();
    const linkedEvent = useEvent(linkedId(url, 'event')).data;
    const linkedReminder = useReminder(linkedId(url, 'reminder')).data;
    const linkedDay = linkedEvent?.start_date ?? linkedReminder?.due_date;
    const [linkedDate, setLinkedDate] = useState<Date | null>(null);

    if (linkedDay && !linkedDate) {
        setLinkedDate(parseDate(linkedDay));
    }

    const date = pickedDate ?? linkedDate ?? today;
    const days = visibleDays(date, view);
    const from = toDateString(days[0]);
    const to = toDateString(days[days.length - 1]);
    const events = useEvents(from, to);
    const reminders = useReminders({ from, to });
    const items = [
        ...(events.data ?? []).map(eventToItem),
        ...(reminders.data ?? []).map(reminderToItem),
    ].toSorted((a, b) =>
        `${a.start_date} ${a.start_time ?? ''}`.localeCompare(
            `${b.start_date} ${b.start_time ?? ''}`,
        ),
    );

    const moveEvent = useMoveEvent();
    const moveReminder = useMoveReminder();
    const moveItem = (item: CalendarItem) =>
        item.reminder
            ? moveReminder.mutate(itemToReminder(item, item.reminder))
            : moveEvent.mutate(item);

    const goToday = () => setDate(startOfDay(new Date()));
    const goPrevious = () => setDate(shiftDate(date, view, -1));
    const goNext = () => setDate(shiftDate(date, view, 1));
    const openDay = (day: Date) => {
        setDate(day);
        setView('day');
    };

    const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
        if (
            event.defaultPrevented ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            isTypingTarget(event.target)
        ) {
            return;
        }

        const shortcutView = VIEWS.find(
            (item) => item.shortcut === event.key,
        )?.view;

        if (shortcutView) {
            setView(shortcutView);
        } else if (event.key === 't') {
            goToday();
        } else if (event.key === 'j' || event.key === 'n') {
            goNext();
        } else if (event.key === 'k' || event.key === 'p') {
            goPrevious();
        } else {
            return;
        }

        event.preventDefault();
    });

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => handleKeyDown(event);

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    return (
        <>
            <Head title="Calendar" />
            <div className="flex h-[calc(100vh-4rem)] min-h-96 flex-col">
                <div className="flex items-baseline gap-2 border-b border-mauve-200 pb-2 dark:border-mauve-800">
                    <Button size="sm" onClick={goToday}>
                        Today
                    </Button>
                    <div className="flex items-baseline">
                        <button
                            type="button"
                            onClick={goPrevious}
                            aria-label="Previous"
                            className="px-1.5 text-mauve-700 hover:text-mauve-950 dark:text-mauve-300 dark:hover:text-mauve-50"
                        >
                            &lsaquo;
                        </button>
                        <button
                            type="button"
                            onClick={goNext}
                            aria-label="Next"
                            className="px-1.5 text-mauve-700 hover:text-mauve-950 dark:text-mauve-300 dark:hover:text-mauve-50"
                        >
                            &rsaquo;
                        </button>
                    </div>
                    <span className="font-bold text-mauve-950 dark:text-mauve-50">
                        {periodTitle(date, view)}
                    </span>
                    <div className="ml-auto flex">
                        {VIEWS.map((item) => (
                            <button
                                key={item.view}
                                type="button"
                                onClick={() => setView(item.view)}
                                aria-pressed={view === item.view}
                                className={cn(
                                    'border border-mauve-300 px-2 py-0.5 text-xs not-first:-ml-px first:rounded-l-sm last:rounded-r-sm dark:border-mauve-700',
                                    view === item.view
                                        ? 'bg-mauve-800 text-white dark:bg-mauve-800 dark:text-mauve-50'
                                        : 'bg-mauve-50 text-mauve-950 hover:bg-mauve-100 dark:bg-mauve-900 dark:text-mauve-100 dark:hover:bg-mauve-800',
                                )}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="flex min-h-0 flex-1 gap-4 pt-2">
                    <aside className="hidden w-56 shrink-0 md:block">
                        <MiniMonth
                            selected={date}
                            today={now}
                            onSelect={(day) => setDate(day)}
                        />
                        <div className="px-1 pt-4">
                            <ExportCalendar />
                        </div>
                    </aside>
                    <div className="flex min-w-0 flex-1 flex-col">
                        {events.isError && (
                            <p className="py-1 text-center text-red-700 dark:text-red-400">
                                Could not load the events.
                            </p>
                        )}
                        {reminders.isError && (
                            <p className="py-1 text-center text-red-700 dark:text-red-400">
                                Could not load the reminders.
                            </p>
                        )}
                        {view === 'month' ? (
                            <MonthGrid
                                date={date}
                                today={now}
                                events={items}
                                onOpenDay={openDay}
                                onOpenEvent={openItem}
                                onChangeEvent={moveItem}
                                onSelect={createItem}
                            />
                        ) : (
                            <TimeGrid
                                days={days}
                                now={now}
                                events={items}
                                onOpenDay={openDay}
                                onOpenEvent={openItem}
                                onChangeEvent={moveItem}
                                onSelect={createItem}
                            />
                        )}
                    </div>
                </div>
            </div>
            <CalendarItemDialog
                item={dialog?.item}
                initial={dialog?.initial}
                open={dialog !== null}
                onClose={() => setDialog(null)}
            />
        </>
    );
}

function MiniMonth({
    selected,
    today,
    onSelect,
}: {
    selected: Date;
    today: Date;
    onSelect: (day: Date) => void;
}) {
    const [shown, setShown] = useState(selected);
    const [previousSelected, setPreviousSelected] = useState(selected);

    if (previousSelected !== selected) {
        setPreviousSelected(selected);
        setShown(selected);
    }

    const weeks = monthWeeks(shown);

    return (
        <div className="text-xs">
            <div className="flex items-baseline justify-between px-1 pb-1">
                <span className="font-bold">{periodTitle(shown, 'month')}</span>
                <div className="flex">
                    <button
                        type="button"
                        onClick={() => setShown(shiftDate(shown, 'month', -1))}
                        aria-label="Previous month"
                        className="px-1.5 text-mauve-700 hover:text-mauve-950 dark:text-mauve-300 dark:hover:text-mauve-50"
                    >
                        &lsaquo;
                    </button>
                    <button
                        type="button"
                        onClick={() => setShown(shiftDate(shown, 'month', 1))}
                        aria-label="Next month"
                        className="px-1.5 text-mauve-700 hover:text-mauve-950 dark:text-mauve-300 dark:hover:text-mauve-50"
                    >
                        &rsaquo;
                    </button>
                </div>
            </div>
            <table className="w-full table-fixed font-mono">
                <thead>
                    <tr className="text-mauve-500 dark:text-mauve-400">
                        <th className="w-6 py-0.5 font-normal" />
                        {weeks[0].map((day) => (
                            <th
                                key={day.getDay()}
                                className="py-0.5 font-normal"
                            >
                                {weekdayFormat.format(day).charAt(0)}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {weeks.map((week) => (
                        <tr key={week[0].getTime()}>
                            <td className="py-0.5 text-center text-mauve-400 dark:text-mauve-600">
                                {weekNumber(week[0])}
                            </td>
                            {week.map((day) => (
                                <td key={day.getTime()} className="p-0">
                                    <button
                                        type="button"
                                        onClick={() => onSelect(day)}
                                        className={cn(
                                            'w-full rounded-sm py-0.5 text-center',
                                            isSameDay(day, today)
                                                ? 'bg-mauve-800 text-white dark:bg-mauve-800 dark:text-mauve-50'
                                                : isSameDay(day, selected)
                                                  ? 'bg-mauve-100 dark:bg-mauve-900'
                                                  : 'hover:bg-mauve-50 dark:hover:bg-mauve-900',
                                            !isSameMonth(day, shown) &&
                                                !isSameDay(day, today) &&
                                                'text-mauve-400 dark:text-mauve-600',
                                        )}
                                    >
                                        {day.getDate()}
                                    </button>
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/**
 * Presses with a pointer are handled by useCalendarDrag, because they can become
 * a drag. The click handler is for the keyboard.
 */
function CalendarItemButton({
    event,
    now,
    onOpen,
    edges,
    className,
    style,
}: {
    event: CalendarItem;
    now: Date;
    onOpen: (event: CalendarItem) => void;
    /** Which edges are in view and can be dragged. */
    edges?: { hasStart: boolean; hasEnd: boolean };
    className?: string;
    style?: CSSProperties;
}) {
    if (event.reminder) {
        return (
            <ReminderLine
                item={event}
                reminder={itemToReminder(event, event.reminder)}
                now={now}
                onOpen={onOpen}
                className={className}
                style={style}
            />
        );
    }

    return (
        <button
            type="button"
            data-item-key={event.key}
            onClick={(click) => {
                if (click.detail === 0) {
                    onOpen(event);
                }
            }}
            title={event.title}
            style={style}
            className={cn(
                'block overflow-hidden rounded-sm border border-mauve-300 bg-mauve-100 px-1 text-left text-xs text-mauve-950 hover:bg-mauve-200 dark:border-mauve-700 dark:bg-mauve-800 dark:text-mauve-50 dark:hover:bg-mauve-700',
                className,
            )}
        >
            <span>
                {event.start_time && (
                    <span className="font-mono">{event.start_time} </span>
                )}
                {event.title}
            </span>
            {edges?.hasStart && (
                <span
                    data-edge="start"
                    className="absolute inset-x-0 top-0 h-1.5 cursor-ns-resize"
                />
            )}
            {edges?.hasEnd && (
                <span
                    data-edge="end"
                    className="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize"
                />
            )}
        </button>
    );
}

/**
 * One line at the deadline of a reminder. It can be dragged, but it has no edges.
 */
function ReminderLine({
    item,
    reminder,
    now,
    onOpen,
    className,
    style,
}: {
    item: CalendarItem;
    reminder: Reminder;
    now: Date;
    onOpen: (item: CalendarItem) => void;
    className?: string;
    style?: CSSProperties;
}) {
    return (
        <div
            data-item-key={item.key}
            style={style}
            className={cn(
                'flex items-center gap-1 overflow-hidden rounded-sm border border-mauve-300 bg-white px-1 text-xs hover:bg-mauve-100 dark:border-mauve-700 dark:bg-mauve-950 dark:hover:bg-mauve-900',
                className,
            )}
        >
            <ReminderCheckbox reminder={reminder} className="size-3" />
            <button
                type="button"
                onClick={(click) => {
                    if (click.detail === 0) {
                        onOpen(item);
                    }
                }}
                title={item.title}
                className={cn(
                    'min-w-0 flex-1 cursor-[inherit] truncate text-left',
                    isUnfinished(reminder, now) &&
                        'text-red-700 dark:text-red-400',
                    reminder.completed_at && 'line-through opacity-70',
                )}
            >
                {item.start_time && (
                    <span className="font-mono">{item.start_time} </span>
                )}
                {item.title}
            </button>
        </div>
    );
}

function DayHeading({
    day,
    today,
    onOpenDay,
}: {
    day: Date;
    today: Date;
    onOpenDay: (day: Date) => void;
}) {
    const isToday = isSameDay(day, today);

    return (
        <button
            type="button"
            onClick={() => onOpenDay(day)}
            className="group flex flex-col items-center py-1"
        >
            <span
                className={cn(
                    'text-xs uppercase',
                    isToday
                        ? 'font-bold text-mauve-800 dark:text-mauve-300'
                        : 'text-mauve-500 dark:text-mauve-400',
                )}
            >
                {weekdayFormat.format(day)}
            </span>
            <span
                className={cn(
                    'rounded-sm px-1.5 font-mono text-lg leading-7',
                    isToday
                        ? 'bg-mauve-800 text-white dark:bg-mauve-800 dark:text-mauve-50'
                        : 'group-hover:bg-mauve-100 dark:group-hover:bg-mauve-900',
                )}
            >
                {day.getDate()}
            </span>
        </button>
    );
}

type CalendarDrag = {
    from: number;
    to: number;
    hasMoved: boolean;
    /** The dragged event, or none when dragging over an empty part. */
    event?: CalendarItem;
    /** The edge the event was grabbed by, or none when the whole event moves. */
    edge?: EventEdge;
};

/**
 * Dragging from one place in a calendar view to another, either an event or over
 * an empty part to select an interval. Places are numbered in the order of time,
 * and `placeAt` finds the one under the pointer.
 */
function useCalendarDrag({
    events,
    placeAt,
    adjust,
    onDrag,
    onSelect,
    onOpenEvent,
    onChangeEvent,
}: {
    events: CalendarItem[];
    placeAt: (event: PointerEvent<HTMLElement>) => number | null;
    /** The event after dragging it, or one of its edges, from one place to another. */
    adjust: (
        event: CalendarItem,
        from: number,
        to: number,
        edge?: EventEdge,
    ) => CalendarItem;
    onDrag?: (event: PointerEvent<HTMLElement>) => void;
    onSelect?: (first: number, last: number) => void;
    onOpenEvent: (event: CalendarItem) => void;
    onChangeEvent: (event: CalendarItem) => void;
}) {
    const [drag, setDrag] = useState<CalendarDrag | null>(null);

    const selection = drag &&
        !drag.event && {
            first: Math.min(drag.from, drag.to),
            last: Math.max(drag.from, drag.to),
        };
    const dragged =
        drag?.event && drag.to !== drag.from
            ? adjust(drag.event, drag.from, drag.to, drag.edge)
            : drag?.event;

    const handlers = {
        onPointerDown(pointer: PointerEvent<HTMLElement>) {
            const target = pointer.target as Element;
            const place = placeAt(pointer);
            const key =
                target.closest<HTMLElement>('[data-item-key]')?.dataset.itemKey;
            const event = events.find((event) => event.key === key);

            if (
                pointer.button !== 0 ||
                place === null ||
                target.closest('input') ||
                (!event && (!onSelect || target.closest('button')))
            ) {
                return;
            }

            pointer.currentTarget.setPointerCapture(pointer.pointerId);
            setDrag({
                from: place,
                to: place,
                hasMoved: false,
                event,
                edge: target.closest<HTMLElement>('[data-edge]')?.dataset
                    .edge as EventEdge | undefined,
            });
        },
        onPointerMove(pointer: PointerEvent<HTMLElement>) {
            if (!drag) {
                return;
            }

            onDrag?.(pointer);

            const place = placeAt(pointer);

            if (place !== null && place !== drag.to) {
                setDrag({ ...drag, to: place, hasMoved: true });
            }
        },
        onPointerUp() {
            if (!drag) {
                return;
            }

            setDrag(null);

            if (selection) {
                onSelect?.(selection.first, selection.last);
            } else if (dragged && drag.to !== drag.from) {
                onChangeEvent(dragged);
            } else if (dragged && !drag.hasMoved) {
                onOpenEvent(dragged);
            }
        },
        onPointerCancel: () => setDrag(null),
    };

    return {
        selection,
        handlers,
        draggedKey: dragged?.key,
        events: dragged
            ? events.map((event) =>
                  event.key === dragged.key ? dragged : event,
              )
            : events,
    };
}

function clamp(value: number, max: number): number {
    return Math.max(0, Math.min(value, max));
}

/**
 * The part of the selection in one day, counted in slots from the start of that day.
 */
function SelectedSlots({ first, last }: { first: number; last: number }) {
    if (last < 0 || first >= SLOTS_PER_DAY) {
        return null;
    }

    const start = clamp(first, SLOTS_PER_DAY - 1);
    const end = clamp(last, SLOTS_PER_DAY - 1) + 1;
    const slotHeight = HOUR_HEIGHT / SLOTS_PER_HOUR;

    return (
        <div
            className="pointer-events-none absolute inset-x-0 rounded-sm border border-mauve-700 bg-mauve-200 opacity-70 dark:border-mauve-300 dark:bg-mauve-700"
            style={{
                top: start * slotHeight,
                height: (end - start) * slotHeight,
            }}
        />
    );
}

function TimeGrid({
    days,
    now,
    events,
    onOpenDay,
    onOpenEvent,
    onChangeEvent,
    onSelect,
}: {
    days: Date[];
    now: Date;
    events: CalendarItem[];
    onOpenDay: (day: Date) => void;
    onOpenEvent: (event: CalendarItem) => void;
    onChangeEvent: (event: CalendarItem) => void;
    onSelect: (interval: Partial<EventInput>) => void;
}) {
    const slotTime = (slot: number) => {
        const day = days[0];

        return new Date(
            day.getFullYear(),
            day.getMonth(),
            day.getDate() + Math.floor(slot / SLOTS_PER_DAY),
            0,
            (slot % SLOTS_PER_DAY) * SLOT_MINUTES,
        );
    };

    const dayAt = (event: PointerEvent<HTMLElement>) => {
        const box = event.currentTarget.getBoundingClientRect();

        return clamp(
            Math.floor(((event.clientX - box.left) / box.width) * days.length),
            days.length - 1,
        );
    };

    const scrollRef = useRef<HTMLDivElement>(null);
    const allDay = useCalendarDrag({
        events,
        placeAt: dayAt,
        adjust: (event, from, to) => moveByDays(event, to - from),
        onOpenEvent,
        onChangeEvent,
    });
    const timed = useCalendarDrag({
        events,
        placeAt: (event) => {
            const box = event.currentTarget.getBoundingClientRect();
            const slot = Math.floor(
                ((event.clientY - box.top) / box.height) * SLOTS_PER_DAY,
            );

            return (
                dayAt(event) * SLOTS_PER_DAY + clamp(slot, SLOTS_PER_DAY - 1)
            );
        },
        adjust: (event, from, to, edge) =>
            edge
                ? resizeEvent(
                      event,
                      edge,
                      slotTime(edge === 'start' ? to : to + 1),
                      SLOT_MINUTES,
                  )
                : moveByMinutes(event, (to - from) * SLOT_MINUTES),
        onDrag: (event) => {
            const box = scrollRef.current?.getBoundingClientRect();

            if (box && event.clientY < box.top + SCROLL_EDGE) {
                scrollRef.current?.scrollBy({ top: -SCROLL_EDGE });
            } else if (box && event.clientY > box.bottom - SCROLL_EDGE) {
                scrollRef.current?.scrollBy({ top: SCROLL_EDGE });
            }
        },
        onSelect: (first, last) =>
            onSelect(
                timedInterval(
                    slotTime(first),
                    slotTime(
                        first === last ? first + SLOTS_PER_HOUR : last + 1,
                    ),
                ),
            ),
        onOpenEvent,
        onChangeEvent,
    });
    const minutesToday = now.getHours() * 60 + now.getMinutes();

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: SCROLL_TO_HOUR * HOUR_HEIGHT });
    }, []);

    return (
        <>
            <div className="flex [scrollbar-gutter:stable] overflow-y-hidden border-b border-mauve-200 dark:border-mauve-800">
                <div className="w-14 shrink-0 self-end pb-1 text-right font-mono text-xs text-mauve-400 dark:text-mauve-600">
                    w{weekNumber(days[0])}
                </div>
                <div
                    {...allDay.handlers}
                    className="flex min-w-0 flex-1 select-none"
                >
                    {days.map((day) => (
                        <div
                            key={day.getTime()}
                            className="min-w-0 flex-1 border-l border-mauve-200 dark:border-mauve-800"
                        >
                            <div
                                className={cn(
                                    'flex',
                                    days.length === 1
                                        ? 'px-2'
                                        : 'justify-center',
                                )}
                            >
                                <DayHeading
                                    day={day}
                                    today={now}
                                    onOpenDay={onOpenDay}
                                />
                            </div>
                            <div className="max-h-24 space-y-0.5 overflow-y-auto px-0.5 pb-0.5">
                                {allDay.events
                                    .filter(
                                        (event) =>
                                            isAllDay(event) &&
                                            isOnDay(event, day),
                                    )
                                    .map((event) => (
                                        <CalendarItemButton
                                            key={event.key}
                                            event={event}
                                            now={now}
                                            onOpen={onOpenEvent}
                                            className="w-full truncate"
                                        />
                                    ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <div
                ref={scrollRef}
                className="flex-1 [scrollbar-gutter:stable] overflow-y-auto"
            >
                <div className="flex" style={{ height: 24 * HOUR_HEIGHT }}>
                    <div className="relative w-14 shrink-0">
                        {HOURS.slice(1).map((hour) => (
                            <span
                                key={hour}
                                className="absolute right-2 -translate-y-1/2 font-mono text-xs text-mauve-500 dark:text-mauve-400"
                                style={{ top: hour * HOUR_HEIGHT }}
                            >
                                {formatHour(hour)}
                            </span>
                        ))}
                    </div>
                    <div
                        {...timed.handlers}
                        className="flex min-w-0 flex-1 select-none"
                    >
                        {days.map((day, dayIndex) => (
                            <div
                                key={day.getTime()}
                                className="relative min-w-0 flex-1 border-l border-mauve-200 dark:border-mauve-800"
                            >
                                {HOURS.map((hour) => (
                                    <div
                                        key={hour}
                                        className="border-b border-mauve-100 dark:border-mauve-900"
                                        style={{ height: HOUR_HEIGHT }}
                                    />
                                ))}
                                {layoutDay(timed.events, day).map((block) => (
                                    <CalendarItemButton
                                        key={block.event.key}
                                        event={block.event}
                                        now={now}
                                        onOpen={onOpenEvent}
                                        edges={block}
                                        className="absolute flex cursor-move items-start"
                                        style={{
                                            top:
                                                (block.startMinute / 60) *
                                                HOUR_HEIGHT,
                                            height:
                                                ((block.endMinute -
                                                    block.startMinute) /
                                                    60) *
                                                HOUR_HEIGHT,
                                            left: `${(block.column / block.columns) * 100}%`,
                                            width: `${100 / block.columns}%`,
                                        }}
                                    />
                                ))}
                                {timed.selection && (
                                    <SelectedSlots
                                        first={
                                            timed.selection.first -
                                            dayIndex * SLOTS_PER_DAY
                                        }
                                        last={
                                            timed.selection.last -
                                            dayIndex * SLOTS_PER_DAY
                                        }
                                    />
                                )}
                                {isSameDay(day, now) && (
                                    <div
                                        aria-hidden
                                        className="pointer-events-none absolute inset-x-0 flex items-center"
                                        style={{
                                            top:
                                                (minutesToday / 60) *
                                                HOUR_HEIGHT,
                                        }}
                                    >
                                        <span className="-ml-1 size-2 shrink-0 -translate-y-px rounded-full bg-mauve-800 dark:bg-mauve-300" />
                                        <span className="h-0.5 flex-1 -translate-y-px bg-mauve-800 dark:bg-mauve-300" />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
}

function MonthGrid({
    date,
    today,
    events,
    onOpenDay,
    onOpenEvent,
    onChangeEvent,
    onSelect,
}: {
    date: Date;
    today: Date;
    events: CalendarItem[];
    onOpenDay: (day: Date) => void;
    onOpenEvent: (event: CalendarItem) => void;
    onChangeEvent: (event: CalendarItem) => void;
    onSelect: (interval: Partial<EventInput>) => void;
}) {
    const weeks = monthWeeks(date);
    const days = weeks.flat();

    const { selection, handlers, draggedKey, ...drag } = useCalendarDrag({
        events,
        placeAt: (event) => {
            const cell = document
                .elementFromPoint(event.clientX, event.clientY)
                ?.closest<HTMLElement>('[data-day-index]');

            return cell ? Number(cell.dataset.dayIndex) : null;
        },
        adjust: (event, from, to) => moveByDays(event, to - from),
        onSelect: (first, last) =>
            onSelect(dayInterval(days[first], days[last])),
        onOpenEvent,
        onChangeEvent,
    });

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="grid grid-cols-7 border-b border-mauve-200 dark:border-mauve-800">
                {weeks[0].map((day) => (
                    <div
                        key={day.getDay()}
                        className="border-l border-mauve-200 py-1 text-center text-xs text-mauve-500 uppercase first:border-l-0 dark:border-mauve-800 dark:text-mauve-400"
                    >
                        {weekdayFormat.format(day)}
                    </div>
                ))}
            </div>
            <div
                {...handlers}
                className="grid flex-1 grid-cols-7 overflow-y-auto select-none"
                style={{
                    gridTemplateRows: `repeat(${weeks.length}, minmax(min-content, 1fr))`,
                }}
            >
                {days.map((day, dayIndex) => {
                    const isToday = isSameDay(day, today);
                    const dayEvents = drag.events
                        .filter((event) => isOnDay(event, day))
                        .toSorted(
                            (a, b) =>
                                Number(b.key === draggedKey) -
                                Number(a.key === draggedKey),
                        );
                    const hiddenEvents = dayEvents.length - MONTH_CELL_EVENTS;

                    return (
                        <div
                            key={day.getTime()}
                            data-day-index={dayIndex}
                            className={cn(
                                'min-w-0 border-b border-l border-mauve-200 p-1 text-center nth-[7n+1]:border-l-0 dark:border-mauve-800',
                                selection &&
                                    dayIndex >= selection.first &&
                                    dayIndex <= selection.last &&
                                    'bg-mauve-100 dark:bg-mauve-800',
                            )}
                        >
                            <button
                                type="button"
                                onClick={() => onOpenDay(day)}
                                className={cn(
                                    'rounded-sm px-1 font-mono text-xs',
                                    isToday
                                        ? 'bg-mauve-800 text-white dark:bg-mauve-800 dark:text-mauve-50'
                                        : 'hover:bg-mauve-100 dark:hover:bg-mauve-900',
                                    !isSameMonth(day, date) &&
                                        !isToday &&
                                        'text-mauve-400 dark:text-mauve-600',
                                )}
                            >
                                {day.getDate() === 1
                                    ? `${day.getDate()} ${shortMonthFormat.format(day)}`
                                    : day.getDate()}
                            </button>
                            <div className="space-y-0.5 pt-0.5">
                                {dayEvents
                                    .slice(0, MONTH_CELL_EVENTS)
                                    .map((event) => (
                                        <CalendarItemButton
                                            key={event.key}
                                            event={event}
                                            now={today}
                                            onOpen={onOpenEvent}
                                            className="w-full truncate"
                                        />
                                    ))}
                                {hiddenEvents > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => onOpenDay(day)}
                                        className="block px-1 text-xs text-mauve-600 hover:underline dark:text-mauve-400"
                                    >
                                        {hiddenEvents} more
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
