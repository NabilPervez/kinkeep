import React, { useState } from 'react';
import { db } from '../db/db';
import { useNavigate } from 'react-router-dom';
import { CountrySelect } from '../components/CountrySelect';
import { UpdateCheck } from '../components/UpdateCheck';
import { getHomeCountry, setHomeCountry } from '../utils/phone';

export const Settings: React.FC = () => {
    const navigate = useNavigate();
    const [country, setCountry] = useState(getHomeCountry);

    const handleExport = async () => {
        const contacts = await db.contacts.toArray();
        const templates = await db.templates.toArray();
        const data = {
            version: 1,
            timestamp: new Date().toISOString(),
            contacts,
            templates
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kinkeep-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleRestore = async (file?: File) => {
        if (!file) return;
        try {
            const data = JSON.parse(await file.text());
            if (!Array.isArray(data.contacts)) throw new Error('bad');
            if (!confirm(`Restore ${data.contacts.length} contacts and ${data.templates?.length || 0} templates? Matching entries will be updated; nothing is deleted.`)) return;
            await db.contacts.bulkPut(data.contacts);
            if (Array.isArray(data.templates)) await db.templates.bulkPut(data.templates);
            alert('Backup restored.');
        } catch {
            alert('That file isn\u2019t a KinKeep backup.');
        }
    };

    const handleNuke = async () => {
        if (confirm('⚠️ ARE YOU SURE? ⚠️\n\nThis will permanently delete ALL contacts and templates. This action cannot be undone.')) {
            if (confirm('Really really sure? Last chance.')) {
                await db.contacts.clear();
                await db.templates.clear();
                alert('All data has been deleted.');
                window.location.reload();
            }
        }
    };

    const Row: React.FC<{ icon: string; gem: string; title: string; sub: string; onClick?: () => void; danger?: boolean; as?: 'label'; children?: React.ReactNode }> = ({ icon, gem, title, sub, onClick, danger, as, children }) => {
        const inner = (
            <>
                <span className={`size-10 rounded-full flex items-center justify-center shrink-0 bg-gem-${gem}-soft text-gem-${gem}`}>
                    <span className="material-symbols-outlined text-[20px]">{icon}</span>
                </span>
                <span className="flex-1 min-w-0">
                    <span className={`block font-medium ${danger ? 'text-gem-ruby' : ''}`}>{title}</span>
                    <span className="block text-sm text-muted">{sub}</span>
                </span>
                {!danger && <span className="material-symbols-outlined text-faint">chevron_right</span>}
                {children}
            </>
        );
        const cls = "kk-row p-4 hover:bg-raised cursor-pointer";
        return as === 'label' ? <label className={cls}>{inner}</label> : <button onClick={onClick} className={cls}>{inner}</button>;
    };

    return (
        <div className="flex-1 flex flex-col min-w-0">
            <header className="px-4 sm:px-6 pt-10 pb-4">
                <p className="kk-eyebrow">Settings</p>
                <h1 className="text-3xl font-semibold mt-1">Your space. <span className="text-faint">Your data.</span></h1>
            </header>

            <main className="px-4 sm:px-6 pb-32 space-y-8">
                <section>
                    <h2 className="kk-eyebrow mb-2">Tools</h2>
                    <div className="border border-hairline rounded-2xl overflow-hidden divide-y divide-hairline">
                        <Row icon="calendar_month" gem="emerald" title="Outreach planner" sub="Schedule everyone in minutes" onClick={() => navigate('/planning')} />
                        <Row icon="upload_file" gem="sapphire" title="Add people" sub="From your phone or a contacts file" onClick={() => navigate('/import')} />
                        <Row icon="chat_bubble" gem="amethyst" title="Message templates" sub="Write once, personalise forever" onClick={() => navigate('/templates')} />
                    </div>
                </section>

                <section>
                    <h2 className="kk-eyebrow mb-2">Home country</h2>
                    <CountrySelect value={country} onChange={code => { setHomeCountry(code); setCountry(code); }} />
                    <p className="text-sm text-muted mt-2">WhatsApp needs this for numbers saved without a country code.</p>
                </section>

                <section>
                    <h2 className="kk-eyebrow mb-2">App</h2>
                    <div className="border border-hairline rounded-2xl overflow-hidden"><UpdateCheck /></div>
                </section>

                <section>
                    <h2 className="kk-eyebrow mb-2">Backup</h2>
                    <div className="border border-hairline rounded-2xl overflow-hidden divide-y divide-hairline">
                        <Row icon="download" gem="turquoise" title="Export backup" sub="Save everything as a JSON file" onClick={handleExport} />
                        <Row icon="restore" gem="topaz" title="Restore backup" sub="Load a KinKeep JSON file" as="label">
                            <input type="file" accept="application/json,.json" className="sr-only" onChange={e => handleRestore(e.target.files?.[0])} />
                        </Row>
                    </div>
                </section>

                <section>
                    <h2 className="kk-eyebrow mb-2 text-gem-ruby">Danger zone</h2>
                    <div className="border border-gem-ruby/20 rounded-2xl overflow-hidden">
                        <Row icon="delete_forever" gem="ruby" title="Delete all data" sub="Reset the app. Can't be undone." onClick={handleNuke} danger />
                    </div>
                </section>

                <section className="pt-4 text-center">
                    <h3 className="font-semibold">KinKeep</h3>
                    <p className="text-xs text-faint">Version {__APP_VERSION__} · Stored only on this device</p>
                    <p className="text-sm text-muted mt-3 max-w-[34ch] mx-auto">Designed to help you stay close to the people who matter most.</p>
                    <a href="/privacy.html" className="text-sm text-gem-emerald mt-2 inline-block">Privacy</a>
                </section>
            </main>
        </div>
    );
};
