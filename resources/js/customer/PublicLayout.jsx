import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Brand } from '../shared/components';
import { dateLabel, offsetDate } from '../shared/format';

export function PublicHeader({ settings, user, booking = false }) {
    return <header className="site-header"><div className="container navigation">
        <Brand name={settings.name}/>
        <nav aria-label="Main navigation"><a href="/#services">Services</a><a href="/#how-it-works">How it works</a><a href="/#booking">Availability</a><a href="/#location">Visit us</a></nav>
        <div className="actions"><a className="text-link" href={user ? '/portal' : '/login'}>{user ? 'My portal' : 'Log in'}</a>
            <a className="button primary" href={booking ? (user ? '/portal' : '/login?next=booking') : '/book'}><ArrowRight size={15}/>{booking ? 'My bookings' : 'Book a wash'}</a>
        </div>
    </div></header>;
}

export function PublicFooter({ settings }) {
    return <footer><div className="container navigation"><Brand name={settings.name}/><small>© {new Date().getFullYear()} {settings.name} Car Wash</small><a href="/login?role=staff">Team login <ArrowRight size={15}/></a></div></footer>;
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
