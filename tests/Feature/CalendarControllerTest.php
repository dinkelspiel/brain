<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('renders the calendar page', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('calendar'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('calendar/index'));
});

it('redirects guests to the login page', function () {
    User::factory()->create();

    $this->get(route('calendar'))->assertRedirect(route('login'));
});
