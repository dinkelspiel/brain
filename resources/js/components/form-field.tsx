import { useId } from 'react';
import type { ComponentProps, ReactNode } from 'react';

type FormFieldProps = ComponentProps<'input'> & {
    label: string;
    error?: string;
};

type FormTextareaProps = ComponentProps<'textarea'> & {
    label: string;
    error?: string;
};

const CONTROL_CLASS =
    'w-full rounded-sm border border-mauve-300 bg-white px-2 py-1 text-mauve-950 focus:border-mauve-700 focus:outline-none dark:border-mauve-700 dark:bg-mauve-900 dark:text-mauve-50 dark:focus:border-mauve-300';

function FieldLayout({
    id,
    label,
    error,
    children,
}: {
    id: string;
    label: string;
    error?: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-1">
            <label htmlFor={id} className="block text-xs font-bold">
                {label}
            </label>
            {children}
            {error && (
                <p
                    id={`${id}-error`}
                    className="text-xs text-red-700 dark:text-red-400"
                >
                    {error}
                </p>
            )}
        </div>
    );
}

export function FormField({ label, error, ...props }: FormFieldProps) {
    const id = useId();

    return (
        <FieldLayout id={id} label={label} error={error}>
            <input
                id={id}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                className={CONTROL_CLASS}
                {...props}
            />
        </FieldLayout>
    );
}

export function FormTextarea({ label, error, ...props }: FormTextareaProps) {
    const id = useId();

    return (
        <FieldLayout id={id} label={label} error={error}>
            <textarea
                id={id}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                className={CONTROL_CLASS}
                {...props}
            />
        </FieldLayout>
    );
}
