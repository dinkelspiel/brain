<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * A complete reminder, used both to create one and to replace one.
 */
class ReminderRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:10000'],
            'due_date' => ['required', 'date_format:Y-m-d'],
            'due_time' => ['nullable', 'date_format:H:i'],
        ];
    }

    /**
     * The validated reminder, with every optional field that was left out set to null.
     *
     * @return array<string, string|null>
     */
    public function reminder(): array
    {
        return [
            'description' => null,
            'due_time' => null,
            ...$this->validated(),
        ];
    }
}
