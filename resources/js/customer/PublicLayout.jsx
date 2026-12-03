import React, { useState } from 'react';
import { ArrowRight, Monitor, Moon, Sun } from 'lucide-react';
import { Brand } from '../shared/components';
import { dateLabel, offsetDate, time } from '../shared/format';

function ThemeToggle() {
    const order = ['system', 'dark', 'light'];
    const [mode, setMode] = useState(() => document.documentElement.dataset.theme || 'system');
    function toggle() {
        const next = order[(order.indexOf(mode) + 1) % order.length];
        setMode(next);
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem('spade_guest_theme', next); } catch {}
        window.dispatchEvent(new CustomEvent('spade:theme', { detail: next }));
    }
    const labels = {
        system: 'Theme: System (click for Dark)',
        dark: 'Theme: Dark (click for Soft Light)',
        light: 'Theme: Soft Light (click for System)',
    };
    const Icon = mode === 'dark' ? Moon : mode === 'light' ? Sun : Monitor;
    return <button type="button" className="icon-button theme-toggle" aria-label={labels[mode]} title={labels[mode]} onClick={toggle}>
        <Icon size={16}/>
    </button>;
}

export function PublicHeader({ settings, user, booking = false }) {
    return <>
        <header className="site-header"><div className="container navigation">
            <Brand name={settings.name}/>
            <div className="actions">
                {!user && <ThemeToggle/>}
                <a className="text-link" href={user ? '/portal' : '/login'}>{user ? 'My portal' : 'Log in'}</a>
                <a className="button primary" href={booking ? (user ? '/portal' : '/login?next=booking') : '/book'}><ArrowRight size={15}/>{booking ? 'My bookings' : 'Book a wash'}</a>
            </div>
        </div></header>
        <div className="floating-nav-wrap">
            <nav className="floating-nav" aria-label="Main navigation">
                <a href="/#services">Services</a>
                <a href="/#how-it-works">How it works</a>
                <a href="/#booking">Availability</a>
                <a href="/#location">Visit us</a>
            </nav>
        </div>
    </>;
}

export function PublicFooter({ settings }) {
    return <footer className="site-footer">
        <div className="container footer-grid">
            <div className="footer-brand">
                <Brand name={settings.name}/>
                <p className="muted">Hand-finished car care with live online bay scheduling and QR check-in. Pay in person when you arrive.</p>
            </div>
            <div className="footer-col">
                <h3>Explore</h3>
                <a href="/#services">Wash menu</a>
                <a href="/#how-it-works">How it works</a>
                <a href="/#booking">Live availability</a>
                <a href="/#location">Visit the bay</a>
            </div>
            <div className="footer-col">
                <h3>Bookings</h3>
                <a href="/book">Book a wash</a>
                <a href="/portal">My reservations</a>
                <a href="/login">Customer login</a>
                <a href="/terms">Terms &amp; Privacy</a>
            </div>
            <div className="footer-col">
                <h3>Visit the bay</h3>
                <p className="muted">{settings.address}</p>
                <a href={'tel:' + settings.phone.replace(/[^+\d]/g, '')}>{settings.phone}</a>
                <p className="muted">Daily, {time(settings.opens + ':00')} – {time(settings.closes + ':00')}</p>
            </div>
        </div>
        <div className="container footer-bottom">
            <small>© {new Date().getFullYear()} {settings.name} Car Wash. All rights reserved.</small>
            <div className="actions">
                <a href="/terms" className="text-link">Terms &amp; Privacy</a>
                <a href="/book" className="text-link">Reserve a bay <ArrowRight size={14}/></a>
            </div>
        </div>
    </footer>;
}

export function DayStrip({ start, count, max, date, onSelect }) {
    return <div className="day-strip" style={{ '--days': count }}>
        {Array.from({ length: count }, (_, index) => offsetDate(start, index)).map(value => {
            const day = new Date(value + 'T12:00');
            return <button type="button" key={value} disabled={Boolean(max && value > max)} aria-label={dateLabel(value)} aria-pressed={date === value} onClick={() => onSelect(value)}>
                <span>{day.toLocaleDateString('en-PH', { weekday: 'short' })}</span><strong>{day.getDate()}</strong>
            </button>;
        })}
    </div>;
}
