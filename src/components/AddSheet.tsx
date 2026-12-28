import React, { useEffect, useRef } from 'react';
import { AddPeopleActions } from './AddPeopleActions';

/** Bottom sheet behind the "Add" button. Mount it to open it. */
export const AddSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const ref = useRef<HTMLDialogElement>(null);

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
        <dialog ref={ref} {...{ closedby: 'any' }} onClose={onClose} onClick={closeOnBackdrop} aria-labelledby="add-sheet-title" className="kk-sheet">
            <div className="flex items-center justify-between mb-4">
                <h1 id="add-sheet-title" className="text-xl font-semibold">Add people</h1>
                <form method="dialog">
                    <button className="kk-icon-btn" aria-label="Close"><span className="material-symbols-outlined" aria-hidden>close</span></button>
                </form>
            </div>
            <AddPeopleActions />
        </dialog>
    );
};
