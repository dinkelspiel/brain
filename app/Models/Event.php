<?php

namespace App\Models;

use Database\Factories\EventFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * An event on the calendar. Dates and times are wall clock values without a timezone.
 * An event without a start time lasts the whole day, and one without an end date ends on its start date.
 *
 * @property int $id
 * @property string $title
 * @property string|null $description
 * @property Carbon $start_date
 * @property string|null $start_time
 * @property Carbon|null $end_date
 * @property string|null $end_time
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['title', 'description', 'start_date', 'start_time', 'end_date', 'end_time'])]
class Event extends Model
{
    /** @use HasFactory<EventFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
        ];
    }

    /**
     * @return Attribute<string|null, string|null>
     */
    protected function startTime(): Attribute
    {
        return Attribute::get(fn (?string $value): ?string => self::withoutSeconds($value));
    }

    /**
     * @return Attribute<string|null, string|null>
     */
    protected function endTime(): Attribute
    {
        return Attribute::get(fn (?string $value): ?string => self::withoutSeconds($value));
    }

    /**
     * The events that take place on or after the date.
     *
     * @param  Builder<Event>  $query
     */
    #[Scope]
    protected function endingFrom(Builder $query, string $date): void
    {
        $query->where(fn (Builder $query) => $query
            ->where('start_date', '>=', $date)
            ->orWhere('end_date', '>=', $date));
    }

    /**
     * The start in the timezone, or null for an event that lasts whole days.
     */
    public function startsAt(string $timezone): ?Carbon
    {
        return $this->start_time === null
            ? null
            : Carbon::parse($this->start_date->toDateString().' '.$this->start_time, $timezone);
    }

    /**
     * The end in the timezone, or null for an event without one. An event that ends on
     * a later date without an end time lasts until the end of that date.
     */
    public function endsAt(string $timezone): ?Carbon
    {
        $lastDate = $this->end_date ?? $this->start_date;

        if ($this->end_time !== null) {
            return Carbon::parse($lastDate->toDateString().' '.$this->end_time, $timezone);
        }

        return $lastDate->isAfter($this->start_date)
            ? Carbon::parse($lastDate->toDateString(), $timezone)->addDay()
            : null;
    }

    private static function withoutSeconds(?string $time): ?string
    {
        return $time === null ? null : substr($time, 0, 5);
    }
}
