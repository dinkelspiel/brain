import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * A modal dialog for a form. Its content only exists while it is open, so every
 * time it opens the form starts over.
 */
export function FormDialog({
    open,
    label,
    onClose,
    children,
}: {
    open: boolean;
    label: string;
    onClose: () => void;
    children: ReactNode;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        if (open) {
            dialogRef.current?.showModal();
        } else {
            dialogRef.current?.close();
        }
    }, [open]);

    return createPortal(
        <dialog
            ref={dialogRef}
            aria-label={label}
            onClose={onClose}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    dialogRef.current?.close();
                }
            }}
            className="mx-auto mt-[12vh] mb-auto w-full max-w-xl rounded-sm border border-mauve-300 bg-white p-0 text-sm text-mauve-950 backdrop:bg-mauve-950/30 dark:border-mauve-700 dark:bg-mauve-950 dark:text-mauve-100 dark:backdrop:bg-black/50"
        >
            {open && children}
        </dialog>,
        document.body,
    );
}
