<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListRemindersRequest;
use App\Http\Requests\ReminderRequest;
use App\Http\Resources\ReminderResource;
use App\Models\Reminder;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class ReminderController extends Controller
{
    /**
     * List the reminders by deadline, optionally only those between two dates or only the open ones.
     */
    public function index(ListRemindersRequest $request): AnonymousResourceCollection
    {
        $reminders = Reminder::query()
            ->when($request->validated('from'), fn (Builder $query, string $from) => $query->where('due_date', '>=', $from))
            ->when($request->validated('to'), fn (Builder $query, string $to) => $query->where('due_date', '<=', $to))
            ->when($request->boolean('open'), fn (Builder $query) => $query->open())
            ->orderBy('due_date')
            ->orderBy('due_time')
            ->orderBy('id')
            ->get();

        return ReminderResource::collection($reminders);
    }

    /**
     * Store a newly created reminder.
     */
    public function store(ReminderRequest $request): ReminderResource
    {
        return new ReminderResource(Reminder::create($request->reminder()));
    }

    /**
     * Display the specified reminder.
     */
    public function show(Reminder $reminder): ReminderResource
    {
        return new ReminderResource($reminder);
    }

    /**
     * Replace the specified reminder. Whether it is finished does not change.
     */
    public function update(ReminderRequest $request, Reminder $reminder): ReminderResource
    {
        $reminder->update($request->reminder());

        return new ReminderResource($reminder);
    }

    /**
     * Delete the specified reminder.
     */
    public function destroy(Reminder $reminder): Response
    {
        $reminder->delete();

        return response()->noContent();
    }
}
