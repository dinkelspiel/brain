export type CalendarView = 'day' | 'week' | 'month';

export const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

export function startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function addMonths(date: Date, months: number): Date {
    const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
    const lastDay = new Date(
        target.getFullYear(),
        target.getMonth() + 1,
        0,
    ).getDate();

    target.setDate(Math.min(date.getDate(), lastDay));

    return target;
}

/**
 * Weeks start on Monday.
 */
export function startOfWeek(date: Date): Date {
    return addDays(startOfDay(date), -((date.getDay() + 6) % 7));
}

export function isSameDay(first: Date, second: Date): boolean {
    return (
        first.getFullYear() === second.getFullYear() &&
        first.getMonth() === second.getMonth() &&
        first.getDate() === second.getDate()
    );
}

export function isSameMonth(first: Date, second: Date): boolean {
    return (
        first.getFullYear() === second.getFullYear() &&
        first.getMonth() === second.getMonth()
    );
}

export function weekDays(date: Date): Date[] {
    const start = startOfWeek(date);

    return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

/**
 * The full weeks, Monday to Sunday, that cover the month of the given date.
 */
export function monthWeeks(date: Date): Date[][] {
    const firstOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    const lastOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    const weeks: Date[][] = [];

    for (
        let weekStart = startOfWeek(firstOfMonth);
        weekStart <= lastOfMonth;
        weekStart = addDays(weekStart, 7)
    ) {
        weeks.push(weekDays(weekStart));
    }

    return weeks;
}

/**
 * The ISO 8601 week number.
 */
export function weekNumber(date: Date): number {
    const thursday = addDays(startOfWeek(date), 3);
    const firstThursday = addDays(
        startOfWeek(new Date(thursday.getFullYear(), 0, 4)),
        3,
    );

    return (
        Math.round(
            (thursday.getTime() - firstThursday.getTime()) /
                (7 * 24 * 60 * 60 * 1000),
        ) + 1
    );
}

export function shiftDate(
    date: Date,
    view: CalendarView,
    direction: 1 | -1,
): Date {
    if (view === 'month') {
        return addMonths(date, direction);
    }

    return addDays(date, view === 'week' ? 7 * direction : direction);
}

const monthFormat = new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
});
export const shortMonthFormat = new Intl.DateTimeFormat('en-GB', {
    month: 'short',
});
const dayFormat = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
});

export const weekdayFormat = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
});

export function formatHour(hour: number): string {
    return `${String(hour).padStart(2, '0')}:00`;
}

export function periodTitle(date: Date, view: CalendarView): string {
    if (view === 'day') {
        return dayFormat.format(date);
    }

    if (view === 'month') {
        return monthFormat.format(date);
    }

    const [first, last] = [startOfWeek(date), addDays(startOfWeek(date), 6)];

    if (isSameMonth(first, last)) {
        return monthFormat.format(first);
    }

    return first.getFullYear() === last.getFullYear()
        ? `${shortMonthFormat.format(first)} - ${shortMonthFormat.format(last)} ${last.getFullYear()}`
        : `${shortMonthFormat.format(first)} ${first.getFullYear()} - ${shortMonthFormat.format(last)} ${last.getFullYear()}`;
}
