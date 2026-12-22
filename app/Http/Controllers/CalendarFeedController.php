<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\Reminder;
use App\Models\User;
use App\Support\ICalendar;
use Illuminate\Http\Response;

class CalendarFeedController extends Controller
{
    /**
     * All events and open reminders as an iCalendar file. The token in the link takes the place of a login,
     * so other calendars can subscribe to it.
     */
    public function __invoke(User $user): Response
    {
        $events = Event::query()->orderBy('start_date')->orderBy('id')->get();
        $reminders = Reminder::query()->open()->orderBy('due_date')->orderBy('id')->get();

        return response(ICalendar::render($events, $reminders, $user->timezone ?? config('app.timezone')))
            ->header('Content-Type', 'text/calendar; charset=utf-8')
            ->header('Content-Disposition', 'inline; filename="calendar.ics"');
    }
}
