import React, { useEffect, useId, useRef } from 'react';

/** Bottom sheet. Mount it to open it. Closes with the X, the back button or a tap outside. */
export const Sheet: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = ref.current;
        if (dialog && !dialog.open) dialog.showModal();
    }, []);

    // closedby="any" handles taps outside where supported; this covers browsers without it.
    const closeOnBackdrop = (e: React.MouseEvent<HTMLDialogElement>) => {
        if ('closedBy' in HTMLDialogElement.prototype || e.target !== ref.current) return;
        const r = ref.current.getBoundingClientRect();
        if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) ref.current.close();
    };

    return (
        <dialog ref={ref} {...{ closedby: 'any' }} onClose={onClose} onClick={closeOnBackdrop} aria-labelledby={titleId} className="kk-sheet">
            <div className="flex items-center justify-between mb-4">
                <h1 id={titleId} className="text-xl font-semibold">{title}</h1>
                <form method="dialog">
                    <button className="kk-icon-btn" aria-label="Close"><span className="material-symbols-outlined" aria-hidden>close</span></button>
                </form>
            </div>
            {children}
        </dialog>
    );
};
