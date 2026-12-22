import { ListItem, OrderedList, TaskItem } from '@tiptap/extension-list';
import type { JSONContent } from '@tiptap/react';
import {
    calendarNodeFromLink,
    isCalendarNode,
} from '@/components/editor-calendar-node';

/** By default an item has to start with a paragraph. */
const ITEM_CONTENT = '(paragraph | event | reminder) block*';

const INLINE_TYPES = ['text', 'hardBreak', 'tag', 'documentLink'];

function isEmptyParagraph(node: JSONContent): boolean {
    return (
        node.type === 'paragraph' &&
        (node.content ?? []).every(
            (child) =>
                child.type === 'text' &&
                /^(?:\s|&nbsp;)*$/.test(child.text ?? ''),
        )
    );
}

/**
 * Puts loose text in paragraphs, and makes an item that starts with an event or
 * reminder really start with it. Depending on the kind of list it is parsed as a
 * link, or gets an empty paragraph before it.
 */
function itemContent(nodes: JSONContent[]): JSONContent[] {
    const content: JSONContent[] = [];
    let paragraph: JSONContent[] | null = null;

    for (const node of nodes) {
        if (!INLINE_TYPES.includes(node.type ?? '')) {
            paragraph = null;
            content.push(node);
        } else if (paragraph) {
            paragraph.push(node);
        } else {
            paragraph = [node];
            content.push({ type: 'paragraph', content: paragraph });
        }
    }

    if (
        content.length > 1 &&
        isEmptyParagraph(content[0]) &&
        isCalendarNode(content[1])
    ) {
        return content.slice(1);
    }

    const calendarNode = content.length > 0 && calendarNodeFromLink(content[0]);

    return calendarNode ? [calendarNode, ...content.slice(1)] : content;
}

function withItemContent(
    parsed: JSONContent | JSONContent[],
): JSONContent | JSONContent[] {
    return Array.isArray(parsed)
        ? parsed
        : { ...parsed, content: itemContent(parsed.content ?? []) };
}

/**
 * A list item that can start with an event or reminder, next to its marker.
 */
export const EditorListItem = ListItem.extend({
    content: ITEM_CONTENT,

    parseMarkdown(token, helpers) {
        return withItemContent(this.parent?.(token, helpers) ?? []);
    },
});

/**
 * A numbered list parses its items itself, without the parser of the list item.
 */
export const EditorOrderedList = OrderedList.extend({
    parseMarkdown(token, helpers) {
        const list = this.parent?.(token, helpers) ?? [];

        return Array.isArray(list)
            ? list
            : {
                  ...list,
                  content: (list.content ?? []).map((item: JSONContent) => ({
                      ...item,
                      content: itemContent(item.content ?? []),
                  })),
              };
    },
});

/**
 * A task item that can start with an event or reminder, next to its checkbox.
 */
export const EditorTaskItem = TaskItem.extend({
    content: ITEM_CONTENT,

    parseMarkdown(token, helpers) {
        return withItemContent(this.parent?.(token, helpers) ?? []);
    },
}).configure({ nested: true });
