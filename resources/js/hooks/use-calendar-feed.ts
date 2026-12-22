import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import updateCalendarFeed from '@/actions/App/Http/Controllers/Api/V1/CalendarFeedController';
import { apiRequest } from '@/lib/api';

type CalendarFeed = { url: string; timezone: string };

/**
 * Turns on the calendar feed of the user, with its times in the timezone of the
 * browser, and gives the link to it.
 */
export function useCalendarFeed() {
    return useMutation({
        mutationFn: async () =>
            (
                await apiRequest<{ data: CalendarFeed }>(updateCalendarFeed(), {
                    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                })
            ).data,
        onError: (error) => {
            toast.error(`Could not export the calendar: ${error.message}`);
        },
    });
}
