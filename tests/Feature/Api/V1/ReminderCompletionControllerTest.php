<?php

use App\Models\Reminder;
use App\Models\User;

beforeEach(function () {
    $this->actingAs(User::factory()->create());
});

it('finishes a reminder', function () {
    $this->freezeSecond();
    $reminder = Reminder::factory()->create();

    $this->putJson(route('api.v1.reminders.completion.update', $reminder))
        ->assertOk()
        ->assertJsonPath('data.completed_at', now()->toJSON());

    expect($reminder->fresh()->completed_at->equalTo(now()))->toBeTrue();
});

it('keeps the time a reminder was first finished', function () {
    $this->freezeSecond();
    $reminder = Reminder::factory()->finished()->create();
    $finishedAt = now()->toJSON();

    $this->travel(1)->hours();

    $this->putJson(route('api.v1.reminders.completion.update', $reminder))
        ->assertOk()
        ->assertJsonPath('data.completed_at', $finishedAt);
});

it('reopens a finished reminder', function () {
    $reminder = Reminder::factory()->finished()->create();

    $this->deleteJson(route('api.v1.reminders.completion.destroy', $reminder))
        ->assertOk()
        ->assertJsonPath('data.completed_at', null);

    expect($reminder->fresh()->completed_at)->toBeNull();
});

it('returns 404 for a missing reminder', function (string $method, string $route) {
    $this->json($method, route($route, 999))->assertNotFound();
})->with([
    'finish' => ['PUT', 'api.v1.reminders.completion.update'],
    'reopen' => ['DELETE', 'api.v1.reminders.completion.destroy'],
]);
