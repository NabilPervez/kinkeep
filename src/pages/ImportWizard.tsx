import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AddPeopleActions, type ReviewState } from '../components/AddPeopleActions';
import { PageHeader } from '../components/PageHeader';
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
            <PageHeader title={title} onBack={() => navigate(-1)} />
            <p className="px-5 -mt-3 pb-6 text-muted">{intro}</p>
            {review && reviewing
                ? <ReviewPeople key={location.key} review={review} />
                : <main className="px-5"><AddPeopleActions /></main>}
        </div>
    );
};
