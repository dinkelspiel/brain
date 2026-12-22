import { Node, ReactNodeViewRenderer } from '@tiptap/react';
import type {
    Editor,
    JSONContent,
    Range,
    ReactNodeViewProps,
} from '@tiptap/react';
import { TextSelection } from '@tiptap/pm/state';
import type { ComponentType } from 'react';
import { calendar } from '@/routes';

export type CalendarNodeName = 'event' | 'reminder';

const CALENDAR_HREF = /^\/calendar\?(event|reminder)=(\d+)$/;

const LIST_ITEMS = ['listItem', 'taskItem'];

export function isCalendarNode(node: JSONContent): boolean {
    return node.type === 'event' || node.type === 'reminder';
}

/**
 * The event or reminder that a paragraph with nothing but a link to it stands for.
 */
export function calendarNodeFromLink(
    paragraph: JSONContent,
): JSONContent | null {
    const [text, ...others] = paragraph.content ?? [];
    const link = text?.marks?.find((mark) => mark.type === 'link');
    const match = CALENDAR_HREF.exec(String(link?.attrs?.href ?? ''));

    return paragraph.type === 'paragraph' && others.length === 0 && match
        ? {
              type: match[1],
              attrs: { id: Number(match[2]), title: text.text ?? '' },
          }
        : null;
}

export function calendarNodeUrl(name: CalendarNodeName, id: number): string {
    return calendar.url({ query: { [name]: id } });
}

/**
 * Inserts the node of an event or reminder at the cursor, or in place of a range,
 * and puts the cursor after it. A node that stays selected would be replaced by
 * the next typed character. At the end of a list the cursor goes to a new item.
 */
export function insertCalendarNode(
    editor: Editor,
    name: CalendarNodeName,
    { id, title }: { id: number; title: string },
    range?: Range,
) {
    const chain = editor.chain();

    if (range) {
        chain.deleteRange({ from: range.from, to: range.to });
    }

    chain
        .insertContent({ type: name, attrs: { id, title } })
        .command(({ tr, state }) => {
            let after = tr.selection.to;

            if (tr.selection instanceof TextSelection) {
                return true;
            }

            const $after = tr.doc.resolve(after);
            const paragraph = state.schema.nodes.paragraph.create();

            if (
                !$after.nodeAfter &&
                LIST_ITEMS.includes($after.parent.type.name)
            ) {
                const list = $after.node(-1);

                after = $after.after();

                if ($after.indexAfter(-1) === list.childCount) {
                    tr.insert(
                        after,
                        $after.parent.type.create(null, paragraph),
                    );
                }
            } else if (!$after.nodeAfter) {
                tr.insert(after, paragraph);
            }

            tr.setSelection(TextSelection.near(tr.doc.resolve(after)));

            return true;
        })
        .run();
}

/**
 * A block that shows an event or reminder. In the markdown it is a link to the
 * calendar, `[title](/calendar?{name}={id})`, that is alone on its line.
 */
export function createCalendarNode(
    name: CalendarNodeName,
    view: ComponentType<ReactNodeViewProps>,
) {
    const link = `^\\[((?:\\\\.|[^\\]\\\\\\n])*)\\]\\(/calendar\\?${name}=(\\d+)\\)[ \\t]*`;
    const linkToken = new RegExp(`${link}(?:\\n+|$)`);
    const linkStart = new RegExp(`${link}$`, 'm');

    return Node.create({
        name,
        group: 'block',
        atom: true,

        addAttributes() {
            return {
                id: { default: null },
                title: { default: '' },
            };
        },

        parseHTML() {
            return [
                {
                    tag: `div[data-${name}]`,
                    getAttrs: (element) => ({
                        id: Number(element.getAttribute(`data-${name}`)),
                        title: element.textContent,
                    }),
                },
            ];
        },

        renderHTML({ node }) {
            return [
                'div',
                { [`data-${name}`]: node.attrs.id },
                node.attrs.title,
            ];
        },

        renderText({ node }) {
            return node.attrs.title;
        },

        addNodeView() {
            return ReactNodeViewRenderer(view);
        },

        markdownTokenizer: {
            name,
            level: 'block',
            start: (src) => src.search(linkStart),
            tokenize(src) {
                const match = linkToken.exec(src);

                if (!match) {
                    return undefined;
                }

                return {
                    type: name,
                    raw: match[0],
                    title: match[1].replace(/\\(.)/g, '$1'),
                    id: Number(match[2]),
                };
            },
        },

        parseMarkdown(token, helpers) {
            return helpers.createNode(name, {
                id: token.id,
                title: token.title,
            });
        },

        renderMarkdown(node) {
            const title = String(node.attrs?.title ?? '').replace(
                /[\\[\]]/g,
                '\\$&',
            );

            return `[${title}](${calendarNodeUrl(name, node.attrs?.id)})`;
        },
    });
}
