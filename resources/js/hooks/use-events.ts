import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import {
    destroy,
    index,
    show,
    store,
    update,
} from '@/actions/App/Http/Controllers/Api/V1/EventController';
import { ApiError, apiRequest } from '@/lib/api';
import type { CalendarEvent, EventInput } from '@/types';

type Wrapped<T> = { data: T };

export const eventKeys = {
    all: ['events'] as const,
    lists: ['events', 'list'] as const,
    list: (from?: string, to?: string) =>
        ['events', 'list', from ?? null, to ?? null] as const,
    detail: (id: number | undefined) => ['events', 'detail', id] as const,
};

export function isNotFound(error: Error | null): boolean {
    return error instanceof ApiError && error.status === 404;
}

/**
 * The events that take place between two dates, both included. Without one of
 * the dates there is no limit on that side.
 */
export function useEvents(from?: string, to?: string) {
    return useQuery({
        queryKey: eventKeys.list(from, to),
        queryFn: async () =>
            (
                await apiRequest<Wrapped<CalendarEvent[]>>(
                    index({ query: { from, to } }),
                )
            ).data,
        placeholderData: keepPreviousData,
    });
}

export function useEvent(id: number | undefined) {
    return useQuery({
        queryKey: eventKeys.detail(id),
        queryFn: async () =>
            (await apiRequest<Wrapped<CalendarEvent>>(show(id ?? 0))).data,
        enabled: id !== undefined,
        retry: (failures, error) => !isNotFound(error) && failures < 3,
    });
}

/**
 * Creates an event, or replaces the event with the given id.
 */
export function useSaveEvent(id?: number) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (input: EventInput) =>
            (
                await apiRequest<Wrapped<CalendarEvent>>(
                    id === undefined ? store() : update(id),
                    input,
                )
            ).data,
        onSuccess: (event) => {
            queryClient.setQueryData(eventKeys.detail(event.id), event);
            void queryClient.invalidateQueries({ queryKey: eventKeys.lists });
            toast.success(id === undefined ? 'Event created' : 'Event saved');
        },
        onError: (error) => {
            toast.error(`Could not save the event: ${error.message}`);
        },
    });
}

/**
 * Saves an event that was dragged in the calendar. The calendar shows the new
 * dates right away and goes back to the old ones when saving fails.
 */
export function useMoveEvent() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (event: CalendarEvent) =>
            (await apiRequest<Wrapped<CalendarEvent>>(update(event.id), event))
                .data,
        onMutate: async (event) => {
            await queryClient.cancelQueries({ queryKey: eventKeys.lists });

            const previous = queryClient.getQueriesData<CalendarEvent[]>({
                queryKey: eventKeys.lists,
            });

            queryClient.setQueriesData<CalendarEvent[]>(
                { queryKey: eventKeys.lists },
                (events) =>
                    events?.map((other) =>
                        other.id === event.id ? event : other,
                    ),
            );

            return { previous };
        },
        onSuccess: (event) => {
            queryClient.setQueryData(eventKeys.detail(event.id), event);
            toast.success('Event moved');
        },
        onError: (error, _, context) => {
            context?.previous.forEach(([key, events]) =>
                queryClient.setQueryData(key, events),
            );
            toast.error(`Could not move the event: ${error.message}`);
        },
        onSettled: () =>
            queryClient.invalidateQueries({ queryKey: eventKeys.lists }),
    });
}

export function useDeleteEvent() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (event: CalendarEvent) =>
            apiRequest<null>(destroy(event.id)),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: eventKeys.all });
            toast.success('Event deleted');
        },
        onError: (error) => {
            toast.error(`Could not delete the event: ${error.message}`);
        },
    });
}
