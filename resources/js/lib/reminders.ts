import { addDays } from '@/lib/calendar';
import {
    DAY,
    daysBetween,
    formatDateAndTime,
    formatDays,
    formatDuration,
    parseDate,
} from '@/lib/events';
import type { CalendarItem } from '@/lib/events';
import type { EventInput, Reminder, ReminderInput } from '@/types';

/**
 * The moment the deadline passes. Without a time that is the end of the date.
 */
function deadline(reminder: Reminder): Date {
    return reminder.due_time
        ? parseDate(reminder.due_date, reminder.due_time)
        : addDays(parseDate(reminder.due_date), 1);
}

/**
 * Whether the deadline has passed without the reminder being finished.
 */
export function isUnfinished(reminder: Reminder, now: Date): boolean {
    return !reminder.completed_at && now >= deadline(reminder);
}

export function formatDeadline(reminder: Reminder): string {
    return formatDateAndTime(reminder.due_date, reminder.due_time);
}

export function formatReminderStatus(reminder: Reminder, now: Date): string {
    if (reminder.completed_at) {
        return 'finished';
    }

    const difference = deadline(reminder).getTime() - now.getTime();

    if (!isUnfinished(reminder, now)) {
        if (reminder.due_time) {
            return `in ${formatDuration(difference)}`;
        }

        const days = daysBetween(now, parseDate(reminder.due_date));

        return days === 0 ? 'today' : `in ${formatDays(days)}`;
    }

    const daysLate = reminder.due_time
        ? Math.floor(-difference / DAY)
        : daysBetween(parseDate(reminder.due_date), now);

    return `unfinished, ${
        daysLate > 0 ? formatDays(daysLate) : formatDuration(-difference)
    } late`;
}

/**
 * Open reminders first, the earliest deadline on top, then the finished ones,
 * the latest on top.
 */
export function sortRemindersByRelevance(reminders: Reminder[]): Reminder[] {
    return [
        ...reminders.filter((reminder) => !reminder.completed_at),
        ...reminders.filter((reminder) => reminder.completed_at).toReversed(),
    ];
}

/**
 * The reminder as an event at its deadline, to lay it out in the calendar.
 */
export function reminderToItem(reminder: Reminder): CalendarItem {
    return {
        key: `reminder-${reminder.id}`,
        id: reminder.id,
        title: reminder.title,
        description: reminder.description,
        start_date: reminder.due_date,
        start_time: reminder.due_time,
        end_date: null,
        end_time: null,
        created_at: reminder.created_at,
        updated_at: reminder.updated_at,
        reminder,
    };
}

/**
 * The reminder with the start of its calendar item as the deadline.
 */
export function itemToReminder(
    item: CalendarItem,
    reminder: Reminder,
): Reminder {
    return {
        ...reminder,
        due_date: item.start_date,
        due_time: item.start_time,
    };
}

/**
 * What a reminder starts out with for an interval selected in the calendar.
 */
export function reminderInput(
    interval: Partial<EventInput>,
): Partial<ReminderInput> {
    return {
        title: interval.title,
        description: interval.description,
        due_date: interval.start_date,
        due_time: interval.start_time,
    };
}
