import type { Editor, Range } from '@tiptap/react';
import type { CalendarNodeName } from '@/components/editor-calendar-node';
import { startEditorSearch } from '@/components/editor-search';

type CommandContext = {
    editor: Editor;
    /** The typed command, which the command replaces. */
    range: Range;
    onCreate: (name: CalendarNodeName) => void;
};

export type EditorCommand = {
    name: string;
    /** What to type in the editor to get the same result without the command menu. */
    shorthand?: string;
    run: (context: CommandContext) => void;
};

function replaceCommand({ editor, range: { from, to } }: CommandContext) {
    return editor.chain().focus().deleteRange({ from, to });
}

export const editorCommands: EditorCommand[] = [
    {
        name: 'tag',
        shorthand: '#',
        run: ({ editor, range }) => startEditorSearch(editor, range, '#'),
    },
    {
        name: 'document',
        shorthand: '$',
        run: ({ editor, range }) => startEditorSearch(editor, range, '$'),
    },
    {
        name: 'event',
        run: (context) => {
            replaceCommand(context).run();
            context.onCreate('event');
        },
    },
    {
        name: 'reminder',
        run: (context) => {
            replaceCommand(context).run();
            context.onCreate('reminder');
        },
    },
    {
        name: 'heading1',
        shorthand: '# text',
        run: (context) =>
            replaceCommand(context).toggleHeading({ level: 1 }).run(),
    },
    {
        name: 'heading2',
        shorthand: '## text',
        run: (context) =>
            replaceCommand(context).toggleHeading({ level: 2 }).run(),
    },
    {
        name: 'heading3',
        shorthand: '### text',
        run: (context) =>
            replaceCommand(context).toggleHeading({ level: 3 }).run(),
    },
    {
        name: 'bullet-list',
        shorthand: '- text',
        run: (context) => replaceCommand(context).toggleBulletList().run(),
    },
    {
        name: 'numbered-list',
        shorthand: '1. text',
        run: (context) => replaceCommand(context).toggleOrderedList().run(),
    },
    {
        name: 'task-list',
        shorthand: '[ ] text',
        run: (context) => replaceCommand(context).toggleTaskList().run(),
    },
    {
        name: 'quote',
        shorthand: '> text',
        run: (context) => replaceCommand(context).toggleBlockquote().run(),
    },
    {
        name: 'code-block',
        shorthand: '```',
        run: (context) => replaceCommand(context).toggleCodeBlock().run(),
    },
    {
        name: 'divider',
        shorthand: '---',
        run: (context) => replaceCommand(context).setHorizontalRule().run(),
    },
    {
        name: 'bold',
        shorthand: '**text**',
        run: (context) => replaceCommand(context).toggleBold().run(),
    },
    {
        name: 'italic',
        shorthand: '*text*',
        run: (context) => replaceCommand(context).toggleItalic().run(),
    },
    {
        name: 'strikethrough',
        shorthand: '~~text~~',
        run: (context) => replaceCommand(context).toggleStrike().run(),
    },
    {
        name: 'inline-code',
        shorthand: '`text`',
        run: (context) => replaceCommand(context).toggleCode().run(),
    },
];
