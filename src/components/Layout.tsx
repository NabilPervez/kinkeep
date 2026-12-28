import React, { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { sounds } from '../utils/sounds';

interface LayoutProps {
    children: React.ReactNode;
}

const navItems = [
    { path: '/', label: 'Today', icon: 'favorite' },
    { path: '/contacts', label: 'People', icon: 'group' },
    { path: '/templates', label: 'Messages', icon: 'chat_bubble' },
    { path: '/settings', label: 'Settings', icon: 'tune' },
];

export const Logo: React.FC<{ size?: number }> = ({ size = 32 }) => (
    <div
        className="flex items-center justify-center rounded-xl text-white shrink-0"
        style={{ width: size, height: size, background: 'linear-gradient(135deg,#0E7A55,#1F4FB8 60%,#6B3FA0)' }}
    >
        <span className="material-symbols-outlined" style={{ fontSize: size * 0.6 }}>favorite</span>
    </div>
);

export const Layout: React.FC<LayoutProps> = ({ children }) => {
    const location = useLocation();
    const scrollRef = useRef<HTMLDivElement>(null);

    // Nabil, 2026-11-05 (Cisco rule): every screen opens at the top.
    useEffect(() => {
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    }, []);
    useEffect(() => {
        window.scrollTo(0, 0);
        scrollRef.current?.scrollTo(0, 0);
        scrollRef.current?.querySelectorAll('main').forEach(m => m.scrollTo(0, 0));
    }, [location.pathname]);

    const isActive = (path: string) =>
        path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

    return (
        <div className="kk-screen h-[100dvh] w-full flex flex-col md:flex-row bg-white text-ink overflow-hidden">
            {/* Desktop rail */}
            <nav className="hidden md:flex w-60 shrink-0 border-r border-hairline flex-col py-8 px-4 gap-1">
                <div className="flex items-center gap-3 mb-10 px-3">
                    <Logo />
                    <span className="text-lg font-semibold tracking-tight">KinKeep</span>
                </div>
                {navItems.map((item) => (
                    <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => !isActive(item.path) && sounds.play('click')}
                        className={clsx(
                            "flex items-center gap-3 px-3 py-2.5 rounded-full text-sm font-medium transition-colors",
                            isActive(item.path) ? "bg-gem-emerald-soft text-gem-emerald" : "text-muted hover:bg-raised hover:text-ink"
                        )}
                    >
                        <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: isActive(item.path) ? "'FILL' 1" : undefined }}>{item.icon}</span>
                        {item.label}
                    </Link>
                ))}
                <p className="mt-auto px-3 text-xs text-faint">Private. Everything stays on your device.</p>
            </nav>

            <div ref={scrollRef} className="flex-1 min-w-0 overflow-y-auto no-scrollbar relative [&>*]:min-w-0">
                <div className="max-w-2xl mx-auto w-full min-h-full flex flex-col">
                    {children}
                </div>
            </div>

            {/* Mobile tab bar */}
            <nav className="md:hidden w-full shrink-0 z-50 glass-panel border-t border-hairline pb-safe">
                <div className="grid grid-cols-4 h-16">
                    {navItems.map((item) => {
                        const active = isActive(item.path);
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                onClick={() => !active && sounds.play('click')}
                                className={clsx("flex flex-col items-center justify-center gap-0.5 transition-colors", active ? "text-gem-emerald" : "text-faint")}
                            >
                                <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: active ? "'FILL' 1" : undefined }}>{item.icon}</span>
                                <span className="text-xs font-medium leading-none">{item.label}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
};
