<?php

use App\Models\Reminder;
use App\Models\User;

beforeEach(function () {
    $this->actingAs(User::factory()->create());
});

describe('index', function () {
    it('lists the reminders by deadline', function () {
        Reminder::factory()->create(['title' => 'Afternoon', 'due_date' => '2026-12-24', 'due_time' => '14:00']);
        Reminder::factory()->create(['title' => 'Morning', 'due_date' => '2026-12-24', 'due_time' => '09:00']);
        Reminder::factory()->create(['title' => 'Day before', 'due_date' => '2026-12-23']);

        $this->getJson(route('api.v1.reminders.index'))
            ->assertOk()
            ->assertJsonPath('data.*.title', ['Day before', 'Morning', 'Afternoon']);
    });

    it('lists only the reminders between the dates', function () {
        Reminder::factory()
            ->count(4)
            ->sequence(
                ['title' => 'Before', 'due_date' => '2026-12-20'],
                ['title' => 'First day', 'due_date' => '2026-12-21'],
                ['title' => 'Last day', 'due_date' => '2026-12-27'],
                ['title' => 'After', 'due_date' => '2026-12-28'],
            )
            ->create();

        $this->getJson(route('api.v1.reminders.index', ['from' => '2026-12-21', 'to' => '2026-12-27']))
            ->assertOk()
            ->assertJsonPath('data.*.title', ['First day', 'Last day']);
    });

    it('lists only the open reminders, also when their deadline has passed', function () {
        Reminder::factory()->create(['title' => 'Late', 'due_date' => '2020-01-01']);
        Reminder::factory()->finished()->create();

        $this->getJson(route('api.v1.reminders.index', ['open' => 1]))
            ->assertOk()
            ->assertJsonPath('data.*.title', ['Late']);
    });

    it('rejects an invalid filter', function (string $field) {
        $this->getJson(route('api.v1.reminders.index', [$field => 'tomorrow']))
            ->assertUnprocessable()
            ->assertJsonValidationErrorFor($field);
    })->with(['from', 'to', 'open']);
});

describe('store', function () {
    it('creates an open reminder with only a title and a date', function () {
        $this->postJson(route('api.v1.reminders.store'), ['title' => 'Pay rent', 'due_date' => '2026-12-24'])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Pay rent')
            ->assertJsonPath('data.description', null)
            ->assertJsonPath('data.due_date', '2026-12-24')
            ->assertJsonPath('data.due_time', null)
            ->assertJsonPath('data.completed_at', null);

        $this->assertDatabaseHas('reminders', ['title' => 'Pay rent', 'due_date' => '2026-12-24']);
    });

    it('creates a reminder with a description and a time', function () {
        $reminder = [
            'title' => 'Call',
            'description' => 'Ask about the invoice',
            'due_date' => '2026-12-24',
            'due_time' => '14:30',
        ];

        $response = $this->postJson(route('api.v1.reminders.store'), $reminder)->assertCreated();

        $this->getJson(route('api.v1.reminders.show', $response->json('data.id')))
            ->assertOk()
            ->assertJson(['data' => $reminder]);
    });

    it('rejects an invalid reminder', function (array $payload, string $field, string $message) {
        $this->postJson(route('api.v1.reminders.store'), [
            'title' => 'Call',
            'due_date' => '2026-12-24',
            ...$payload,
        ])
            ->assertUnprocessable()
            ->assertOnlyJsonValidationErrors([$field => $message]);

        $this->assertDatabaseEmpty('reminders');
    })->with([
        'missing title' => [['title' => ''], 'title', 'required'],
        'title too long' => [['title' => str_repeat('a', 256)], 'title', '255'],
        'description too long' => [['description' => str_repeat('a', 10001)], 'description', '10000'],
        'missing date' => [['due_date' => null], 'due_date', 'required'],
        'invalid date' => [['due_date' => '24/12'], 'due_date', 'format'],
        'invalid time' => [['due_time' => '25:00'], 'due_time', 'format'],
    ]);
});

describe('show', function () {
    it('returns 404 for a missing reminder', function () {
        $this->getJson(route('api.v1.reminders.show', 999))->assertNotFound();
    });
});

describe('update', function () {
    it('replaces the reminder and keeps it finished', function () {
        $reminder = Reminder::factory()->finished()->create(['due_time' => '14:00']);

        $this->putJson(route('api.v1.reminders.update', $reminder), ['title' => 'Moved', 'due_date' => '2026-12-28'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Moved')
            ->assertJsonPath('data.description', null)
            ->assertJsonPath('data.due_date', '2026-12-28')
            ->assertJsonPath('data.due_time', null);

        expect($reminder->fresh()->completed_at)->not->toBeNull();
    });

    it('rejects an invalid reminder', function () {
        $reminder = Reminder::factory()->create(['title' => 'Call']);

        $this->putJson(route('api.v1.reminders.update', $reminder), ['title' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'due_date']);

        expect($reminder->fresh()->title)->toBe('Call');
    });
});

describe('destroy', function () {
    it('deletes the reminder', function () {
        $reminder = Reminder::factory()->create();

        $this->deleteJson(route('api.v1.reminders.destroy', $reminder))->assertNoContent();

        $this->assertModelMissing($reminder);
    });
});
