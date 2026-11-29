import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import { api } from '../shared/api';
import { dateLabel, money, offsetDate, time } from '../shared/format';

const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function parseDateFromText(text, today, max) {
    const lower = text.toLowerCase();
    const iso = lower.match(/\b(\d{4}-\d{2}-\d{2})\b/);
    if (iso) return iso[1];

    if (/\btomorrow\b|\btmrw\b/.test(lower)) return offsetDate(today, 1);
    if (/\btoday\b|\bnow\b|\btonight\b/.test(lower)) return today;

    for (let i = 0; i < weekdays.length; i++) {
        if (new RegExp('\\b' + weekdays[i] + '\\b').test(lower)) {
            const base = new Date(today + 'T12:00Z');
            let diff = (i - base.getUTCDay() + 7) % 7;
            if (diff === 0 && /\bnext\b/.test(lower)) diff = 7;
            return offsetDate(today, diff);
        }
    }

    const monthMatch = lower.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})\b/);
    if (monthMatch) {
        const months = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
        const m = months[monthMatch[1].slice(0, 3)];
        const d = Number(monthMatch[2]);
        const year = Number(today.slice(0, 4));
        const candidate = new Date(Date.UTC(year, m, d, 12));
        if (Number.isFinite(candidate.getTime())) {
            let isoDate = candidate.toISOString().slice(0, 10);
            if (isoDate < today) {
                const nextYear = new Date(Date.UTC(year + 1, m, d, 12)).toISOString().slice(0, 10);
                if (nextYear <= max) isoDate = nextYear;
            }
            return isoDate;
        }
    }

    return null;
}

function parseSlotFromText(text) {
    const lower = text.toLowerCase();
    const ampm = lower.match(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/);
    if (ampm) {
        let h = Number(ampm[1]);
        const period = ampm[3];
        if (period === 'pm' && h < 12) h += 12;
        if (period === 'am' && h === 12) h = 0;
        return String(h).padStart(2, '0') + ':00';
    }
    const twentyFour = lower.match(/\b([01]?\d|2[0-3]):00\b/);
    if (twentyFour) return String(Number(twentyFour[1])).padStart(2, '0') + ':00';
    return null;
}

export function BookingAssistant({ business }) {
    const { settings, services, today } = business;
    const max = offsetDate(today, 90);
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState('');
    const [thinking, setThinking] = useState(false);
    const [messages, setMessages] = useState(() => [{
        id: 'welcome',
        role: 'assistant',
        text: `Hi! I’m the ${settings.name} booking assistant. Ask me if a specific date or time is open, or ask about wash prices, hours, and QR check-in.`,
    }]);
    const listRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        if (open) {
            listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
            inputRef.current?.focus();
        }
    }, [open, messages, thinking]);

    async function replyTo(prompt) {
        const lower = prompt.toLowerCase();
        const requestedDate = parseDateFromText(prompt, today, max);
        const requestedSlot = parseSlotFromText(prompt);
        const asksAvailability = Boolean(requestedDate || requestedSlot) ||
            /\b(book|slot|avail|open|schedule|time|reserve|free|bay)\b/.test(lower);

        if (asksAvailability && !/\b(cancel|qr|check.?in|pay|price|cost|much|service|menu|hour|where|address|location)\b/.test(lower)) {
            const targetDate = requestedDate ?? today;
            if (targetDate < today) {
                return { text: `That date (${dateLabel(targetDate)}) has already passed. You can book from today through ${dateLabel(max)}.`, cta: { label: 'Open booking calendar', href: '/book' } };
            }
            if (targetDate > max) {
                return { text: `Online bookings open up to 90 days ahead (through ${dateLabel(max)}). Try an earlier date.`, cta: { label: 'Open booking calendar', href: '/book' } };
            }

            const data = await api('/slots?date=' + targetDate + '&all=1');
            const schedule = data.schedule ?? [];
            const openSlots = data.slots ?? [];

            if (requestedSlot) {
                const match = schedule.find(item => item.slot === requestedSlot);
                if (!match) {
                    return {
                        text: `${time(requestedSlot)} is outside our bay hours (${time(settings.opens + ':00')} – ${time(settings.closes + ':00')}). Here are open times on ${dateLabel(targetDate)}:`,
                        slots: openSlots.slice(0, 6).map(s => ({ date: targetDate, slot: s })),
                    };
                }
                if (match.available) {
                    return {
                        text: `Yes! ${time(requestedSlot)} on ${dateLabel(targetDate)} is available right now.`,
                        cta: { label: `Book ${time(requestedSlot)}`, href: `/book?date=${targetDate}&slot=${requestedSlot}` },
                    };
                }
                const reason = match.status === 'booked' ? 'already booked' : 'already passed';
                return {
                    text: `${time(requestedSlot)} on ${dateLabel(targetDate)} is ${reason}.` +
                        (openSlots.length ? ' Here are the closest open slots on that day:' : ' There are no open slots left on that date—try tomorrow!'),
                    slots: openSlots.slice(0, 6).map(s => ({ date: targetDate, slot: s })),
                    cta: !openSlots.length ? { label: 'Check tomorrow', href: '/book?date=' + offsetDate(targetDate, 1) } : null,
                };
            }

            if (!openSlots.length) {
                return {
                    text: `No open bays are left on ${dateLabel(targetDate)}. You can check another date on the booking calendar.`,
                    cta: { label: 'Check tomorrow', href: '/book?date=' + offsetDate(targetDate, 1) },
                };
            }
            return {
                text: `Yes, you can book on ${dateLabel(targetDate)}! We have ${openSlots.length} open ${openSlots.length === 1 ? 'slot' : 'slots'}. Tap a time below to reserve it:`,
                slots: openSlots.slice(0, 6).map(s => ({ date: targetDate, slot: s })),
            };
        }

        if (/\b(price|cost|much|service|menu|wash|wax|add.?on)\b/.test(lower)) {
            const washes = services.filter(s => s.kind === 'wash');
            const addons = services.filter(s => s.kind === 'addon');
            const washSummary = washes.map(s => `${s.name} (${money(s.price)})`).join(', ');
            const addonSummary = addons.length ? ` Optional add-ons: ${addons.map(s => `${s.name} (+${money(s.price)})`).join(', ')}.` : '';
            return {
                text: washes.length ? `Our current washes are ${washSummary}.${addonSummary}` : 'No wash services are published right now.',
                cta: { label: 'Book a wash', href: '/book' },
            };
        }

        if (/\b(pay|payment|cash|card|deposit|gcash|wallet|free)\b/.test(lower)) {
            return {
                text: 'No upfront payment or deposit is needed to book online. You pay in person at the bay via Cash, Card, or E-wallet.',
                cta: { label: 'Reserve a bay', href: '/book' },
            };
        }

        if (/\b(qr|check.?in|arrive|late|early)\b/.test(lower)) {
            return {
                text: 'After booking, you get a QR code in your confirmation and customer portal. Show it to our attendant on arrival—it stays valid all day on your reservation date even if you arrive early or run late.',
                cta: { label: 'Open my portal', href: '/portal' },
            };
        }

        if (/\b(cancel|resched|change)\b/.test(lower)) {
            return {
                text: 'You can cancel any upcoming reservation before check-in from your Customer Portal, then book a new time slot.',
                cta: { label: 'Manage my bookings', href: '/portal' },
            };
        }

        if (/\b(hour|open|close|where|address|location|phone|contact|find)\b/.test(lower)) {
            return {
                text: `We’re open daily from ${time(settings.opens + ':00')} to ${time(settings.closes + ':00')} at ${settings.address}. You can also call us at ${settings.phone}.`,
                cta: { label: 'Book a bay', href: '/book' },
            };
        }

        return {
            text: `I can check live bay availability for any date or time (try "Is 2pm available tomorrow?"), share wash prices, or help with QR check-in and hours.`,
            cta: { label: 'View live calendar', href: '/book' },
        };
    }

    async function send(text) {
        const trimmed = text.trim();
        if (!trimmed || thinking) return;
        setInput('');
        setMessages(prev => [...prev, { id: Date.now() + '-u', role: 'user', text: trimmed }]);
        setThinking(true);
        try {
            const response = await replyTo(trimmed);
            setMessages(prev => [...prev, { id: Date.now() + '-a', role: 'assistant', ...response }]);
        } catch {
            setMessages(prev => [...prev, {
                id: Date.now() + '-e',
                role: 'assistant',
                text: 'I couldn’t check live slots just now. You can view availability directly on the booking page.',
                cta: { label: 'Open booking page', href: '/book' },
            }]);
        } finally {
            setThinking(false);
        }
    }

    const suggestions = [
        'Can I book today?',
        'What slots are open tomorrow?',
        'Wash prices',
        'How does QR check-in work?',
    ];

    return <div className="assistant-root">
        {open && <section className="assistant-panel" role="dialog" aria-label="Spade AI Booking Assistant">
            <header className="assistant-header">
                <div className="assistant-title">
                    <span className="assistant-badge"><Sparkles size={15}/></span>
                    <div>
                        <strong>Spade AI Assistant</strong>
                        <small><span className="live-dot" aria-hidden="true"/> Live bay availability</small>
                    </div>
                </div>
                <button type="button" className="icon-button" aria-label="Close assistant" onClick={() => setOpen(false)}><X size={16}/></button>
            </header>

            <div className="assistant-messages" ref={listRef}>
                {messages.map(msg => <div key={msg.id} className={'assistant-msg is-' + msg.role}>
                    <p>{msg.text}</p>
                    {msg.slots?.length > 0 && <div className="assistant-slots">
                        {msg.slots.map(({ date, slot }) => <a key={date + slot} href={`/book?date=${date}&slot=${slot}`}>{time(slot)}</a>)}
                    </div>}
                    {msg.cta && <a className="assistant-cta" href={msg.cta.href}>{msg.cta.label} <ArrowRight size={14}/></a>}
                </div>)}
                {thinking && <div className="assistant-msg is-assistant"><p className="muted">Checking live schedule…</p></div>}
            </div>

            {messages.length <= 2 && <div className="assistant-suggestions">
                {suggestions.map(item => <button type="button" key={item} onClick={() => send(item)}>{item}</button>)}
            </div>}

            <form className="assistant-form" onSubmit={event => { event.preventDefault(); send(input); }}>
                <input ref={inputRef} type="text" value={input} onChange={event => setInput(event.target.value)}
                    placeholder="Ask e.g. Is 2pm open tomorrow?" aria-label="Ask the booking assistant"/>
                <button type="submit" className="button primary" disabled={!input.trim() || thinking} aria-label="Send message"><Send size={15}/></button>
            </form>
        </section>}

        <button type="button" className="assistant-fab" aria-expanded={open} aria-label={open ? 'Close booking assistant' : 'Open AI booking assistant'} onClick={() => setOpen(value => !value)}>
            {open ? <X size={19}/> : <><Sparkles size={17}/><span>Ask AI</span></>}
        </button>
    </div>;
}
