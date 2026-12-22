<?php

use App\Models\User;
use Illuminate\Support\Str;

it('gives every user their own link', function () {
    [$user, $other] = User::factory()->count(2)->create();

    $url = $this->actingAs($user)
        ->putJson(route('api.v1.calendar-feed.update'), ['timezone' => 'Europe/Stockholm'])
        ->assertOk()
        ->json('data.url');

    $token = Str::between($url, '/calendar/', '.ical');

    expect(Str::isUuid($token))->toBeTrue()
        ->and($user->fresh()->calendar_token)->toBe($token)
        ->and($user->fresh()->timezone)->toBe('Europe/Stockholm')
        ->and($other->fresh()->calendar_token)->toBeNull();
});

it('keeps the link when it is requested again', function () {
    $this->actingAs(User::factory()->create());

    $first = $this->putJson(route('api.v1.calendar-feed.update'), ['timezone' => 'Europe/Stockholm']);
    $second = $this->putJson(route('api.v1.calendar-feed.update'), ['timezone' => 'America/New_York']);

    $second->assertOk()
        ->assertJsonPath('data.url', $first->json('data.url'))
        ->assertJsonPath('data.timezone', 'America/New_York');
});

it('rejects an invalid timezone', function (?string $timezone) {
    $this->actingAs(User::factory()->create())
        ->putJson(route('api.v1.calendar-feed.update'), ['timezone' => $timezone])
        ->assertUnprocessable()
        ->assertJsonValidationErrorFor('timezone');
})->with(['missing' => null, 'unknown' => 'Mars/Olympus']);
