<?php

namespace App\Models;

use Database\Factories\ReminderFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Something to do before a deadline. The deadline is a wall clock value without a timezone,
 * and without a time it is the end of the date. A reminder is open until it has been finished,
 * so whether the deadline of an open one has passed is up to the reader.
 *
 * @property int $id
 * @property string $title
 * @property string|null $description
 * @property Carbon $due_date
 * @property string|null $due_time
 * @property Carbon|null $completed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['title', 'description', 'due_date', 'due_time'])]
class Reminder extends Model
{
    /** @use HasFactory<ReminderFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'due_date' => 'date:Y-m-d',
            'completed_at' => 'datetime',
        ];
    }

    /**
     * @return Attribute<string|null, string|null>
     */
    protected function dueTime(): Attribute
    {
        return Attribute::get(fn (?string $value): ?string => $value === null ? null : substr($value, 0, 5));
    }

    /**
     * The reminders that have not been finished.
     *
     * @param  Builder<Reminder>  $query
     */
    #[Scope]
    protected function open(Builder $query): void
    {
        $query->whereNull('completed_at');
    }

    /**
     * The deadline in the timezone, or null when it has no time.
     */
    public function dueAt(string $timezone): ?Carbon
    {
        return $this->due_time === null
            ? null
            : Carbon::parse($this->due_date->toDateString().' '.$this->due_time, $timezone);
    }

    /**
     * Mark the reminder as finished. The time it was first finished is kept.
     */
    public function finish(): void
    {
        if ($this->completed_at === null) {
            $this->forceFill(['completed_at' => now()])->save();
        }
    }

    public function reopen(): void
    {
        $this->forceFill(['completed_at' => null])->save();
    }
}
