<?php

namespace Database\Factories;

use App\Models\Event;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Event>
 */
class EventFactory extends Factory
{
    /**
     * Define the model's default state, an event that lasts the whole day.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => rtrim(fake()->sentence(3), '.'),
            'description' => fake()->sentence(),
            'start_date' => fake()->dateTimeBetween('now', '+1 month')->format('Y-m-d'),
        ];
    }

    /**
     * An event between two times on the same day.
     */
    public function between(string $startTime, string $endTime): static
    {
        return $this->state([
            'start_time' => $startTime,
            'end_time' => $endTime,
        ]);
    }
}
