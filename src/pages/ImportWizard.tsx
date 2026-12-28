import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AddPeopleActions, type ReviewState } from '../components/AddPeopleActions';
import { ReviewPeople } from '../components/ReviewPeople';

/** Add several people: choose where from, then review them on one screen. */
export const ImportWizard: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const review = location.state as ReviewState | null;
    const reviewing = Boolean(review?.fresh.length);

    const title = reviewing ? 'How often do you want to talk?' : review ? 'They’re already here.' : 'Add people.';
    const intro = reviewing
        ? 'You can change this any time.'
        : review
            ? 'Everyone you chose is already in your circle.'
            : 'Start with three or four you’d hate to lose touch with.';

    return (
        <div className="flex-1 flex flex-col min-w-0">
            <header className="px-4 sm:px-6 pt-6 pb-4">
                <button type="button" onClick={() => navigate(-1)} className="kk-icon-btn mb-3" aria-label="Back">
                    <span className="material-symbols-outlined" aria-hidden>arrow_back</span>
                </button>
                <h1 className="text-2xl sm:text-3xl font-semibold">{title}</h1>
                <p className="text-muted mt-1">{intro}</p>
            </header>
            {review && reviewing
                ? <ReviewPeople key={location.key} review={review} />
                : <main className="px-4 sm:px-6"><AddPeopleActions /></main>}
        </div>
    );
};
