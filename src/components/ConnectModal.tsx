import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useHoldUpdates } from '../utils/updates';
import { useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import clsx from 'clsx';
import { format } from 'date-fns';
import { getDaysUntilBirthday } from '../utils/sorting';
import { TEMPLATE_CATEGORIES, SNOOZE_OPTIONS } from '../constants';
import { logInteraction, CHANNEL_LABEL } from '../utils/interactions';
import { lastTalkedLabel } from '../utils/dateUtils';
import { cleanNumber, getHomeCountry, guessCountry, needsCountry, setHomeCountry, toInternationalDigits, type CountryCode } from '../utils/phone';
import { Avatar } from './Avatar';
import { CountrySelect } from './CountrySelect';
import { MessageIdeas } from './MessageIdeas';
import { lastNote, type Idea } from '../utils/messageIdeas';
import { sounds } from '../utils/sounds';
import type { Interaction } from '../types';

interface ConnectModalProps {
    contactId: string | null;
    onClose: () => void;
}

export const ConnectModal: React.FC<ConnectModalProps> = ({ contactId, onClose }) => {
    const navigate = useNavigate();
    const contactRaw = useLiveQuery(() => (contactId ? db.contacts.get(contactId) : undefined), [contactId]);
    const isBirthdayUpcoming = contactRaw ? getDaysUntilBirthday(contactRaw.birthday) <= 7 : false;
    const contact = contactRaw ? { ...contactRaw, isBirthdayUpcoming } : undefined;
    const templates = useLiveQuery(() => db.templates.toArray()) || [];

    // Same ordering as before: birthday first when due, then matching categories.
    const sortedTemplates = useMemo(() => [...templates].sort((a, b) => {
        if (!contact) return 0;
        const contactCats = contact.categories || (contact.category ? [contact.category] : []);
        if (contact.isBirthdayUpcoming) {
            if (a.category === 'birthday' && b.category !== 'birthday') return -1;
            if (a.category !== 'birthday' && b.category === 'birthday') return 1;
        } else {
            if (a.category === 'birthday' && b.category !== 'birthday') return 1;
            if (a.category !== 'birthday' && b.category === 'birthday') return -1;
        }
        const am = contactCats.includes(a.category), bm = contactCats.includes(b.category);
        if (am && !bm) return -1;
        if (!am && bm) return 1;
        return 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [templates, contact?.id, contact?.isBirthdayUpcoming]);

    const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
    const [message, setMessage] = useState('');
    const [note, setNote] = useState('');
    const [lineId, setLineId] = useState<string>();       // the idea this message started from
    const [edited, setEdited] = useState(false);
    const [replaced, setReplaced] = useState<{ message: string; lineId?: string } | null>(null);
    const [templateFilter, setTemplateFilter] = useState<string>('all');
    const [sheet, setSheet] = useState<null | 'email' | 'snooze' | 'country'>(null);
    const [country, setCountry] = useState<CountryCode | undefined>(() => getHomeCountry() ?? guessCountry(navigator.language));
    const [pendingApp, setPendingApp] = useState<'whatsapp' | 'telegram'>('whatsapp');
    const [toast, setToast] = useState<string | null>(null);
    useHoldUpdates();

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(t);
    }, [toast]);

    // Lock page scroll behind the sheet; close on Escape.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    if (!contactId || !contact) return null;

    const personalise = (t: string) => t.split('{NAME}').join(contact.firstName);
    const filteredTemplates = sortedTemplates.filter(t => templateFilter === 'all' || t.category === templateFilter);
    const usedCats = ['all', ...Array.from(new Set(templates.map(t => t.category)))];
    const phone = cleanNumber(contact.phoneNumber || '');
    const hasPhone = phone.length > 0;
    const history = contact.interactions || [];
    const remembered = lastNote(contact);

    // Fills the message box. If that replaces something you wrote yourself, offer it back.
    const fill = (text: string, from: { lineId?: string; templateId?: string }) => {
        setReplaced(edited && message.trim() ? { message, lineId } : null);
        setMessage(text);
        setLineId(from.lineId);
        setSelectedTemplateId(from.templateId ?? null);
        setEdited(false);
        sounds.play('pop');
    };
    const pickTemplate = (id: string, text: string) => fill(personalise(text), { templateId: id });
    const pickIdea = (idea: Idea) => fill(idea.text, { lineId: idea.id });
    const undoFill = () => {
        if (!replaced) return;
        setMessage(replaced.message);
        setLineId(replaced.lineId);
        setSelectedTemplateId(null);
        setEdited(true);
        setReplaced(null);
    };

    const finish = async (channel: Interaction['channel'], uri?: string) => {
        const sentText = channel !== 'call' && channel !== 'manual';
        await logInteraction(contact.id, channel, note, sentText ? { message, lineId } : undefined);
        sounds.play('success');
        if (uri) window.location.assign(uri);
        onClose();
    };

    const handleSendVia = (app: 'sms' | 'whatsapp' | 'telegram' | 'email' | 'call', provider: 'default' | 'gmail' | 'yahoo' = 'default') => {
        const text = message;
        let uri = '';
        let digits: string | null = null;
        if (app === 'whatsapp' || app === 'telegram') {
            // Both need the full international number. Ask once which country local numbers belong to.
            const home = getHomeCountry();
            if (needsCountry(contact.phoneNumber) && !home) {
                setPendingApp(app);
                setSheet('country');
                return;
            }
            digits = toInternationalDigits(contact.phoneNumber, home);
            if (!digits) {
                setSheet(null);
                setToast('That number looks incomplete. Tap the pencil to fix it.');
                return;
            }
        }
        switch (app) {
            case 'whatsapp':
                uri = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
                break;
            case 'telegram':
                navigator.clipboard?.writeText(text);
                uri = `https://t.me/+${digits}`;
                alert('Message copied. Paste it in Telegram (it can’t pre-fill).');
                break;
            case 'email': {
                const subject = 'Catching up';
                const to = encodeURIComponent(contact.email || '');
                if (provider === 'gmail') uri = `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
                else if (provider === 'yahoo') uri = `https://compose.mail.yahoo.com/?to=${to}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
                else uri = `mailto:${contact.email || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
                break;
            }
            case 'call':
                uri = `tel:${phone}`;
                break;
            case 'sms':
            default:
                uri = `sms:${phone}?body=${encodeURIComponent(text)}`;
        }
        finish(app, uri);
    };

    const handleCopy = async () => {
        try { await navigator.clipboard.writeText(message); setToast('Message copied'); } catch { setToast('Couldn’t copy'); }
    };

    const handleShare = async () => {
        if (navigator.share) {
            try { await navigator.share({ text: message }); await finish('copy'); } catch { /* cancelled */ }
        } else handleCopy();
    };

    const handleSnooze = (days: number) => {
        db.contacts.update(contact.id, { snoozedUntil: Date.now() + days * 86400000 });
        onClose();
    };

    const channelBtn = (opts: { icon: string; label: string; onClick: () => void; disabled?: boolean; tone: string }) => (
        <button
            onClick={opts.onClick}
            disabled={opts.disabled}
            className={clsx("flex flex-col items-center justify-center gap-1 rounded-2xl py-3 px-0.5 min-w-0 text-xs font-medium tracking-tight whitespace-nowrap overflow-hidden transition-transform active:scale-95 disabled:opacity-35 disabled:active:scale-100", opts.tone)}
        >
            <span className="material-symbols-outlined text-[22px]">{opts.icon}</span>
            {opts.label}
        </button>
    );

    return (
        <div className="kk-screen fixed inset-0 z-[1000] flex flex-col bg-white" role="dialog" aria-modal="true" aria-label={`Reach out to ${contact.firstName}`}>
            {/* Header */}
            <div className="flex items-center gap-3 px-4 sm:px-6 pt-10 pb-4 border-b border-hairline">
                <Avatar contact={contact} size={48} />
                <div className="flex-1 min-w-0">
                    <h2 className="text-xl font-semibold truncate">{contact.firstName} {contact.lastName}</h2>
                    <div className="flex gap-2 mt-0.5 flex-wrap">
                        {isBirthdayUpcoming && <span className="kk-chip bg-gem-ruby-soft text-gem-ruby">🎂 Birthday soon</span>}
                        {contact.snoozedUntil && contact.snoozedUntil > Date.now() && <span className="kk-chip bg-raised text-muted">Snoozed</span>}
                        <span className="text-xs text-faint self-center">{lastTalkedLabel(contact)}</span>
                    </div>
                </div>
                {!contact.isSystem && (
                    <button onClick={() => { onClose(); navigate(`/add-contact/${contact.id}`); }} className="kk-icon-btn" aria-label="Edit contact">
                        <span className="material-symbols-outlined text-[20px]">edit</span>
                    </button>
                )}
                <button onClick={onClose} className="kk-icon-btn" aria-label="Close">
                    <span className="material-symbols-outlined">close</span>
                </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar">
                <div className="max-w-xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-6 pb-72">
                    {/* Memory jogger */}
                    {(contact.notes || remembered) && (
                        <section className="rounded-2xl bg-gem-topaz-soft border border-gem-topaz/15 p-4">
                            <p className="text-xs font-medium text-gem-topaz flex items-center gap-1">
                                <span className="material-symbols-outlined text-[16px]">lightbulb</span> Remember
                            </p>
                            {remembered && <p className="text-sm mt-1"><span className="text-muted">Last time: </span>{remembered.text}</p>}
                            {contact.notes && <p className="text-sm mt-1 text-muted">{contact.notes}</p>}
                        </section>
                    )}

                    {/* Message composer */}
                    <section>
                        <div className="flex items-center justify-between mb-2">
                            <label htmlFor="kk-msg" className="kk-eyebrow">Your message</label>
                            {replaced && <button type="button" onClick={undoFill} className="text-sm font-medium text-gem-emerald">Bring back what I wrote</button>}
                        </div>
                        <textarea
                            id="kk-msg"
                            value={message}
                            onChange={e => {
                                setMessage(e.target.value);
                                setSelectedTemplateId(null);
                                setEdited(true);
                                if (!e.target.value.trim()) setLineId(undefined);
                            }}
                            placeholder={contact.isSystem ? 'Write your message' : `Write to ${contact.firstName}, or start from an idea below`}
                            rows={3}
                            className="w-full rounded-2xl glass-input p-4 text-base leading-relaxed resize-none"
                        />
                    </section>

                    {!contact.isSystem && <MessageIdeas contact={contact} pickedId={lineId} onPick={pickIdea} />}

                    {/* Templates */}
                    {templates.length > 0 && <section>
                        <div className="flex items-center justify-between gap-3 mb-2">
                            <p className="kk-eyebrow shrink-0">Your templates</p>
                            <div className="flex gap-1.5 overflow-x-auto no-scrollbar min-w-0">
                                {usedCats.map(cat => (
                                    <button
                                        key={cat}
                                        onClick={() => setTemplateFilter(cat)}
                                        className={clsx("kk-chip border capitalize shrink-0", templateFilter === cat ? "bg-ink text-white border-ink" : "bg-white text-muted border-hairline")}
                                    >{cat}</button>
                                ))}
                            </div>
                        </div>
                            <ul className="flex flex-col gap-2">
                                {filteredTemplates.map(t => {
                                    const cat = TEMPLATE_CATEGORIES.find(c => c.id === t.category) || TEMPLATE_CATEGORIES[4];
                                    const active = selectedTemplateId === t.id;
                                    return (
                                        <li key={t.id}>
                                            <button
                                                onClick={() => pickTemplate(t.id, t.text)}
                                                className={clsx("w-full text-left p-4 rounded-2xl border transition-colors", active ? "border-gem-emerald bg-gem-emerald-soft" : "border-hairline hover:bg-raised")}
                                            >
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className={clsx("kk-chip", cat.colorClass)}>{cat.label}</span>
                                                    {active && <span className="material-symbols-outlined text-gem-emerald text-[20px]">check_circle</span>}
                                                </div>
                                                <p className="text-sm text-ink/80 leading-relaxed">{personalise(t.text)}</p>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                    </section>}

                    {/* History */}
                    {history.length > 0 && (
                        <section>
                            <p className="kk-eyebrow mb-2">Recent</p>
                            <ul className="border border-hairline rounded-2xl divide-y divide-hairline">
                                {history.slice(0, 5).map((h, i) => (
                                    <li key={i} className="px-4 py-3 text-sm">
                                        <div className="flex justify-between gap-2">
                                            <span className="font-medium">{CHANNEL_LABEL[h.channel]}</span>
                                            <span className="text-faint text-xs">{format(h.date, 'MMM d')}</span>
                                        </div>
                                        {h.message && <p className="text-muted mt-0.5 line-clamp-2">“{h.message}”</p>}
                                        {h.note && <p className="text-muted mt-0.5">Note: {h.note}</p>}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            </div>

            {/* Action dock */}
            <div className="fixed bottom-0 inset-x-0 z-50 bg-white border-t border-hairline pb-safe">
                <div className="max-w-xl mx-auto px-4 sm:px-6 pt-3 pb-4 flex flex-col gap-3">
                    <input
                        value={note}
                        onChange={e => setNote(e.target.value)}
                        placeholder="Note for next time (optional): new job, trip, kids…"
                        className="w-full rounded-full glass-input px-4 py-2.5 text-sm"
                        aria-label="Note for next time"
                    />
                    <div className="grid grid-cols-5 gap-2">
                        {channelBtn({ icon: 'sms', label: 'Text', onClick: () => handleSendVia('sms'), disabled: !hasPhone, tone: 'bg-gem-sapphire text-white' })}
                        {channelBtn({ icon: 'chat', label: 'WhatsApp', onClick: () => handleSendVia('whatsapp'), disabled: !hasPhone, tone: 'bg-gem-emerald text-white' })}
                        {channelBtn({ icon: 'call', label: 'Call', onClick: () => handleSendVia('call'), disabled: !hasPhone, tone: 'bg-gem-amethyst text-white' })}
                        {channelBtn({ icon: 'mail', label: 'Email', onClick: () => setSheet('email'), tone: 'bg-gem-turquoise text-white' })}
                        {channelBtn({ icon: 'ios_share', label: 'Share', onClick: handleShare, disabled: !message, tone: 'bg-raised text-ink border border-hairline' })}
                    </div>
                    <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
                        <button onClick={() => setSheet('snooze')} className="kk-btn-ghost py-2.5 text-sm"><span className="material-symbols-outlined text-[18px]">snooze</span>Snooze</button>
                        <button onClick={() => finish('manual')} className="kk-btn-ghost py-2.5 text-sm text-gem-emerald"><span className="material-symbols-outlined text-[18px]">check</span>Mark done</button>
                        <button onClick={handleCopy} disabled={!message} className="kk-icon-btn disabled:opacity-35" aria-label="Copy message"><span className="material-symbols-outlined text-[18px]">content_copy</span></button>
                    </div>
                </div>

                {sheet && (
                    <>
                        <div className="fixed inset-0 bg-ink/20 z-40" onClick={() => setSheet(null)} />
                        <div className="absolute bottom-full mb-2 inset-x-4 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-96 z-50 bg-white rounded-2xl border border-hairline shadow-lift p-3">
                            <p className="text-sm font-medium text-center py-1 mb-1">{{ email: 'Send email with', snooze: 'Show me again', country: 'Which country are your contacts’ numbers from?' }[sheet]}</p>
                            {sheet === 'email' ? (
                                <div className="flex flex-col gap-1">
                                    {([['default', 'Default mail app'], ['gmail', 'Gmail'], ['yahoo', 'Yahoo Mail']] as const).map(([p, l]) => (
                                        <button key={p} onClick={() => handleSendVia('email', p)} className="kk-row rounded-xl px-3 py-3 hover:bg-raised text-sm font-medium">{l}</button>
                                    ))}
                                    {hasPhone && <button onClick={() => handleSendVia('telegram')} className="kk-row rounded-xl px-3 py-3 hover:bg-raised text-sm font-medium">Telegram instead</button>}
                                </div>
                            ) : sheet === 'country' ? (
                                <div className="flex flex-col gap-3">
                                    <p className="text-sm text-muted text-center">{contact.firstName}’s number has no country code, and {pendingApp === 'whatsapp' ? 'WhatsApp' : 'Telegram'} needs one. We’ll only ask once.</p>
                                    <CountrySelect value={country} onChange={setCountry} />
                                    <button
                                        type="button"
                                        disabled={!country}
                                        onClick={() => { if (country) { setHomeCountry(country); handleSendVia(pendingApp); } }}
                                        className="kk-btn-primary h-11 text-sm disabled:opacity-40"
                                    >Continue</button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-3 gap-2">
                                    {SNOOZE_OPTIONS.map(o => (
                                        <button key={o.days} onClick={() => handleSnooze(o.days)} className="kk-btn-ghost py-3 text-sm">{o.label}</button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>

            {toast && (
                <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[1100] bg-ink text-white text-sm rounded-full px-4 py-2" role="status">{toast}</div>
            )}
        </div>
    );
};
