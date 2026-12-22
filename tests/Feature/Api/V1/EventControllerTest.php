<?php

use App\Models\Event;
use App\Models\User;

beforeEach(function () {
    $this->actingAs(User::factory()->create());
});

describe('index', function () {
    it('lists the events in the order they start', function () {
        Event::factory()->between('14:00', '15:00')->create(['title' => 'Afternoon', 'start_date' => '2026-12-24']);
        Event::factory()->between('09:00', '10:00')->create(['title' => 'Morning', 'start_date' => '2026-12-24']);
        Event::factory()->create(['title' => 'Whole day', 'start_date' => '2026-12-24']);
        Event::factory()->create(['title' => 'Day before', 'start_date' => '2026-12-23']);

        $this->getJson(route('api.v1.events.index'))
            ->assertOk()
            ->assertJsonPath('data.*.title', ['Day before', 'Whole day', 'Morning', 'Afternoon']);
    });

    it('lists only the events that take place between the dates', function () {
        Event::factory()->create(['title' => 'Before', 'start_date' => '2026-12-20']);
        Event::factory()->create(['title' => 'Ended before', 'start_date' => '2026-12-18', 'end_date' => '2026-12-20']);
        Event::factory()->create(['title' => 'Around', 'start_date' => '2026-12-19', 'end_date' => '2026-12-30']);
        Event::factory()->create(['title' => 'Ends on the first day', 'start_date' => '2026-12-20', 'end_date' => '2026-12-21']);
        Event::factory()->create(['title' => 'Last day', 'start_date' => '2026-12-27']);
        Event::factory()->create(['title' => 'After', 'start_date' => '2026-12-28']);

        $this->getJson(route('api.v1.events.index', ['from' => '2026-12-21', 'to' => '2026-12-27']))
            ->assertOk()
            ->assertJsonPath('data.*.title', ['Around', 'Ends on the first day', 'Last day']);
    });

    it('rejects an invalid date', function (string $field) {
        $this->getJson(route('api.v1.events.index', [$field => 'tomorrow']))
            ->assertUnprocessable()
            ->assertJsonValidationErrorFor($field);
    })->with(['from', 'to']);
});

describe('store', function () {
    it('creates an event with only a title and a date', function () {
        $this->postJson(route('api.v1.events.store'), ['title' => 'Release', 'start_date' => '2026-12-24'])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Release')
            ->assertJsonPath('data.description', null)
            ->assertJsonPath('data.start_date', '2026-12-24')
            ->assertJsonPath('data.start_time', null)
            ->assertJsonPath('data.end_date', null)
            ->assertJsonPath('data.end_time', null);

        $this->assertDatabaseHas('events', ['title' => 'Release', 'start_date' => '2026-12-24']);
    });

    it('creates an event from one date and time to another', function () {
        $event = [
            'title' => 'Night shift',
            'description' => 'Bring coffee',
            'start_date' => '2026-12-24',
            'start_time' => '22:00',
            'end_date' => '2026-12-25',
            'end_time' => '06:00',
        ];

        $response = $this->postJson(route('api.v1.events.store'), $event)->assertCreated();

        $this->getJson(route('api.v1.events.show', $response->json('data.id')))
            ->assertOk()
            ->assertJson(['data' => $event]);
    });

    it('rejects an invalid event', function (array $payload, string $field, string $message) {
        $this->postJson(route('api.v1.events.store'), [
            'title' => 'Release',
            'start_date' => '2026-12-24',
            ...$payload,
        ])
            ->assertUnprocessable()
            ->assertOnlyJsonValidationErrors([$field => $message]);

        $this->assertDatabaseEmpty('events');
    })->with([
        'missing title' => [['title' => ''], 'title', 'required'],
        'title too long' => [['title' => str_repeat('a', 256)], 'title', '255'],
        'description too long' => [['description' => str_repeat('a', 10001)], 'description', '10000'],
        'missing date' => [['start_date' => null], 'start_date', 'required'],
        'invalid date' => [['start_date' => '24/12'], 'start_date', 'format'],
        'invalid time' => [['start_time' => '25:00'], 'start_time', 'format'],
        'end time without a start time' => [['end_time' => '15:00'], 'start_time', 'An end time needs a start time.'],
        'end date before the start date' => [['end_date' => '2026-12-23'], 'end_date', 'The end date may not be before the start date.'],
        'end time before the start time' => [['start_time' => '15:00', 'end_time' => '14:00'], 'end_time', 'The end time must be after the start time.'],
        'end time before the start time on the same end date' => [
            ['end_date' => '2026-12-24', 'start_time' => '15:00', 'end_time' => '14:00'],
            'end_time',
            'The end time must be after the start time.',
        ],
    ]);
});

describe('show', function () {
    it('returns 404 for a missing event', function () {
        $this->getJson(route('api.v1.events.show', 999))->assertNotFound();
    });
});

describe('update', function () {
    it('replaces the event and clears the fields that are left out', function () {
        $event = Event::factory()->between('14:00', '15:00')->create(['end_date' => '2026-12-24', 'start_date' => '2026-12-24']);

        $this->putJson(route('api.v1.events.update', $event), ['title' => 'Moved', 'start_date' => '2026-12-28'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Moved');

        $this->assertDatabaseHas('events', [
            'id' => $event->id,
            'title' => 'Moved',
            'description' => null,
            'start_date' => '2026-12-28',
            'start_time' => null,
            'end_date' => null,
            'end_time' => null,
        ]);
    });

    it('rejects an invalid event', function () {
        $event = Event::factory()->create(['title' => 'Release']);

        $this->putJson(route('api.v1.events.update', $event), ['title' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'start_date']);

        expect($event->fresh()->title)->toBe('Release');
    });
});

describe('destroy', function () {
    it('deletes the event', function () {
        $event = Event::factory()->create();

        $this->deleteJson(route('api.v1.events.destroy', $event))->assertNoContent();

        $this->assertModelMissing($event);
    });
});
