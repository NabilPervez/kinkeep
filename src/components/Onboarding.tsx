import React from 'react';
import { AddPeopleActions } from './AddPeopleActions';

interface OnboardingProps {
    onComplete: () => void;
}

/** First run: one screen that goes straight to adding people. */
export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => (
    <div className="kk-screen fixed inset-0 z-[100] bg-white overflow-y-auto">
        <main className="min-h-full max-w-md mx-auto px-6 pt-16 pb-[calc(2rem+var(--safe-bottom))] flex flex-col">
            <div className="flex-1 flex flex-col justify-center">
                <span className="material-symbols-outlined text-[48px] text-gem-emerald" aria-hidden>diversity_1</span>
                <h1 className="text-3xl font-semibold mt-4">Stay close to your people.</h1>
                <p className="text-muted text-lg mt-3">Choose a few people and how often you want to talk. KinKeep shows you who’s next.</p>
            </div>
            <div className="mt-10">
                <AddPeopleActions />
                <button type="button" onClick={onComplete} className="w-full h-11 text-sm font-medium text-muted hover:text-ink">Look around first</button>
                <p className="text-xs text-muted text-center mt-4">Private. Everything stays on your device, and only the people you choose are added.</p>
            </div>
        </main>
    </div>
);
