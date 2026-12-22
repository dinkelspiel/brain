import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Markdown } from '@tiptap/markdown';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useRef, useState } from 'react';
import { EditorDocumentLink } from '@/components/editor-document-link';
import { insertCalendarNode } from '@/components/editor-calendar-node';
import type { CalendarNodeName } from '@/components/editor-calendar-node';
import { EditorEvent } from '@/components/editor-event';
import {
    EditorListItem,
    EditorOrderedList,
    EditorTaskItem,
} from '@/components/editor-list-item';
import { EditorReminder } from '@/components/editor-reminder';
import { EditorSearch } from '@/components/editor-search';
import { EditorSearchMenu } from '@/components/editor-search-menu';
import type { SearchMenuKeyDown } from '@/components/editor-search-menu';
import { EditorTag } from '@/components/editor-tag';
import { EventDialog } from '@/components/event-dialog';
import { ReminderDialog } from '@/components/reminder-dialog';

type MarkdownEditorProps = {
    markdown: string;
    onChange: (markdown: string) => void;
    autoFocus?: boolean;
};

const starterKitOptions = {
    underline: false,
    link: { openOnClick: false },
} as const;

export const markdownExtensions = [
    StarterKit.configure(starterKitOptions),
    TaskList,
    TaskItem.configure({ nested: true }),
    Markdown,
];

const editorExtensions = [
    StarterKit.configure({
        ...starterKitOptions,
        listItem: false,
        orderedList: false,
    }),
    EditorListItem,
    EditorOrderedList,
    TaskList,
    EditorTaskItem,
    Markdown,
    EditorTag,
    EditorDocumentLink,
    EditorEvent,
    EditorReminder,
    EditorSearch,
];

export function MarkdownEditor({
    markdown,
    onChange,
    autoFocus = false,
}: MarkdownEditorProps) {
    const searchMenuKeyDown = useRef<SearchMenuKeyDown>(() => false);
    const [creating, setCreating] = useState<CalendarNodeName | null>(null);

    const editor = useEditor({
        autofocus: autoFocus,
        extensions: editorExtensions,
        content: markdown,
        contentType: 'markdown',
        editorProps: {
            attributes: {
                class: 'markdown min-h-96 py-4 focus:outline-none',
            },
            handleKeyDown: (_view, event) => searchMenuKeyDown.current(event),
        },
        onUpdate: ({ editor }) => onChange(editor.getMarkdown()),
    });

    function stopCreating() {
        setCreating(null);
        editor?.view.focus();
    }

    return (
        <div className="relative">
            <EditorContent editor={editor} />
            {editor && (
                <EditorSearchMenu
                    editor={editor}
                    keyDownRef={searchMenuKeyDown}
                    onCreate={setCreating}
                />
            )}
            <EventDialog
                open={creating === 'event'}
                onClose={stopCreating}
                onSaved={(event) =>
                    editor && insertCalendarNode(editor, 'event', event)
                }
            />
            <ReminderDialog
                open={creating === 'reminder'}
                onClose={stopCreating}
                onSaved={(reminder) =>
                    editor && insertCalendarNode(editor, 'reminder', reminder)
                }
            />
        </div>
    );
}
