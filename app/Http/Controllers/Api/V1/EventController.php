<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\EventRequest;
use App\Http\Requests\ListEventsRequest;
use App\Http\Resources\EventResource;
use App\Models\Event;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class EventController extends Controller
{
    /**
     * List the events in the order they start, optionally only those that take place between two dates.
     */
    public function index(ListEventsRequest $request): AnonymousResourceCollection
    {
        $events = Event::query()
            ->when($request->validated('from'), fn (Builder $query, string $from) => $query->endingFrom($from))
            ->when($request->validated('to'), fn (Builder $query, string $to) => $query->where('start_date', '<=', $to))
            ->orderBy('start_date')
            ->orderBy('start_time')
            ->orderBy('id')
            ->get();

        return EventResource::collection($events);
    }

    /**
     * Store a newly created event.
     */
    public function store(EventRequest $request): EventResource
    {
        return new EventResource(Event::create($request->event()));
    }

    /**
     * Display the specified event.
     */
    public function show(Event $event): EventResource
    {
        return new EventResource($event);
    }

    /**
     * Replace the specified event.
     */
    public function update(EventRequest $request, Event $event): EventResource
    {
        $event->update($request->event());

        return new EventResource($event);
    }

    /**
     * Delete the specified event.
     */
    public function destroy(Event $event): Response
    {
        $event->delete();

        return response()->noContent();
    }
}
