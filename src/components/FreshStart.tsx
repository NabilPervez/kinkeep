import React, { useState } from 'react';
import clsx from 'clsx';
import { format, isToday } from 'date-fns';
import { applyFreshStart, planFreshStart, undoFreshStart, whoIsDue, type AppliedPlan } from '../utils/freshStart';
import { sounds } from '../utils/sounds';
import type { Contact } from '../types';
import { Sheet } from './Sheet';

const SHOW_FROM = 8; // fewer than this is a normal day, not a backlog
const PACES = [2, 3, 5];

const lastDay = (plan: Map<string, number>) => Math.max(...plan.values());
const until = (date: number) => (isToday(date) ? 'today' : format(date, 'MMM d'));

/** Offers to spread a backlog over the coming days when too many people are due at once. */
export const FreshStart: React.FC<{ contacts: Contact[] }> = ({ contacts }) => {
    const [open, setOpen] = useState(false);
    const [perDay, setPerDay] = useState(3);
    const [applied, setApplied] = useState<(AppliedPlan & { perDay: number }) | null>(null);
    const [error, setError] = useState(false);

    const dueCount = whoIsDue(contacts).length;

    const start = async () => {
        setError(false);
        try {
            setApplied({ ...await applyFreshStart(planFreshStart(contacts, perDay)), perDay });
            setOpen(false);
            sounds.play('success');
        } catch (err) {
            console.error(err);
            setError(true);
        }
    };

    const undo = async () => {
        if (!applied) return;
        await undoFreshStart(applied);
        setApplied(null);
    };

    if (applied) {
        return (
            <div role="status" className="mt-4 rounded-2xl bg-gem-emerald-soft px-4 py-2 flex items-center gap-3">
                <p className="flex-1 text-sm">{applied.plan.size} people spread out, up to {applied.perDay} a day until {until(lastDay(applied.plan))}.</p>
                <button type="button" onClick={undo} className="h-11 px-2 text-sm font-medium text-gem-emerald">Undo</button>
            </div>
        );
    }
    if (dueCount < SHOW_FROM) return null;

    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className="kk-btn-ghost w-full h-12 mt-4 text-sm">
                <span className="material-symbols-outlined text-[20px]" aria-hidden>restart_alt</span>
                Too many? Get a fresh start
            </button>

            {open && (
                <Sheet title="Fresh start" onClose={() => setOpen(false)}>
                    <fieldset>
                        <legend className="text-muted mb-4">Spread {dueCount} people over the coming days. How many a day feels doable?</legend>
                        <div className="flex flex-col gap-2">
                            {PACES.map(pace => (
                                <label
                                    key={pace}
                                    className={clsx('flex items-center gap-3 min-h-14 px-4 rounded-2xl border cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary', pace === perDay ? 'border-gem-emerald bg-gem-emerald-soft' : 'border-hairline')}
                                >
                                    <input type="radio" name="pace" checked={pace === perDay} onChange={() => setPerDay(pace)} className="size-5 accent-gem-emerald" />
                                    <span className="flex-1 font-medium">{pace} a day</span>
                                    <span className="text-sm text-muted">until {until(lastDay(planFreshStart(contacts, pace)))}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <p className="text-sm text-muted my-4">People you want to talk to most often come first. No one is marked as contacted.</p>
                    {error && <p role="alert" className="text-sm text-gem-ruby mb-2">That didn’t save. Try again.</p>}
                    <button type="button" onClick={start} className="kk-btn-primary w-full h-14 text-base">Start fresh</button>
                </Sheet>
            )}
        </>
    );
};
