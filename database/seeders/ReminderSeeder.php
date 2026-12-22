<?php

namespace Database\Seeders;

use App\Models\Reminder;
use Illuminate\Database\Seeder;

class ReminderSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        Reminder::factory()->create();
        Reminder::factory()->create(['due_date' => now()->subDays(2)->toDateString()]);
        Reminder::factory()->finished()->create();
    }
}
