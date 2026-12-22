<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ReminderResource;
use App\Models\Reminder;

class ReminderCompletionController extends Controller
{
    /**
     * Mark the reminder as finished.
     */
    public function update(Reminder $reminder): ReminderResource
    {
        $reminder->finish();

        return new ReminderResource($reminder);
    }

    /**
     * Reopen the reminder.
     */
    public function destroy(Reminder $reminder): ReminderResource
    {
        $reminder->reopen();

        return new ReminderResource($reminder);
    }
}
