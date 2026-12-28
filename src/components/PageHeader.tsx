import React from 'react';

interface PageHeaderProps {
    title: string;
    /** Second line of the title, in grey. */
    rest?: string;
    onBack?: () => void;
    backIcon?: 'arrow_back' | 'close';
    /** Buttons on the right. */
    children?: React.ReactNode;
}

/** The top of every screen. */
export const PageHeader: React.FC<PageHeaderProps> = ({ title, rest, onBack, backIcon = 'arrow_back', children }) => (
    <header className="px-5 pt-6 pb-6">
        {onBack && (
            <button type="button" onClick={onBack} className="size-11 -ml-3 mb-2 flex items-center justify-center rounded-full hover:bg-raised" aria-label={backIcon === 'close' ? 'Close' : 'Back'}>
                <span className="material-symbols-outlined" aria-hidden>{backIcon}</span>
            </button>
        )}
        <div className="flex items-start gap-3">
            <h1 className="flex-1 min-w-0 text-3xl font-semibold break-words">
                {title}{rest && <span className="block text-faint">{rest}</span>}
            </h1>
            {children}
        </div>
    </header>
);
