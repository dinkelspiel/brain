import { addDays, isSameDay, startOfDay } from '@/lib/calendar';
import type { CalendarEvent, EventInput, Reminder } from '@/types';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/**
 * What the calendar views show: an event, or a reminder as an event that starts at
 * its deadline. Ids can be the same for an event and a reminder, keys can not.
 */
export type CalendarItem = CalendarEvent & { key: string; reminder?: Reminder };

export function eventToItem(event: CalendarEvent): CalendarItem {
    return { ...event, key: `event-${event.id}` };
}

/**
 * An event without an end time takes up an hour in the calendar.
 */
const DEFAULT_LENGTH = HOUR;

/**
 * Shorter events take up this much space, so their title stays readable.
 */
const MIN_LENGTH = 30 * MINUTE;

const dateFormat = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
});

/**
 * A date (YYYY-MM-DD) and time (HH:MM) from the API in the timezone of the browser.
 */
export function parseDate(date: string, time?: string | null): Date {
    return new Date(`${date}T${time ?? '00:00'}`);
}

export function toDateString(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}`;
}

function toTimeString(date: Date): string {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${hours}:${minutes}`;
}

/**
 * The event fields for a selected interval, with times.
 */
export function timedInterval(start: Date, end: Date): Partial<EventInput> {
    return {
        ...dayInterval(start, end),
        start_time: toTimeString(start),
        end_time: toTimeString(end),
    };
}

/**
 * The event fields for a selected interval of whole days, both included.
 */
export function dayInterval(first: Date, last: Date): Partial<EventInput> {
    return {
        start_date: toDateString(first),
        end_date: isSameDay(first, last) ? null : toDateString(last),
    };
}

/**
 * Upcoming events first, the next one on top, then the passed ones, the latest on top.
 */
export function sortByRelevance(
    events: CalendarEvent[],
    now: Date,
): CalendarEvent[] {
    const passed = events.filter((event) => hasPassed(event, now));

    return [
        ...events.filter((event) => !hasPassed(event, now)),
        ...passed.toReversed(),
    ];
}

function eventStart(event: CalendarEvent): Date {
    return parseDate(event.start_date, event.start_time);
}

/**
 * The end of the event. A day without an end time ends at midnight, except that
 * an event with only a start time ends when it starts.
 */
function eventEnd(event: CalendarEvent): Date {
    const lastDate = event.end_date ?? event.start_date;

    if (event.end_time) {
        return parseDate(lastDate, event.end_time);
    }

    return event.start_time && lastDate === event.start_date
        ? eventStart(event)
        : addDays(parseDate(lastDate), 1);
}

export function hasPassed(event: CalendarEvent, now: Date): boolean {
    return now >= eventEnd(event);
}

export function daysBetween(from: Date, to: Date): number {
    return Math.round(
        (startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY,
    );
}

export function formatDays(days: number): string {
    return days === 1 ? '1 day' : `${days} days`;
}

export function formatDuration(milliseconds: number): string {
    const pad = (value: number) => String(Math.floor(value)).padStart(2, '0');
    const days = Math.floor(milliseconds / DAY);
    const clock = [
        (milliseconds % DAY) / HOUR,
        (milliseconds % HOUR) / MINUTE,
        (milliseconds % MINUTE) / 1000,
    ]
        .map(pad)
        .join(':');

    return days > 0 ? `${days}d ${clock}` : clock;
}

/**
 * The time left until the event starts, or until it ends once it has started.
 * Events without times count in whole days.
 */
export function formatCountdown(event: CalendarEvent, now: Date): string {
    const start = eventStart(event);
    const end = eventEnd(event);

    if (hasPassed(event, now)) {
        return 'passed';
    }

    if (now < start) {
        return event.start_time
            ? `in ${formatDuration(start.getTime() - now.getTime())}`
            : `in ${formatDays(daysBetween(now, start))}`;
    }

    if (event.end_time) {
        return `ends in ${formatDuration(end.getTime() - now.getTime())}`;
    }

    const daysLeft = daysBetween(now, end) - 1;

    if (daysLeft > 0) {
        return `ends in ${formatDays(daysLeft)}`;
    }

    return event.end_date && event.end_date !== event.start_date
        ? 'ends today'
        : 'today';
}

export function formatDateAndTime(date: string, time: string | null): string {
    return [dateFormat.format(parseDate(date)), time].filter(Boolean).join(' ');
}

export function formatEventDate(event: CalendarEvent): string {
    const start = formatDateAndTime(event.start_date, event.start_time);

    if (event.end_date && event.end_date !== event.start_date) {
        return `${start} - ${formatDateAndTime(event.end_date, event.end_time)}`;
    }

    return event.end_time ? `${start} - ${event.end_time}` : start;
}

/**
 * Events without a start time sit above the hour grid. Events with one are always
 * in the grid, also when they span several days.
 */
export function isAllDay(event: CalendarEvent): boolean {
    return !event.start_time;
}

export function isOnDay(event: CalendarEvent, day: Date): boolean {
    const start = eventStart(event);

    return (
        isSameDay(start, day) ||
        (start < addDays(day, 1) && eventEnd(event) > startOfDay(day))
    );
}

/**
 * Where the event ends in the calendar, which gives events without an end a length.
 */
function shownEnd(event: CalendarItem): Date {
    const start = eventStart(event);
    const end = eventEnd(event);

    return end > start
        ? end
        : new Date(
              start.getTime() + (event.reminder ? MIN_LENGTH : DEFAULT_LENGTH),
          );
}

function addMinutes(date: Date, minutes: number): Date {
    return new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        date.getHours(),
        date.getMinutes() + minutes,
    );
}

export function moveByDays(event: CalendarItem, days: number): CalendarItem {
    const move = (date: string) => toDateString(addDays(parseDate(date), days));

    return {
        ...event,
        start_date: move(event.start_date),
        end_date: event.end_date && move(event.end_date),
    };
}

/**
 * Moves an event with a start time. Its length stays the same.
 */
export function moveByMinutes(
    event: CalendarItem,
    minutes: number,
): CalendarItem {
    const start = eventStart(event);
    const movedStart = addMinutes(start, minutes);

    if (event.end_time) {
        return {
            ...event,
            ...timedInterval(movedStart, addMinutes(eventEnd(event), minutes)),
        };
    }

    return {
        ...moveByDays(event, daysBetween(start, movedStart)),
        start_time: toTimeString(movedStart),
    };
}

export type EventEdge = 'start' | 'end';

/**
 * Moves one edge of an event to a time, but never past the other edge.
 */
export function resizeEvent(
    event: CalendarItem,
    edge: EventEdge,
    time: Date,
    minMinutes: number,
): CalendarItem {
    let start = eventStart(event);
    let end = shownEnd(event);

    if (edge === 'start') {
        const latest = addMinutes(end, -minMinutes);

        start = time < latest ? time : latest;
    } else {
        const earliest = addMinutes(start, minMinutes);

        end = time > earliest ? time : earliest;
    }

    return { ...event, ...timedInterval(start, end) };
}

export type EventBlock = {
    event: CalendarItem;
    startMinute: number;
    endMinute: number;
    column: number;
    columns: number;
    /** Whether the event starts and ends in this day, and not in another one. */
    hasStart: boolean;
    hasEnd: boolean;
};

function minuteOfDay(date: Date, day: Date): number {
    if (date <= startOfDay(day)) {
        return 0;
    }

    return date >= addDays(day, 1)
        ? DAY / MINUTE
        : date.getHours() * 60 + date.getMinutes();
}

/**
 * Where the events of a day sit in the hour grid. Events that overlap share the
 * width of the day in columns.
 */
export function layoutDay(events: CalendarItem[], day: Date): EventBlock[] {
    const blocks = events
        .filter((event) => !isAllDay(event) && isOnDay(event, day))
        .map((event): EventBlock => {
            const startMinute = minuteOfDay(eventStart(event), day);
            const endMinute = minuteOfDay(shownEnd(event), day);

            return {
                event,
                startMinute,
                endMinute: Math.min(
                    Math.max(endMinute, startMinute + MIN_LENGTH / MINUTE),
                    DAY / MINUTE,
                ),
                column: 0,
                columns: 1,
                hasStart: isSameDay(eventStart(event), day),
                hasEnd: shownEnd(event) <= addDays(day, 1),
            };
        })
        .toSorted((a, b) => a.startMinute - b.startMinute);

    let group: EventBlock[] = [];
    let columnEnds: number[] = [];

    for (const block of blocks) {
        if (columnEnds.every((end) => end <= block.startMinute)) {
            group = [];
            columnEnds = [];
        }

        const free = columnEnds.findIndex((end) => end <= block.startMinute);

        block.column = free === -1 ? columnEnds.length : free;
        columnEnds[block.column] = block.endMinute;
        group.push(block);

        for (const member of group) {
            member.columns = columnEnds.length;
        }
    }

    return blocks;
}
