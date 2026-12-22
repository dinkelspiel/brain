<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateCalendarFeedRequest;
use App\Http\Resources\CalendarFeedResource;

class CalendarFeedController extends Controller
{
    /**
     * Turn on the calendar feed of the user and return the link to it.
     */
    public function __invoke(UpdateCalendarFeedRequest $request): CalendarFeedResource
    {
        $request->user()->enableCalendarFeed($request->validated('timezone'));

        return new CalendarFeedResource($request->user());
    }
}
