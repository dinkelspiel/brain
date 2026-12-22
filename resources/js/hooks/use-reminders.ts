import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import completion from '@/actions/App/Http/Controllers/Api/V1/ReminderCompletionController';
import {
    destroy,
    index,
    show,
    store,
    update,
} from '@/actions/App/Http/Controllers/Api/V1/ReminderController';
import { isNotFound } from '@/hooks/use-events';
import { apiRequest } from '@/lib/api';
import type { Reminder, ReminderInput } from '@/types';

type Wrapped<T> = { data: T };

type ReminderFilter = { from?: string; to?: string; isOpen?: boolean };

export const reminderKeys = {
    all: ['reminders'] as const,
    lists: ['reminders', 'list'] as const,
    list: ({ from, to, isOpen }: ReminderFilter) =>
        [
            'reminders',
            'list',
            from ?? null,
            to ?? null,
            isOpen ?? false,
        ] as const,
    detail: (id: number | undefined) => ['reminders', 'detail', id] as const,
};

/**
 * The reminders with a deadline between two dates, both included, or only the
 * open ones. Without a filter these are all reminders.
 */
export function useReminders(filter: ReminderFilter = {}) {
    const { from, to, isOpen } = filter;

    return useQuery({
        queryKey: reminderKeys.list(filter),
        queryFn: async () =>
            (
                await apiRequest<Wrapped<Reminder[]>>(
                    index({
                        query: { from, to, open: isOpen ? 1 : undefined },
                    }),
                )
            ).data,
        placeholderData: keepPreviousData,
    });
}

export function useReminder(id: number | undefined) {
    return useQuery({
        queryKey: reminderKeys.detail(id),
        queryFn: async () =>
            (await apiRequest<Wrapped<Reminder>>(show(id ?? 0))).data,
        enabled: id !== undefined,
        retry: (failures, error) => !isNotFound(error) && failures < 3,
    });
}

/**
 * Creates a reminder, or replaces the reminder with the given id.
 */
export function useSaveReminder(id?: number) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (input: ReminderInput) =>
            (
                await apiRequest<Wrapped<Reminder>>(
                    id === undefined ? store() : update(id),
                    input,
                )
            ).data,
        onSuccess: (reminder) => {
            queryClient.setQueryData(
                reminderKeys.detail(reminder.id),
                reminder,
            );
            void queryClient.invalidateQueries({
                queryKey: reminderKeys.lists,
            });
            toast.success(
                id === undefined ? 'Reminder created' : 'Reminder saved',
            );
        },
        onError: (error) => {
            toast.error(`Could not save the reminder: ${error.message}`);
        },
    });
}

/**
 * Shows a changed reminder everywhere before it is saved. Returns a function
 * that puts the old one back.
 */
async function showChange(
    queryClient: QueryClient,
    id: number,
    change: Partial<Reminder>,
): Promise<() => void> {
    await queryClient.cancelQueries({ queryKey: reminderKeys.all });

    const lists = queryClient.getQueriesData<Reminder[]>({
        queryKey: reminderKeys.lists,
    });
    const detail = queryClient.getQueryData<Reminder>(reminderKeys.detail(id));

    queryClient.setQueriesData<Reminder[]>(
        { queryKey: reminderKeys.lists },
        (reminders) =>
            reminders?.map((reminder) =>
                reminder.id === id ? { ...reminder, ...change } : reminder,
            ),
    );
    queryClient.setQueryData<Reminder>(
        reminderKeys.detail(id),
        (reminder) => reminder && { ...reminder, ...change },
    );

    return () => {
        lists.forEach(([key, reminders]) =>
            queryClient.setQueryData(key, reminders),
        );
        queryClient.setQueryData(reminderKeys.detail(id), detail);
    };
}

/**
 * Saves a reminder that was dragged to another deadline in the calendar.
 */
export function useMoveReminder() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (reminder: Reminder) =>
            apiRequest<Wrapped<Reminder>>(update(reminder.id), reminder),
        onMutate: ({ id, due_date, due_time }) =>
            showChange(queryClient, id, { due_date, due_time }),
        onSuccess: () => {
            toast.success('Reminder moved');
        },
        onError: (error, _, undo) => {
            undo?.();
            toast.error(`Could not move the reminder: ${error.message}`);
        },
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
    });
}

/**
 * Marks a reminder as finished, or reopens it.
 */
export function useFinishReminder() {
    const queryClient = useQueryClient();

    const finishReminder = useMutation({
        mutationFn: ({ id, isFinished }: { id: number; isFinished: boolean }) =>
            apiRequest<Wrapped<Reminder>>(
                isFinished ? completion.update(id) : completion.destroy(id),
            ),
        onMutate: ({ id, isFinished }) =>
            showChange(queryClient, id, {
                completed_at: isFinished ? new Date().toISOString() : null,
            }),
        onSuccess: (_, { id, isFinished }) => {
            if (!isFinished) {
                toast.success('Reminder reopened');

                return;
            }

            toast.success('Reminder finished', {
                action: {
                    label: 'Undo',
                    onClick: () =>
                        finishReminder.mutate({ id, isFinished: false }),
                },
            });
        },
        onError: (error, _, undo) => {
            undo?.();
            toast.error(`Could not update the reminder: ${error.message}`);
        },
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
    });

    return finishReminder;
}

export function useDeleteReminder() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (reminder: Reminder) =>
            apiRequest<null>(destroy(reminder.id)),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: reminderKeys.all });
            toast.success('Reminder deleted');
        },
        onError: (error) => {
            toast.error(`Could not delete the reminder: ${error.message}`);
        },
    });
}
