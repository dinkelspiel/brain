<?php

namespace App\Support;

use App\Models\Event;
use App\Models\Reminder;
use Carbon\CarbonInterface;

/**
 * Renders events and reminders as an iCalendar file (RFC 5545).
 */
class ICalendar
{
    /**
     * Longer lines are folded. This is counted in bytes, without the line break.
     */
    private const MAX_LINE_LENGTH = 75;

    /**
     * A reminder only has a deadline, but needs a length to be visible in other calendars.
     */
    private const REMINDER_MINUTES = 30;

    /**
     * Times are written in UTC, so readers do not have to know the timezone.
     *
     * Reminders are written as events, because calendars ignore the to-dos in a feed.
     *
     * @param  iterable<Event>  $events
     * @param  iterable<Reminder>  $reminders
     */
    public static function render(iterable $events, iterable $reminders, string $timezone): string
    {
        $name = self::escape((string) config('app.name'));

        $lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            "PRODID:-//{$name}//Calendar//EN",
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            "X-WR-CALNAME:{$name}",
            "X-WR-TIMEZONE:{$timezone}",
            'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
            'X-PUBLISHED-TTL:PT1H',
        ];

        foreach ($events as $event) {
            array_push($lines, ...self::event($event, $timezone));
        }

        foreach ($reminders as $reminder) {
            array_push($lines, ...self::reminder($reminder, $timezone));
        }

        $lines[] = 'END:VCALENDAR';

        return implode('', array_map(self::fold(...), $lines));
    }

    /**
     * @return list<string>
     */
    private static function event(Event $event, string $timezone): array
    {
        $startsAt = $event->startsAt($timezone);

        return self::entry(
            "event-{$event->id}",
            $event->updated_at,
            $startsAt === null
                ? self::days($event->start_date, $event->end_date ?? $event->start_date)
                : self::times($startsAt, $event->endsAt($timezone)),
            $event->title,
            $event->description,
        );
    }

    /**
     * @return list<string>
     */
    private static function reminder(Reminder $reminder, string $timezone): array
    {
        $dueAt = $reminder->dueAt($timezone);

        return self::entry(
            "reminder-{$reminder->id}",
            $reminder->updated_at,
            $dueAt === null
                ? self::days($reminder->due_date, $reminder->due_date)
                : self::times($dueAt, $dueAt->copy()->addMinutes(self::REMINDER_MINUTES)),
            "Reminder: {$reminder->title}",
            $reminder->description,
        );
    }

    /**
     * @param  list<string>  $dates
     * @return list<string>
     */
    private static function entry(string $id, ?CarbonInterface $updatedAt, array $dates, string $title, ?string $description): array
    {
        $host = parse_url((string) config('app.url'), PHP_URL_HOST) ?: 'localhost';
        $timestamp = self::utc($updatedAt ?? now());

        return [
            'BEGIN:VEVENT',
            "UID:{$id}@{$host}",
            "DTSTAMP:{$timestamp}",
            "LAST-MODIFIED:{$timestamp}",
            ...$dates,
            'SUMMARY:'.self::escape($title),
            ...($description === null ? [] : ['DESCRIPTION:'.self::escape($description)]),
            'END:VEVENT',
        ];
    }

    /**
     * Whole days, both included. The format wants the day after the last one as the end.
     *
     * @return list<string>
     */
    private static function days(CarbonInterface $first, CarbonInterface $last): array
    {
        return [
            'DTSTART;VALUE=DATE:'.$first->format('Ymd'),
            'DTEND;VALUE=DATE:'.$last->copy()->addDay()->format('Ymd'),
        ];
    }

    /**
     * @return list<string>
     */
    private static function times(CarbonInterface $start, ?CarbonInterface $end): array
    {
        return [
            'DTSTART:'.self::utc($start),
            ...($end === null ? [] : ['DTEND:'.self::utc($end)]),
        ];
    }

    private static function utc(CarbonInterface $time): string
    {
        return $time->copy()->utc()->format('Ymd\THis\Z');
    }

    private static function escape(string $text): string
    {
        $escaped = str_replace(['\\', ';', ',', "\r\n", "\r", "\n"], ['\\\\', '\;', '\,', '\n', '\n', '\n'], $text);

        return (string) preg_replace('/[\x00-\x08\x0B-\x1F\x7F]/', '', $escaped);
    }

    /**
     * Break a line into lines of the maximum length, where every next one starts with a space.
     */
    private static function fold(string $line): string
    {
        $folded = '';
        $limit = self::MAX_LINE_LENGTH;

        while (strlen($line) > $limit) {
            $part = mb_strcut($line, 0, $limit, 'UTF-8');
            $folded .= $part."\r\n ";
            $line = substr($line, strlen($part));
            $limit = self::MAX_LINE_LENGTH - 1;
        }

        return $folded.$line."\r\n";
    }
}
