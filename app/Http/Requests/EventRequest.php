<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * A complete event, used both to create one and to replace one.
 */
class EventRequest extends FormRequest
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
            'start_date' => ['required', 'date_format:Y-m-d'],
            'start_time' => ['nullable', 'required_with:end_time', 'date_format:H:i'],
            'end_date' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'end_time' => [
                'nullable',
                'date_format:H:i',
                Rule::when($this->endsOnStartDate() && $this->filled('start_time'), 'after:start_time'),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'start_time.required_with' => 'An end time needs a start time.',
            'end_date.after_or_equal' => 'The end date may not be before the start date.',
            'end_time.after' => 'The end time must be after the start time.',
        ];
    }

    /**
     * The validated event, with every optional field that was left out set to null.
     *
     * @return array<string, string|null>
     */
    public function event(): array
    {
        return [
            'description' => null,
            'start_time' => null,
            'end_date' => null,
            'end_time' => null,
            ...$this->validated(),
        ];
    }

    private function endsOnStartDate(): bool
    {
        return ! $this->filled('end_date') || $this->input('end_date') === $this->input('start_date');
    }
}
