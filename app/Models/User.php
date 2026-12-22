<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;

/**
 * @property int $id
 * @property string $username
 * @property string $password
 * @property string|null $remember_token
 * @property string|null $calendar_token The secret in the link to the calendar feed
 * @property string|null $timezone The timezone the times in the calendar feed are in
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['username', 'password'])]
#[Hidden(['password', 'remember_token', 'calendar_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'password' => 'hashed',
        ];
    }

    /**
     * Turn on the calendar feed with its times in the timezone. The link stays the same once it exists.
     */
    public function enableCalendarFeed(string $timezone): void
    {
        static::query()
            ->whereKey($this->id)
            ->whereNull('calendar_token')
            ->update(['calendar_token' => (string) Str::uuid()]);

        $this->refresh()->forceFill(['timezone' => $timezone])->save();
    }

    /**
     * The documents the user has open as tabs, in the order they were opened.
     *
     * @return BelongsToMany<Document, $this>
     */
    public function openDocuments(): BelongsToMany
    {
        return $this->belongsToMany(Document::class, 'open_documents')
            ->withTimestamps()
            ->orderBy('open_documents.id');
    }
}
