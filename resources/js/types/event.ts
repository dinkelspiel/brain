export type EventInput = {
    title: string;
    description: string | null;
    start_date: string;
    start_time: string | null;
    end_date: string | null;
    end_time: string | null;
};

export type CalendarEvent = EventInput & {
    id: number;
    created_at: string;
    updated_at: string;
};
