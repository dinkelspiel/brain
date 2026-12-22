export type ReminderInput = {
    title: string;
    description: string | null;
    due_date: string;
    due_time: string | null;
};

export type Reminder = ReminderInput & {
    id: number;
    completed_at: string | null;
    created_at: string;
    updated_at: string;
};
