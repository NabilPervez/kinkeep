import React, { useState } from 'react';
import { db } from '../db/db';
import { useNavigate } from 'react-router-dom';
import { ActionRow } from '../components/ActionRow';
import { CountrySelect } from '../components/CountrySelect';
import { PageHeader } from '../components/PageHeader';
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

    return (
        <div className="flex-1 flex flex-col min-w-0">
            <PageHeader title="Settings." rest="Saved on this phone only." />

            <main className="px-5 pb-10 flex flex-col gap-8">
                <section>
                    <h2 className="kk-heading">People</h2>
                    <div className="kk-list">
                        <ActionRow icon="person_add" title="Add people" sub="From your phone or a contacts file" onClick={() => navigate('/import')} />
                        <ActionRow icon="calendar_month" title="Set a rhythm for everyone" sub="Goes through your people one at a time" onClick={() => navigate('/planning')} />
                    </div>
                </section>

                <section>
                    <h2 className="kk-heading">Home country</h2>
                    <CountrySelect value={country} onChange={code => { setHomeCountry(code); setCountry(code); }} />
                    <p className="text-sm text-muted mt-2">WhatsApp needs this for numbers saved without a country code.</p>
                </section>

                <section>
                    <h2 className="kk-heading">Backup</h2>
                    <div className="kk-list">
                        <ActionRow icon="download" title="Save a backup" sub="Everything in one file. Keep it somewhere safe." onClick={handleExport} />
                        <ActionRow icon="restore" title="Restore a backup" sub="From a KinKeep backup file">
                            <input type="file" accept="application/json,.json" className="sr-only" onChange={e => handleRestore(e.target.files?.[0])} />
                        </ActionRow>
                    </div>
                </section>

                <section>
                    <h2 className="kk-heading">App</h2>
                    <div className="kk-list">
                        <UpdateCheck />
                        <ActionRow icon="shield" title="Privacy" sub="What KinKeep keeps, and where" onClick={() => window.location.assign('/privacy.html')} />
                        <ActionRow icon="delete" title="Delete all data" sub="Removes every person and message. This can’t be undone." onClick={handleNuke} danger />
                    </div>
                </section>
            </main>
        </div>
    );
};
