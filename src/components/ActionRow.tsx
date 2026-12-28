import React from 'react';
import clsx from 'clsx';

interface ActionRowProps {
    icon: string;
    title: string;
    sub?: string;
    onClick?: () => void;
    disabled?: boolean;
    danger?: boolean;
    /** A file input. Turns the row into its label. */
    children?: React.ReactNode;
}

/** One action in a list, on Settings and in sheets. */
export const ActionRow: React.FC<ActionRowProps> = ({ icon, title, sub, onClick, disabled, danger, children }) => {
    const className = clsx('kk-row min-h-14 py-3 gap-4 cursor-pointer disabled:opacity-40 has-[:focus-visible]:bg-raised', danger && 'text-gem-ruby');
    const inner = (
        <>
            <span className={clsx('material-symbols-outlined shrink-0', !danger && 'text-muted')} aria-hidden>{icon}</span>
            <span className="flex-1 min-w-0">
                <span className="block font-medium">{title}</span>
                {sub && <span className="block text-sm text-muted">{sub}</span>}
            </span>
            {children}
        </>
    );
    return children
        ? <label className={className}>{inner}</label>
        : <button type="button" onClick={onClick} disabled={disabled} className={className}>{inner}</button>;
};
