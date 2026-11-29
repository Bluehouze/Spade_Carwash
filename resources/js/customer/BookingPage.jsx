import React, { useState } from 'react';
import { ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, MapPin } from 'lucide-react';
import { api, useData } from '../shared/api';
import { Field, Form, Message } from '../shared/components';
import { dateLabel, money, monthLabel, offsetDate, time } from '../shared/format';
import { BookingQr } from './BookingQr';
import { DayStrip, PublicFooter, PublicHeader } from './PublicLayout';

export function BookingPage({ business, user }) {
    const { settings, today, services } = business;
    const max = offsetDate(today, 90);
    const query = new URLSearchParams(location.search);
    const requestedDate = query.get('date') ?? '';
    const initialDate = /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) && requestedDate >= today && requestedDate <= max && Number.isFinite(Date.parse(requestedDate + 'T12:00Z'))
        ? new Date(requestedDate + 'T12:00Z').toISOString().slice(0, 10) : today;
    const [date, setDate] = useState(initialDate);
    const [start, setStart] = useState(initialDate);
    const [slot, setSlot] = useState(query.get('slot') ?? '');
    const requestedServices = query.getAll('service');
    const washes = services.filter(item => item.kind === 'wash');
    const extras = services.filter(item => item.kind === 'addon');
    const wasRequested = item => requestedServices.includes(String(item.id)) || requestedServices.includes(item.name);
    const [washId, setWashId] = useState(() => washes.find(wasRequested)?.id);
    const [extraIds, setExtraIds] = useState(() => extras.filter(wasRequested).map(item => item.id));
    const wash = washes.find(item => item.id === washId);
    const selectedServices = [wash, ...extras.filter(item => extraIds.includes(item.id))].filter(Boolean);
    const serviceIds = selectedServices.map(item => item.id);
    const total = selectedServices.reduce((cents, item) => cents + Math.round(Number(item.price) * 100), 0) / 100;
    const [confirmation, setConfirmation] = useState(null);
    const [version, refresh] = useState(0);
    const state = useData(washes.length ? '/slots?date=' + date + '&all=1' : null, version);
    const schedule = state.data?.schedule ?? [];
    const openCount = state.data?.slots.length ?? 0;
    const selectedSlot = state.data?.slots.includes(slot) ? slot : '';
    const loginParams = new URLSearchParams({ next: 'booking', date, slot: selectedSlot });
    for (const id of serviceIds) loginParams.append('service', id);
    const login = '/login?' + loginParams;
    const canBook = user?.role === 'customer';
    function chooseDate(value) {
        if (!value || value < today || value > max) return;
        setDate(value);
        if (value < start || value >= offsetDate(start, 7)) setStart(value);
        setSlot('');
    }
    function pageDays(delta) {
        const proposed = offsetDate(start, delta * 7);
        const next = proposed < today ? today : proposed > max ? max : proposed;
        setStart(next);
        chooseDate(next);
    }
    return <><PublicHeader settings={settings} user={user} booking/>
        <main className="booking-page"><div className="container section">
            <a className="text-link back-link" href="/"><ChevronLeft size={15}/> Back to home</a>
            <div className="section-title booking-heading"><div><p className="eyebrow"><span/> ONLINE BOOKING</p><h1>Let’s make your car’s day.</h1><p className="muted">Choose your clean, find your time, and we’ll take it from there.</p></div><span className="badge confirmed">No payment required to book</span></div>
            {!washes.length ? <p className="panel empty">Online booking is unavailable until a main wash is published.</p> :
            <Form className="booking-flow" disabled={!canBook || !wash || !selectedSlot} label="Confirm booking"
                submit={data => api('/reservations', 'POST', { ...data, date, slot: selectedSlot, service_ids: serviceIds, service_price: total.toFixed(2) })}
                onSuccess={(result, form) => { setConfirmation(result.reservation); form.reset(); setSlot(''); refresh(value => value + 1); }}
                footer={({ button, feedback }) => <aside className="booking-summary stack">
                    <section className="panel"><h2>Your fresh start</h2>
                        {!wash && <p className="muted">Choose one main wash to continue.</p>}
                        {selectedServices.length > 0 && <ul className="selected-services">{selectedServices.map(item => <li key={item.id}><strong>{item.name}</strong><span>{money(item.price)}</span></li>)}</ul>}
                        <ul><li><CalendarDays size={16}/>{dateLabel(date)}</li><li><Clock3 size={16}/>{selectedSlot ? time(selectedSlot) : 'Choose a time'}</li><li><MapPin size={16}/>{settings.address}</li></ul>
                        <div className="summary-total"><span>Total</span><strong>{wash ? money(total) : '—'}</strong></div>
                        {canBook ? button : !user ? <a className="button primary" href={login}><ArrowRight size={16}/> Log in to book</a> : <p className="muted">Use a customer account to book a wash.</p>}
                        <p className="muted pay-note">Pay at the wash. Protected by our <a href="/terms">Terms &amp; Privacy</a>.</p>{feedback}
                    </section>
                    <section className="panel booking-note"><CalendarDays size={19}/><div><h3>Plans change. We understand.</h3><p>You can cancel an upcoming reservation from your customer portal.</p></div></section>
                </aside>}>
                <div className="stack booking-fields">
                    {confirmation && <section className="panel"><h2>Reservation confirmed</h2><p>{dateLabel(confirmation.date)} · {time(confirmation.slot)}</p><BookingQr token={confirmation.check_in_token}/></section>}
                    <section className="panel"><h2>1. Choose your wash</h2>
                        <fieldset className="service-options"><legend>Choose one main wash</legend>
                            <div className="booking-services">{washes.map(item => <label className="booking-service" key={item.id}>
                                <input type="radio" name="main_wash" value={item.id} checked={washId === item.id} onChange={() => setWashId(item.id)}/>
                                <span>{item.name}{washId === item.id && <Check size={16} aria-hidden="true"/>}</span>
                                <strong>{money(item.price)}</strong><small>{item.description}</small>
                            </label>)}</div>
                        </fieldset>
                        {extras.length > 0 && <fieldset className="service-options booking-extras"><legend>Optional add-ons</legend>
                            <div className="booking-services">{extras.map(item => <label className="booking-service" key={item.id}>
                                <input type="checkbox" checked={extraIds.includes(item.id)} onChange={event => {
                                    const checked = event.target.checked;
                                    setExtraIds(current => checked ? [...current, item.id] : current.filter(id => id !== item.id));
                                }}/>
                                <span>{item.name}{extraIds.includes(item.id) && <Check size={16} aria-hidden="true"/>}</span>
                                <strong>+{money(item.price)}</strong><small>{item.description}</small>
                            </label>)}</div>
                        </fieldset>}
                    </section>
                    <section className="panel"><div className="section-title"><h2>2. Find a time that suits you</h2>
                        <div className="actions date-controls">
                            <label className="date-jump">
                                <span>Jump to date</span>
                                <input type="date" aria-label="Choose a specific date" min={today} max={max} value={date}
                                    onChange={event => chooseDate(event.target.value)}/>
                            </label>
                            <div className="actions date-nav"><button type="button" className="icon-button" aria-label="Previous week" onClick={() => pageDays(-1)} disabled={start <= today}><ChevronLeft size={17}/></button><span>{monthLabel(start.slice(0, 7))}</span><button type="button" className="icon-button" aria-label="Next week" onClick={() => pageDays(1)} disabled={start >= max}><ChevronRight size={17}/></button></div>
                        </div>
                    </div>
                        <DayStrip start={start} count={7} max={max} date={date} onSelect={chooseDate}/>
                        <div className="section-title booking-date-row">
                            <p className="booking-date">{dateLabel(date)}{!state.loading && !state.error && <span className="muted"> · {openCount ? `${openCount} open` : 'No open slots'}</span>}</p>
                            <div className="slot-legend" aria-hidden="true">
                                <span><i className="dot available"/> Available</span>
                                <span><i className="dot booked"/> Booked</span>
                                <span><i className="dot past"/> Passed</span>
                            </div>
                        </div>
                        <div className="time-grid time-grid-status">{schedule.map(item => <button type="button" key={item.slot}
                            className={'slot-card is-' + item.status}
                            disabled={!item.available}
                            aria-pressed={selectedSlot === item.slot}
                            onClick={() => item.available && setSlot(item.slot)}>
                            <strong>{time(item.slot)}</strong>
                            <span>{selectedSlot === item.slot ? 'Selected' : item.status === 'available' ? 'Available' : item.status === 'booked' ? 'Booked' : 'Passed'}</span>
                        </button>)}</div>
                        {state.loading && <p className="muted">Loading availability…</p>}
                        {!state.loading && !state.error && !openCount && <p className="muted">No open times left for this date. Choose another date above.</p>}<Message error={state.error}/>
                    </section>
                    <section className="panel"><h2>3. A few details, and you’re set</h2>
                        {canBook ? <><p className="muted">Booking as {user.name} · {user.email}</p><Field label="Vehicle or plate number" name="vehicle" maxLength="80" placeholder="e.g. Toyota Vios, ABC 1234"/></> : <p className="muted">Log in with your customer account to enter your vehicle details and confirm.</p>}
                    </section>
                </div>
            </Form>}
        </div></main>
        <PublicFooter settings={settings}/>
    </>;
}
