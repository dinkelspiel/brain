<?php

use App\Models\Event;
use App\Models\Reminder;
use App\Models\User;
use Illuminate\Support\Str;

/**
 * The lines of the feed of a user in Stockholm, with folded lines joined, requested without logging in.
 *
 * @return list<string>
 */
function calendarFeedLines(): array
{
    $user = User::factory()->create();
    $user->enableCalendarFeed('Europe/Stockholm');

    $response = test()->get(route('calendar-feed', ['user' => $user->calendar_token]))
        ->assertOk()
        ->assertHeader('Content-Type', 'text/calendar; charset=utf-8');

    return explode("\r\n", str_replace("\r\n ", '', $response->getContent()));
}

it('exports events with times in UTC', function () {
    Event::factory()->between('14:00', '15:30')->create(['title' => 'Winter', 'start_date' => '2026-12-24']);
    Event::factory()->between('14:00', '15:30')->create(['title' => 'Summer', 'start_date' => '2027-07-01']);

    expect(calendarFeedLines())
        ->toContain('SUMMARY:Winter', 'DTSTART:20261224T130000Z', 'DTEND:20261224T143000Z')
        ->toContain('SUMMARY:Summer', 'DTSTART:20270701T120000Z', 'DTEND:20270701T133000Z');
});

it('exports whole days with the day after as the end', function () {
    Event::factory()->create(['start_date' => '2026-12-24']);
    Event::factory()->create(['start_date' => '2026-12-28', 'end_date' => '2026-12-31']);

    expect(calendarFeedLines())
        ->toContain('DTSTART;VALUE=DATE:20261224', 'DTEND;VALUE=DATE:20261225')
        ->toContain('DTSTART;VALUE=DATE:20261228', 'DTEND;VALUE=DATE:20270101');
});

it('exports an event that has a start time but no end time', function () {
    Event::factory()->create(['start_date' => '2026-12-24', 'start_time' => '14:00']);

    expect(collect(calendarFeedLines())->filter(fn (string $line): bool => str_starts_with($line, 'DT'))->values()->all())
        ->toHaveCount(2)
        ->toContain('DTSTART:20261224T130000Z');
});

it('exports open reminders at their deadline', function () {
    Reminder::factory()->create(['title' => 'Call', 'due_date' => '2026-12-24', 'due_time' => '14:00']);
    Reminder::factory()->create(['title' => 'Pay', 'due_date' => '2026-12-28']);
    Reminder::factory()->finished()->create(['title' => 'Done']);

    expect(calendarFeedLines())
        ->toContain('SUMMARY:Reminder: Call', 'DTSTART:20261224T130000Z', 'DTEND:20261224T133000Z')
        ->toContain('SUMMARY:Reminder: Pay', 'DTSTART;VALUE=DATE:20261228', 'DTEND;VALUE=DATE:20261229')
        ->not->toContain('SUMMARY:Reminder: Done');
});

it('escapes text so an event cannot add its own lines', function () {
    Event::factory()->create([
        'title' => 'Lunch, coffee; \\o/',
        'description' => "First\r\nEND:VEVENT",
    ]);

    expect(calendarFeedLines())
        ->toContain('SUMMARY:Lunch\, coffee\; \\\\o/', 'DESCRIPTION:First\nEND:VEVENT');
});

it('folds long lines without breaking characters', function () {
    $title = str_repeat('Möte på ön ', 20).'slut';
    Event::factory()->create(['title' => $title]);
    $user = User::factory()->create();
    $user->enableCalendarFeed('UTC');

    $content = $this->get(route('calendar-feed', ['user' => $user->calendar_token]))->getContent();

    foreach (explode("\r\n", $content) as $line) {
        expect(strlen($line))->toBeLessThanOrEqual(75)
            ->and(mb_check_encoding($line, 'UTF-8'))->toBeTrue();
    }

    expect(str_replace("\r\n ", '', $content))->toContain("SUMMARY:{$title}\r\n");
});

it('returns 404 for an unknown token', function (string $token) {
    User::factory()->create();

    $this->get("/calendar/{$token}.ical")->assertNotFound();
})->with(['unknown uuid' => fn () => (string) Str::uuid(), 'no uuid' => 'null']);

it('does not expose the token with the user', function () {
    $user = User::factory()->create();
    $user->enableCalendarFeed('UTC');

    expect($user->toArray())->not->toHaveKey('calendar_token');
});
