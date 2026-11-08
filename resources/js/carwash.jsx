import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { ArrowDownRight, ArrowRight, CalendarDays, CarFront, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Diamond, Droplets, Gauge, LayoutDashboard, LogOut, MapPin, QrCode, ReceiptText, Settings, Sparkles, Users } from 'lucide-react';
import './carwash.css';

let token = document.querySelector('meta[name="csrf-token"]').content;
async function api(path, method = 'GET', data) {
    const response = await fetch('/api' + path, {
        method,
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': token },
        body: data === undefined ? undefined : JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? 'Something went wrong.');
    if (result.token) token = result.token;
    return result;
}

const money = value => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(value);
const serviceNames = row => row.service_items?.length ? row.service_items.map(item => item.name).join(', ') : row.service;
const time = slot => {
    const [h, m] = slot.split(':').map(Number);
    return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 || h === 24 ? ' AM' : ' PM');
};
const monthLabel = month => new Date(month + '-01T12:00').toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
const dateLabel = date => new Date(date + 'T12:00').toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' });
const map = address => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address);

function useData(path, version = 0, pollMs = 0) {
    const [state, setState] = useState(null);
    useEffect(() => {
        if (!path) return;
        let active = true;
        let timer;
        async function load() {
            try {
                const data = await api(path);
                if (active) setState({ path, version, data, error: '', loading: false });
            } catch (error) {
                if (active) setState({ path, version, data: null, error: error.message, loading: false });
            } finally {
                if (active && pollMs) timer = setTimeout(load, pollMs);
            }
        }
        load();
        return () => { active = false; clearTimeout(timer); };
    }, [path, version, pollMs]);
    return state?.path === path && state.version === version
        ? state : { data: null, error: '', loading: Boolean(path) };
}
function Message({ error, children }) {
    if (!error && !children) return null;
    return <p className={'message ' + (error ? 'error' : 'success')} role={error ? 'alert' : 'status'}>{error || children}</p>;
}

function Form({ children, label, submit, onSuccess, disabled = false, className = '', footer }) {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    async function handle(event) {
        event.preventDefault();
        if (pending || disabled) return;
        const form = event.currentTarget;
        setPending(true);
        setError('');
        setMessage('');
        try {
            const result = await submit(Object.fromEntries(new FormData(form)));
            setMessage(result.message);
            onSuccess?.(result, form);
        } catch (failure) {
            setError(failure.message);
        } finally {
            setPending(false);
        }
    }
    const button = <button className="button primary" disabled={pending || disabled}><ArrowRight size={16}/>{pending ? 'Saving…' : label}</button>;
    const feedback = <Message error={error}>{message}</Message>;
    return <form className={'form ' + className} onSubmit={handle}>
        {children}
        {footer ? footer({ button, feedback }) : <>{button}{feedback}</>}
    </form>;
}

function Field({ label, name, type = 'text', ...props }) {
    return <label>{label}<input name={name} type={type} required {...props}/></label>;
}

function Brand({ name }) {
    return <a className="brand" href="/" aria-label={name + ' Car Wash home'}>
        <img src="/spade-car-wash-transparent.png" alt="Spade Car Wash" width="2094" height="751"/>
    </a>;
}

function PublicHeader({ settings, user, booking = false }) {
    return <header className="site-header"><div className="container navigation">
        <Brand name={settings.name}/>
        <nav aria-label="Main navigation"><a href="/#services">Services</a><a href="/#how-it-works">How it works</a><a href="/#booking">Availability</a><a href="/#location">Visit us</a></nav>
        <div className="actions"><a className="text-link" href={user ? '/portal' : '/login'}>{user ? 'My portal' : 'Log in'}</a>
            <a className="button primary" href={booking ? (user ? '/portal' : '/login?next=booking') : '/book'}><ArrowRight size={15}/>{booking ? 'My bookings' : 'Book a wash'}</a>
        </div>
    </div></header>;
}

function PublicFooter({ settings }) {
    return <footer><div className="container navigation"><Brand name={settings.name}/><small>© {new Date().getFullYear()} {settings.name} Car Wash</small><a href="/login?role=staff">Team login <ArrowRight size={15}/></a></div></footer>;
}

function offsetDate(date, days) {
    const result = new Date(date + 'T12:00Z');
    result.setUTCDate(result.getUTCDate() + days);
    return result.toISOString().slice(0, 10);
}

function DayStrip({ start, count, max, date, onSelect }) {
    return <div className="day-strip" style={{ '--days': count }}>
        {Array.from({ length: count }, (_, index) => offsetDate(start, index)).map(value => {
            const day = new Date(value + 'T12:00');
            return <button type="button" key={value} disabled={Boolean(max && value > max)} aria-label={dateLabel(value)} aria-pressed={date === value} onClick={() => onSelect(value)}>
                <span>{day.toLocaleDateString('en-PH', { weekday: 'short' })}</span><strong>{day.getDate()}</strong>
            </button>;
        })}
    </div>;
}

function HeroPhoto({ business }) {
    const state = useData('/slots?date=' + business.today);
    const next = state.data?.slots[0];
    return <div className="hero-photo" data-reveal="right">
        <img src="/tideway-wash.jpg" alt="A freshly washed silver car outside a coastal wash bay" fetchPriority="high"/>
        <a href="/book" className="hero-availability">
            <span className="service-icon"><CalendarDays size={18}/></span><span><small>A little time for a little shine</small><strong>{next ? 'Next available today · ' + time(next) : 'Check available wash times'}</strong></span><ArrowDownRight size={17}/>
        </a>
    </div>;
}

function Availability({ business }) {
    const [date, setDate] = useState(business.today);
    const state = useData('/slots?date=' + date);
    return <section id="booking" className="container section availability">
        <div data-reveal="left" className="reveal-copy"><p className="eyebrow">A GOOD TIME TO SHINE</p><h2>Make room for<br/>a fresh feeling.</h2><p className="muted">Check the schedule before you head over. Your spot is reserved in just a few moments.</p><a href="/book" className="button primary"><ArrowRight size={16}/> Check all availability</a></div>
        <div className="panel" data-reveal="right"><div className="section-title"><h3>{dateLabel(date)}</h3><span className="badge confirmed">Open until {time(business.settings.closes + ':00')}</span></div>
            <DayStrip start={business.today} count={5} date={date} onSelect={setDate}/>
            <div className="time-grid">{state.data?.slots.slice(0, 4).map(slot => <a key={slot} href={'/book?date=' + date + '&slot=' + slot}>{time(slot)}</a>)}</div>
            {state.loading ? <p className="muted">Loading availability…</p> : !state.error && !state.data?.slots.length ? <p className="muted">No times available. Choose another date.</p> : <small className="muted">Available times are shown in local business time.</small>}
            <Message error={state.error}/>
        </div>
    </section>;
}

function Landing({ business, user }) {
    const { settings, services } = business;
    const washes = services.filter(item => item.kind === 'wash');
    const extras = services.filter(item => item.kind === 'addon');
    const headline = settings.tagline.match(/^(.+?[.!?])\s+(.+)$/);
    const icons = [Droplets, Sparkles, Diamond];
    const landingContent = useRef(null);
    useEffect(() => {
        if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
        if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const content = landingContent.current;
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-revealed');
                    observer.unobserve(entry.target);
                }
            }
        }, { threshold: 0.12 });

        content.classList.add('scroll-reveals');
        content.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
        return () => {
            observer.disconnect();
            content.classList.remove('scroll-reveals');
        };
    }, []);
    return <>
        <PublicHeader settings={settings} user={user}/>
        <main ref={landingContent}>
            <div className="hero-band"><section className="container hero">
                <div className="hero-copy reveal-copy" data-reveal="left"><p className="eyebrow"><span/> PROFESSIONAL CAR CARE</p>
                    <h1>{headline ? <>{headline[1]} <span>{headline[2]}</span></> : settings.tagline}</h1>
                    <p className="intro">Good car care should feel effortless. Book a little shine with our friendly team and leave the rest to us.</p>
                    <div className="actions"><a href="/book" className="button primary"><ArrowRight size={17}/> Book your wash</a><a href="#services" className="button outline">Explore services</a></div>
                    <div className="hero-notes"><span><CalendarDays size={15}/> Easy online booking</span><span><Sparkles size={15}/> Care in every detail</span></div>
                </div>
                <HeroPhoto business={business}/>
            </section></div>
            <div className="benefit-band"><div className="container benefits">
                <span data-reveal="left"><Droplets/> Thoughtful water use</span><span data-reveal="left"><Sparkles/> Hand-finished with care</span><span data-reveal="right"><Clock3/> A time that works for you</span><span data-reveal="right"><ReceiptText/> Simple, upfront prices</span>
            </div></div>
            <section id="services" className="container section">
                <div className="section-title service-heading"><div data-reveal="left" className="reveal-copy"><p className="eyebrow">MADE FOR YOUR EVERYDAY</p><h2>Find your kind of clean.</h2></div><p className="muted" data-reveal="right">Choose a wash to see available times.</p></div>
                {!washes.length && <p className="panel empty">There are no washes available to book right now.</p>}
                <div className="service-grid">{washes.map((item, index) => {
                    const Icon = icons[index % icons.length];
                    return <article className="service-card reveal-copy" key={item.id} data-reveal={['left', 'center', 'right'][index % 3]}>
                        <div className="section-title"><span className="service-icon"><Icon size={23}/></span></div>
                        <h3>{item.name}</h3><p>{item.description}</p><div className="service-price"><strong>{money(item.price)}</strong><small> / vehicle</small></div>
                        <a className="button outline" href={'/book?service=' + item.id}>Book {item.name}<ArrowRight size={16}/></a>
                    </article>;
                })}</div>
                {washes.length > 0 && extras.length > 0 && <div className="service-extras">
                    <h3 data-reveal="left">Optional add-ons</h3>
                    <p className="muted" data-reveal="left">Add an extra to any main wash.</p>
                    <div className="service-grid">{extras.map((item, index) => <article className="service-card reveal-copy" key={item.id} data-reveal={index % 2 === 0 ? 'left' : 'right'}>
                        <h3>{item.name}</h3><p>{item.description}</p>
                        <a className="button outline" href={'/book?service=' + item.id}>Add to a wash · {money(item.price)}<ArrowRight size={16}/></a>
                    </article>)}</div>
                </div>}
            </section>
            <section id="how-it-works" className="steps-band"><div className="container steps">
                <div data-reveal="left" className="reveal-copy"><p className="eyebrow">LESS FUSS, MORE FRESH</p><h2>Your next clean,<br/>in three easy steps.</h2></div>
                {[
                    ['Pick your clean', 'Choose the service that fits your car and your day.'],
                    ['Make it your time', 'See live availability and reserve a time online.'],
                    ['Arrive. Relax. Shine.', 'Bring your car. We’ll take good care of the rest.'],
                ].map(([title, copy], index) => <article key={title} className="reveal-copy" data-reveal={index === 0 ? 'left' : 'right'}><span>0{index + 1}</span><h3>{title}</h3><p>{copy}</p></article>)}
            </div></section>
            <Availability business={business}/>
            <section id="location" className="container section visit">
                <img data-reveal="left" src="/tideway-detail.jpg" alt="A wash attendant drying a silver car by hand" loading="lazy"/>
                <div data-reveal="right" className="reveal-copy"><p className="eyebrow">YOUR NEIGHBORHOOD CAR CARE</p><h2>Come by. Leave brighter.</h2><p className="muted">Friendly people, careful hands, and a clean you can feel.</p>
                    <div className="visit-details"><div><h3>Find us</h3><p>{settings.address}</p><a href={'tel:' + settings.phone.replace(/[^+\d]/g, '')}>{settings.phone}</a></div>
                        <div><h3>Opening hours</h3><p>Daily, {time(settings.opens + ':00')} – {time(settings.closes + ':00')}</p></div></div>
                    <div className="actions"><a className="button outline" href={map(settings.address)} target="_blank" rel="noreferrer"><MapPin size={16}/> Get directions</a><a className="button primary" href="/book">Book a wash</a></div>
                </div>
            </section>
            <section className="closing-band"><div className="container section-title"><div data-reveal="left" className="reveal-copy"><h2>A little care. A lot of shine.</h2><p>Your next fresh start is one booking away.</p></div><a data-reveal="right" className="button primary" href="/book"><ArrowRight size={16}/> Find your time</a></div></section>
        </main>
        <PublicFooter settings={settings}/>
    </>;
}

function BookingPage({ business, user }) {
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
    const state = useData(washes.length ? '/slots?date=' + date : null, version);
    const selectedSlot = state.data?.slots.includes(slot) ? slot : '';
    const loginParams = new URLSearchParams({ next: 'booking', date, slot: selectedSlot });
    for (const id of serviceIds) loginParams.append('service', id);
    const login = '/login?' + loginParams;
    const canBook = user?.role === 'customer';
    function chooseDate(value) {
        setDate(value);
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
                        <p className="muted pay-note">Pay at the wash.</p>{feedback}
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
                    <section className="panel"><div className="section-title"><h2>2. Find a time that suits you</h2><div className="actions date-nav"><button type="button" className="icon-button" aria-label="Previous week" onClick={() => pageDays(-1)} disabled={start <= today}><ChevronLeft size={17}/></button><span>{monthLabel(start.slice(0, 7))}</span><button type="button" className="icon-button" aria-label="Next week" onClick={() => pageDays(1)} disabled={start >= max}><ChevronRight size={17}/></button></div></div>
                        <DayStrip start={start} count={7} max={max} date={date} onSelect={chooseDate}/>
                        <p className="booking-date">{dateLabel(date)}</p>
                        <div className="time-grid">{state.data?.slots.map(value => <button type="button" key={value} aria-pressed={selectedSlot === value} onClick={() => setSlot(value)}>{time(value)}</button>)}</div>
                        {state.loading && <p className="muted">Loading availability…</p>}
                        {!state.loading && !state.error && !state.data?.slots.length && <p className="muted">No times available. Choose another date.</p>}<Message error={state.error}/>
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
function AuthPage({ business, user, onUser }) {
    const reset = location.pathname.startsWith('/reset-password/');
    const [mode, setMode] = useState(reset ? 'reset' : 'login');
    const query = new URLSearchParams(location.search);
    const roles = { customer: 'Book a wash and manage your reservations.', staff: 'View the schedule and record your attendance.', admin: 'Manage bookings, sales, employees, and settings.' };
    const [role, setRole] = useState(Object.hasOwn(roles, query.get('role')) ? query.get('role') : 'customer');
    const titles = { login: 'Welcome back.', register: 'Create an account.', forgot: 'Reset your password.', reset: 'Set a new password.' };
    const endpoints = { login: '/login', register: '/register', forgot: '/forgot-password', reset: '/reset-password' };
    const bookingQuery = new URLSearchParams();
    for (const key of ['date', 'slot', 'service']) for (const value of query.getAll(key)) bookingQuery.append(key, value);
    const bookingUrl = '/book' + (bookingQuery.size ? '?' + bookingQuery : '');
    return <main className="auth-split">
        <aside className="auth-story"><div>
            <Brand name={business.settings.name}/>
            <p className="eyebrow">A LITTLE CARE GOES A LONG WAY</p>
            <h2>Good to see you.<br/>Better to see you shine.</h2>
            <p>From your next wash to a well-run workday, everything starts here.</p>
            <img src="/tideway-wash.jpg" alt="A freshly washed silver car outside the wash bay"/>
            <div className="auth-story-note"><Sparkles size={23}/><div><strong>Every detail. Every visit.</strong><p>Thoughtful car care, with a friendly human touch.</p></div></div>
        </div></aside>
        <div className="auth-main">
            <a className="text-link back-link" href={query.get('next') === 'booking' ? bookingUrl : '/'}><ChevronLeft size={16}/> Back to website</a>
            <section className="auth-form">
                <h1>{titles[mode]}</h1>
                {mode === 'login' && <p className="muted">Log in for a smoother day at {business.settings.name}.</p>}
                {mode === 'forgot' && <p className="muted">Enter the email address on your account to request a reset link.</p>}
                {user && mode === 'login' ? <a className="button primary" href="/portal">Open my portal <ArrowRight size={17}/></a> : <>
                    {mode === 'login' && <><div className="role-switch" aria-label="Account types">{Object.keys(roles).map(value => <button key={value} type="button" aria-pressed={value === role} onClick={() => setRole(value)}>{value}</button>)}</div><p className="muted role-description">{roles[role]}</p></>}
                    <Form key={mode} label={{ login: 'Log in', register: 'Create account', forgot: 'Send reset link', reset: 'Reset password' }[mode]}
                        submit={data => api(endpoints[mode], 'POST', { ...data, ...(mode === 'reset' ? { token: location.pathname.split('/').pop() } : {}) })}
                        onSuccess={result => {
                            if (result.user) {
                                onUser(result.user);
                                window.location.assign(result.user.role === 'customer' && query.get('next') === 'booking' ? bookingUrl : '/portal');
                            }
                        }}>
                        {mode === 'register' && <Field label="Full name" name="name" autoComplete="name"/>}
                        <Field label="Email address" name="email" type="email" autoComplete="email" defaultValue={query.get('email') ?? ''} placeholder="you@example.com"/>
                        {mode !== 'forgot' && <Field label="Password" name="password" type="password" minLength={mode === 'login' ? undefined : 12} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Enter your password"/>}
                        {mode === 'reset' && <Field label="Confirm password" name="password_confirmation" type="password" minLength="12" autoComplete="new-password"/>}
                        {mode === 'login' && <button type="button" className="forgot-link" onClick={() => setMode('forgot')}>Forgot password?</button>}
                    </Form>
                    <div className="auth-links">{mode === 'login' ? <><span>New here?</span><button type="button" onClick={() => setMode('register')}>Create a customer account</button></> : <a href={'/login' + location.search}>Back to login</a>}</div>
                </>}
                {mode === 'login' && !user && <p className="role-help"><Users size={17}/> Staff and admins can log in with the email linked to their employee account. Access is based on your assigned role.</p>}
            </section>
        </div>
    </main>;
}
function BookingQr({ token }) {
    const code = 'SPADE:' + token;
    const [image, setImage] = useState('');
    const [error, setError] = useState('');
    useEffect(() => {
        let active = true;
        import('qrcode').then(({ default: QRCode }) => QRCode.toDataURL(code, { width: 280 }))
            .then(url => { if (active) setImage(url); })
            .catch(() => { if (active) setError('The QR image could not load. Staff can enter the code below.'); });
        return () => { active = false; };
    }, [code]);

    return <div className="booking-qr">
        <p className="muted">Show this QR code to staff when you arrive. It works throughout your reservation date, even if you’re early or late.</p>
        {image ? <><img src={image} width="180" height="180" alt="Reservation check-in QR code"/>
            <a className="button outline" href={image} download="spade-check-in.png">Download QR code</a></> : !error && <p role="status">Preparing your QR code…</p>}
        <Message error={error}/>
        <div className="manual-check-in"><strong>Manual check-in code</strong><code>{code}</code></div>
    </div>;
}

function CheckIn({ onSuccess }) {
    const video = useRef(null);
    const controls = useRef(null);
    const cameraRun = useRef(0);
    const active = useRef(false);
    const processing = useRef(false);
    const [cameraOn, setCameraOn] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        active.current = true;
        return () => {
            active.current = false;
            cameraRun.current++;
            controls.current?.stop();
        };
    }, []);

    function stopCamera() {
        cameraRun.current++;
        controls.current?.stop();
        controls.current = null;
        setCameraOn(false);
    }

    async function checkIn(code) {
        if (!active.current || processing.current) return;
        processing.current = true;
        stopCamera();
        setBusy(true);
        setError('');
        try {
            const result = await api('/reservations/check-in', 'POST', { code: code.trim() });
            if (active.current) onSuccess(result);
        } catch (failure) {
            if (active.current) setError(failure.message);
        } finally {
            processing.current = false;
            if (active.current) setBusy(false);
        }
    }

    async function startCamera() {
        const run = ++cameraRun.current;
        setCameraOn(true);
        setError('');
        try {
            const { BrowserQRCodeReader } = await import('@zxing/browser');
            if (run !== cameraRun.current) return;
            const reader = new BrowserQRCodeReader();
            const scanner = await reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, video.current, (result, _, current) => {
                if (result && run === cameraRun.current) {
                    controls.current = current;
                    checkIn(result.getText());
                }
            });
            if (run === cameraRun.current) controls.current = scanner;
            else scanner.stop();
        } catch {
            if (run === cameraRun.current) {
                stopCamera();
                setError('Could not open the camera. Upload a QR image or enter the code below.');
            }
        }
    }

    async function scanImage(event) {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        const url = URL.createObjectURL(file);
        setBusy(true);
        setError('');
        try {
            const { BrowserQRCodeReader } = await import('@zxing/browser');
            const result = await new BrowserQRCodeReader().decodeFromImageUrl(url);
            await checkIn(result.getText());
        } catch {
            if (active.current) setError('No QR code was found in that image. Try a clearer image or enter the code.');
        } finally {
            URL.revokeObjectURL(url);
            if (active.current) setBusy(false);
        }
    }

    return <section className="panel check-in-panel">
        <h2>Scan a booking QR code</h2>
        <p className="muted">Scan anytime on the reservation date to record the customer’s actual arrival time.</p>
        <div className="actions">{cameraOn
            ? <button className="button outline" onClick={stopCamera}>Stop camera</button>
            : <button className="button primary" onClick={startCamera} disabled={busy}><QrCode size={17}/> Start camera</button>}</div>
        <video ref={video} hidden={!cameraOn} playsInline muted aria-label="QR scanner camera preview"/>
        <label>Or upload a QR image<input type="file" accept="image/*" disabled={cameraOn || busy} onChange={scanImage}/></label>
        <form className="form" onSubmit={event => {
            event.preventDefault();
            checkIn(new FormData(event.currentTarget).get('code'));
        }}>
            <Field label="Or enter the check-in code" name="code" autoComplete="off" placeholder="SPADE:…" maxLength="46"/>
            <button className="button outline" disabled={busy}>{busy ? 'Checking…' : 'Confirm arrival'}</button>
        </form>
        <Message error={error}/>
    </section>;
}

function Calendar({ month, date, onSelect, rows }) {
    const [year, number] = month.split('-').map(Number);
    const offset = new Date(year, number - 1, 1).getDay();
    const days = new Date(year, number, 0).getDate();
    const counts = rows.reduce((result, row) => {
        if (row.status !== 'cancelled') {
            const day = result[row.date] ??= { reservations: 0, arrivals: 0 };
            day.reservations++;
            if (row.checked_in_at) day.arrivals++;
        }
        return result;
    }, {});
    return <div className="calendar">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <span className="weekday" key={day}>{day}</span>)}
        {Array.from({ length: offset }, (_, i) => <span key={'empty' + i}/>)}
        {Array.from({ length: days }, (_, i) => {
            const key = month + '-' + String(i + 1).padStart(2, '0');
            const { reservations = 0, arrivals = 0 } = counts[key] ?? {};
            return <button key={key} type="button" aria-pressed={date === key} aria-label={dateLabel(key) + ', ' + reservations + ' reservations, ' + arrivals + ' checked in'} onClick={() => onSelect(key)}>
                {i + 1}{reservations > 0 && <small>{reservations}{arrivals > 0 && <span className="calendar-arrivals"> · {arrivals} in</span>}</small>}
            </button>;
        })}
    </div>;
}

function DataTable({ headings, rows, empty }) {
    if (!rows.length) return <p className="empty">{empty}</p>;
    return <div className="table-wrap"><table><thead><tr>{headings.map(heading => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
        <tbody>{rows.map(({ id, cells }) => <tr key={id}>{cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody>
    </table></div>;
}

function ReservationStatus({ row, showArrival = false }) {
    let status = row.status;
    if (status === 'confirmed') {
        if (row.checked_in_at) status = 'checked-in';
        else if (showArrival) status = 'pending';
    }
    return <span className={'badge ' + status}>{status === 'checked-in' ? 'Checked in' : status}</span>;
}

function Reservations({ month, today, arrivalDate, role, version, update, onAction, move }) {
    const [picked, select] = useState(arrivalDate ?? today);
    const date = picked.startsWith(month) ? picked : month + '-01';
    const state = useData('/reservations?month=' + month, version, role === 'customer' ? 0 : 10000);
    const rows = state.data ?? [];
    const day = rows.filter(row => row.date === date);
    return <div className="portal-grid">
        <section className="panel"><div className="section-title"><h2>{monthLabel(month)}</h2><div className="actions"><button className="icon-button" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft size={19}/></button><button className="icon-button" aria-label="Next month" onClick={() => move(1)}><ChevronRight size={19}/></button></div></div>
            <Calendar month={month} date={date} onSelect={select} rows={rows}/><Message error={state.error}/>
        </section>
        <section className="panel"><p className="eyebrow"><span/> DAILY SCHEDULE</p><h2>{dateLabel(date)}</h2>
            {state.loading ? <p>Loading reservations…</p> : day.length ? <div className="reservation-list">{day.map(row => <article key={row.id}>
                <div className="section-title"><strong>{time(row.slot)}</strong><ReservationStatus row={row} showArrival={role !== 'customer'}/></div>
                <h3>{serviceNames(row)}</h3><p>{role === 'customer' ? row.vehicle : row.customer + ' · ' + row.vehicle}</p>
                {row.checked_in_at && <p className="muted">Arrived at {time(row.checked_in_at.slice(11, 16))}</p>}
                {row.check_in_token && date >= today && <details><summary>Show QR and check-in code</summary><BookingQr token={row.check_in_token}/></details>}
                {row.status === 'confirmed' && (role === 'admin' || (role === 'customer' && date >= today && !row.checked_in_at)) && <div className="actions">
                    {role === 'admin' && <button className="button outline" onClick={() => onAction(async () => { const result = await api('/reservations/' + row.id, 'PATCH', { status: 'completed' }); update(); return result; })}>Mark complete</button>}
                    <button className="button outline" onClick={() => onAction(async () => { const result = await api('/reservations/' + row.id, 'PATCH', { status: 'cancelled' }); update(); return result; })}>Cancel booking</button>
                </div>}
            </article>)}</div> : <p className="empty">No reservations for this date.</p>}
        </section>
    </div>;
}

function Attendance({ role, today, month, version, update }) {
    const state = useData('/attendance?month=' + month, version);
    const todayState = useData(role === 'staff' && month !== today.slice(0, 7) ? '/attendance?month=' + today.slice(0, 7) : null, version);
    const current = (month === today.slice(0, 7) ? state.data : todayState.data)?.find(row => row.date === today);
    const ready = month === today.slice(0, 7) ? state.data : todayState.data;
    return <>
        {role === 'staff' && <section className="panel"><h2>Today’s shift</h2><p className="muted">{dateLabel(today)}</p>
            {ready && !current?.clock_out && <Form key={current?.id ?? 'in'} label={current ? 'Clock out' : 'Clock in'} submit={() => api('/attendance', 'POST', { action: current ? 'out' : 'in' })} onSuccess={update}/>}
            {current?.clock_out && <p className="badge completed">Shift complete</p>}<Message error={todayState.error}/>
        </section>}
        <section className="panel"><h2>Attendance records</h2><Message error={state.error}/>
            <DataTable headings={['Employee', 'Date', 'Clock in', 'Clock out']} empty={state.loading ? 'Loading attendance…' : 'No attendance recorded this month.'} rows={(state.data ?? []).map(row => ({
                id: row.id, cells: [row.name, row.date, time(row.clock_in.split(' ')[1]), row.clock_out ? time(row.clock_out.split(' ')[1]) : 'In progress'],
            }))}/>
        </section>
    </>;
}

function Employees({ version, update }) {
    const state = useData('/employees', version);
    return <div className="portal-grid"><section className="panel"><h2>Staff accounts</h2><Message error={state.error}/>
        <DataTable headings={['Name', 'Email']} empty={state.loading ? 'Loading employees…' : 'No employees added yet.'} rows={(state.data ?? []).map(row => ({ id: row.id, cells: [row.name, row.email] }))}/>
    </section><section className="panel"><h2>Add employee</h2>
        <Form label="Create staff account" submit={data => api('/employees', 'POST', data)} onSuccess={(_, form) => { form.reset(); update(); }}>
            <Field label="Name" name="name"/><Field label="Email address" name="email" type="email"/><Field label="Initial password" name="password" type="password" minLength="12" autoComplete="new-password"/>
        </Form>
    </section></div>;
}

function Services() {
    const [selected, setSelected] = useState(null);
    const [version, refresh] = useState(0);
    const state = useData('/services', version);
    return <div className="portal-grid">
        <section className="panel">
            <div className="section-title"><h2>Service menu</h2><button type="button" className="button outline" onClick={() => setSelected(null)}>Add a service</button></div>
            <Message error={state.error}/>
            {state.loading && <p className="muted">Loading services…</p>}
            {state.data?.length === 0 && <p className="empty">Add your first service to open online booking.</p>}
            <div className="admin-services">{state.data?.map(item => <button type="button" key={item.id} aria-pressed={selected?.id === item.id} onClick={() => setSelected(item)}>
                <span><strong>{item.name}</strong><small>{item.kind === 'addon' ? 'Add-on' : 'Main wash'} · {money(item.price)}</small></span>
                <span className={'badge ' + (item.is_visible ? 'confirmed' : '')}>{item.is_visible ? 'Published' : 'Hidden'}</span>
                <ChevronRight size={16}/>
            </button>)}</div>
        </section>
        <section className="panel">
            <h2>{selected ? 'Edit service' : 'Add a service'}</h2>
            <Form key={selected?.id ?? 'new'} label={selected ? 'Save changes' : 'Add service'}
                submit={data => api(selected ? '/services/' + selected.id : '/services', selected ? 'PATCH' : 'POST', data)}
                onSuccess={(_, form) => { if (!selected) form.reset(); refresh(value => value + 1); }}>
                <Field label="Service name" name="name" maxLength="100" defaultValue={selected?.name}/>
                <label>Description<textarea name="description" rows="4" required maxLength="500" defaultValue={selected?.description}/></label>
                <Field label="Price per vehicle (₱)" name="price" type="number" min="0.01" max="99999999.99" step="0.01" defaultValue={selected?.price}/>
                <label>Service type<select name="kind" defaultValue={selected?.kind ?? 'wash'}>
                    <option value="wash">Main wash</option><option value="addon">Optional add-on</option>
                </select></label>
                <label>Customer visibility<select name="is_visible" defaultValue={selected?.is_visible === false ? '0' : '1'}>
                    <option value="1">Published and bookable</option><option value="0">Hidden</option>
                </select></label>
            </Form>
        </section>
    </div>;
}

function Sales({ month, version, update, trend }) {
    const state = useData('/sales?month=' + month, version);
    const bookings = useData(trend ? null : '/reservations?month=' + month, version);
    const linked = new Set((state.data?.transactions ?? []).map(row => row.reservation_id));
    const completed = (bookings.data ?? []).filter(row => row.status === 'completed' && !linked.has(row.id));
    if (trend) {
        const transactions = state.data?.transactions ?? [];
        return <div className="stack"><Message error={state.error}/>
            <div className="metric-grid">
                <Metric icon={Gauge} label="Recorded sales" value={state.data ? money(state.data.total) : '…'}/>
                <Metric icon={ReceiptText} label="Transactions" value={state.data ? transactions.length : '…'}/>
                <Metric icon={CalendarDays} label="Average sale" value={state.data ? money(transactions.length ? state.data.total / transactions.length : 0) : '…'}/>
            </div>
            <SalesTrend transactions={transactions}/>
        </div>;
    }
    return <div className="portal-grid"><div className="stack">
        <section className="panel"><p className="eyebrow"><span/> {monthLabel(month)}</p><h2>{state.data ? money(state.data.total) : 'Monthly sales'}</h2><p className="muted">Recorded sales</p></section>
        <section className="panel"><h2>Transaction history</h2><Message error={state.error}/>
            <DataTable headings={['Date', 'Description', 'Method', 'Amount', 'Recorded by']} empty={state.loading ? 'Loading transactions…' : 'No transactions recorded this month.'} rows={(state.data?.transactions ?? []).map(row => ({
                id: row.id, cells: [row.recorded_at.slice(0, 10), row.description, row.method, money(row.amount), row.cashier],
            }))}/>
        </section>
    </div><section className="panel"><h2>Record a sale</h2>
        <Form label="Save transaction" submit={data => api('/sales', 'POST', data)} onSuccess={(_, form) => { form.reset(); update(); }}>
            <label>Reservation<select name="reservation_id" onChange={event => {
                const reservation = completed.find(row => String(row.id) === event.target.value);
                const fields = event.target.form.elements;
                fields.namedItem('description').value = reservation ? Array.from(serviceNames(reservation)).slice(0, 255).join('') : '';
                fields.namedItem('amount').value = reservation?.service_price ?? '';
            }}><option value="">Walk-in / no linked reservation</option>
                {completed.map(row => <option value={row.id} key={row.id}>{row.date} · {row.customer} · {serviceNames(row)}</option>)}
            </select></label>
            <Field label="Description" name="description" placeholder="e.g. Express Wash"/>
            <Field label="Amount (₱)" name="amount" type="number" min="0.01" step="0.01"/>
            <label>Payment method<select name="method"><option>Cash</option><option>Card</option><option>E-wallet</option></select></label>
        </Form>
    </section></div>;
}

const themes = [
    ['light', 'Light', 'Bright backgrounds and clear contrast.'],
    ['dark', 'Dark', 'Deep navy backgrounds with lighter text.'],
    ['comfort', 'Eye Comfort', 'Warm, softer colors and less glare.'],
    ['system', 'System', 'Follow your device’s light or dark setting.'],
];

async function revealAppearance(option, updateAppearance) {
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !option.isConnected) {
        updateAppearance();
        return;
    }

    const { left, top, width, height } = option.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    if (x < 0 || x > window.innerWidth || y < 0 || y > window.innerHeight) {
        updateAppearance();
        return;
    }

    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const { style } = document.documentElement;
    style.setProperty('--theme-reveal-origin', `${x}px ${y}px`);
    style.setProperty('--theme-reveal-radius', `${radius}px`);
    try {
        const transition = document.startViewTransition(() => flushSync(updateAppearance));
        await transition.finished;
    } finally {
        style.removeProperty('--theme-reveal-origin');
        style.removeProperty('--theme-reveal-radius');
    }
}

function AccountSettings({ user, business, onUser, onBusiness, changeAppearance, appearancePending, appearanceError }) {
    const { settings } = business;
    const [colorDraft, setColorDraft] = useState(null);
    const savedColor = (user.primary_color ?? settings.accent).toLowerCase();
    const primaryColor = colorDraft ?? savedColor;

    async function savePrimaryColor(color, option) {
        if (await changeAppearance({ primary_color: color }, option)) setColorDraft(null);
    }

    return <div className="stack">
        {user.role === 'admin' && <section className="panel"><h2>Website settings</h2>
            <Form label="Save website settings" submit={data => api('/business', 'PATCH', data)} onSuccess={onBusiness}>
                <Field label="Business name" name="name" defaultValue={settings.name}/>
                <Field label="Headline" name="tagline" defaultValue={settings.tagline}/>
                <Field label="Address" name="address" defaultValue={settings.address}/>
                <Field label="Phone" name="phone" type="tel" defaultValue={settings.phone}/>
                <Field label="Opening hour (0–23)" name="opens" type="number" min="0" max="23" defaultValue={settings.opens}/>
                <Field label="Closing hour (1–24)" name="closes" type="number" min="1" max="24" defaultValue={settings.closes}/>
                <Field label="Accent color" name="accent" type="color" defaultValue={settings.accent}/>
            </Form>
        </section>}
        <div className="stack settings-account">
            <section className="panel"><h2>Edit profile</h2>
                <Form label="Save profile" submit={data => api('/profile', 'PATCH', data)} onSuccess={({ user: profile }) => {
                    onUser(current => current?.id === profile.id ? { ...current, name: profile.name, email: profile.email } : current);
                }}>
                    <Field label="Name" name="name" defaultValue={user.name} autoComplete="name"/>
                    <Field label="Email address" name="email" type="email" defaultValue={user.email} autoComplete="email"/>
                    <Field label="Current password" name="current_password" type="password" autoComplete="current-password"/>
                </Form>
            </section>
            <section className="panel"><h2>Change password</h2>
                <Form label="Update password" submit={data => api('/password', 'PUT', data)} onSuccess={(_, form) => form.reset()}>
                    <Field label="Current password" name="current_password" type="password" autoComplete="current-password"/>
                    <Field label="New password" name="password" type="password" minLength="12" autoComplete="new-password"/>
                    <Field label="Confirm new password" name="password_confirmation" type="password" minLength="12" autoComplete="new-password"/>
                </Form>
            </section>
        </div>
        <section className="panel">
            <h2 id="appearance-heading">Appearance</h2>
            <p className="muted">Your theme and primary color follow your account when you sign in.</p>
            <div className="theme-options" role="group" aria-labelledby="appearance-heading">
                {themes.map(([value, label, description]) => <label className="theme-option" key={value}>
                    <input type="radio" name="display-theme" value={value} checked={user.theme === value} disabled={appearancePending}
                        onChange={event => changeAppearance({ theme: value }, event.currentTarget.closest('label'))}/>
                    <span><strong>{label}</strong><small>{description}</small></span>
                </label>)}
            </div>
            <form className="primary-color-settings" onSubmit={event => {
                event.preventDefault();
                savePrimaryColor(primaryColor, event.nativeEvent.submitter ?? event.currentTarget);
            }}>
                <label>Primary color<input type="color" value={primaryColor} disabled={appearancePending} onInput={event => setColorDraft(event.currentTarget.value)}/></label>
                <div className="actions">
                    <button className="button primary" type="submit" disabled={appearancePending || primaryColor === savedColor}>Apply color</button>
                    <button className="button outline" type="button" disabled={appearancePending || !user.primary_color}
                        onClick={event => savePrimaryColor(null, event.currentTarget)}>Use website default</button>
                </div>
            </form>
            <Message error={appearanceError}/>
        </section>
    </div>;
}

function SalesTrend({ transactions }) {
    const weeks = Array(5).fill(0);
    for (const row of transactions) {
        const day = Number(row.recorded_at.slice(8, 10));
        weeks[Math.floor((day - 1) / 7)] += Number(row.amount);
    }
    const scale = Math.max(1, ...weeks);
    return <section className="panel"><h2>Revenue trend</h2><p className="muted">Sales recorded by week of the month</p>
        <div className="sales-bars">{weeks.map((amount, index) => <div key={index}>
            <span>{money(amount)}</span><div className="bar-track" aria-hidden="true"><span style={{ height: amount / scale * 100 + '%' }}/></div><span>Week {index + 1}</span>
        </div>)}</div>
    </section>;
}

function Metric({ icon: Icon, label, value }) {
    return <section className="panel metric"><div className="section-title"><span>{label}</span><span className="service-icon"><Icon/></span></div><h2>{value}</h2></section>;
}

function Portal({ business, user, onUser, onBusiness }) {
    const { role } = user;
    const { today, settings } = business;
    const [tab, setTab] = useState(role === 'admin' ? 'Overview' : 'Reservations');
    const [menuOpen, setMenuOpen] = useState(false);
    const menuToggle = useRef(null);
    const [month, setMonth] = useState(today.slice(0, 7));
    const [arrivalDate, setArrivalDate] = useState(null);
    const [version, setVersion] = useState(0);
    const [notice, setNotice] = useState({});
    const [busy, setBusy] = useState(false);
    const [appearancePending, setAppearancePending] = useState(false);
    const [appearanceError, setAppearanceError] = useState('');
    const update = () => setVersion(value => value + 1);
    const navigation = [
        ['Operations', [
            ...(role === 'admin' ? [['Overview', LayoutDashboard]] : []),
            ['Reservations', CalendarDays],
            ...(role !== 'customer' ? [['Check in', QrCode]] : []),
            ...(role === 'admin' ? [['Services', Droplets], ['Sales records', Gauge], ['Transactions', ReceiptText]] : []),
        ]],
        ...(role !== 'customer' ? [['Team', [
            ...(role === 'admin' ? [['Employees', Users]] : []),
            ['Attendance', Clock3],
        ]]] : []),
        ['Account', [['Settings', Settings]]],
    ];
    const overviewSales = useData(tab === 'Overview' ? '/sales?month=' + month : null, version);
    const overviewBookings = useData(tab === 'Overview' ? '/reservations?month=' + today.slice(0, 7) : null, version, 10000);
    const todayRows = overviewBookings.data?.filter(row => row.date === today) ?? [];
    const move = delta => {
        const date = new Date(month + '-01T12:00Z');
        date.setUTCMonth(date.getUTCMonth() + delta);
        setMonth(date.toISOString().slice(0, 7));
    };
    function openTab(label) {
        setTab(label);
        setNotice({});
        setMenuOpen(false);
        if (menuOpen) menuToggle.current?.focus();
    }
    async function onAction(action) {
        if (busy) return;
        setBusy(true);
        setNotice({});
        try {
            setNotice(await action());
        } catch (error) {
            setNotice({ error: error.message });
        } finally {
            setBusy(false);
        }
    }
    async function changeAppearance(changes, option) {
        if (appearancePending) return false;
        setAppearancePending(true);
        setAppearanceError('');
        const previous = { theme: user.theme, primary_color: user.primary_color };
        const apply = values => onUser(current => current?.id === user.id ? { ...current, ...values } : current);
        const [animation, save] = await Promise.allSettled([
            revealAppearance(option, () => apply(changes)),
            api('/profile/theme', 'PATCH', changes),
        ]);
        setAppearancePending(false);

        if (save.status === 'rejected') {
            apply(previous);
            setAppearanceError(save.reason.message);
            return false;
        }
        if (animation.status === 'rejected') apply(save.value);
        return true;
    }
    const title = tab === 'Overview' ? 'A fresh look at your day.' : tab === 'Reservations' && role === 'staff' ? 'A clear view of the day.' : tab;
    const descriptions = {
        Overview: 'Review the schedule and track how the wash bay is doing.',
        Reservations: 'Choose a date to see the reservation details.',
        'Check in': 'Scan a customer’s booking QR code to record their arrival.',
        Services: 'Manage what customers see and can book.',
        'Sales records': 'Track recorded revenue by month.',
        Transactions: 'Review payment history and record a new sale.',
        Employees: 'Manage the people behind the shine.',
        Attendance: 'Review clock-in and clock-out times.',
        Settings: 'Manage your account and website preferences.',
    };
    return <div className={'workspace workspace-' + role}>
        <aside className="sidebar">
            <div className="sidebar-heading"><Brand name={settings.name}/><p className="eyebrow">{role.toUpperCase()} WORKSPACE</p>
                <button ref={menuToggle} className="portal-menu-toggle" type="button" aria-label={'Portal menu: ' + tab} aria-expanded={menuOpen} aria-controls="portal-menu" onClick={() => setMenuOpen(open => !open)}>
                    {tab}<ChevronDown size={16}/>
                </button>
            </div>
            <div id="portal-menu" className="portal-menu" data-open={menuOpen}>
                <nav aria-label="Portal navigation">{navigation.map(([group, items]) => <div className="portal-nav-group" key={group}>
                    <p>{group}</p>{items.map(([label, Icon]) => <button type="button" key={label} aria-current={tab === label ? 'page' : undefined} onClick={() => openTab(label)}><Icon size={18}/>{label}</button>)}
                </div>)}</nav>
                <div className="sidebar-bottom"><a href="/"><CarFront size={18}/> View website</a><button onClick={() => onAction(async () => { await api('/logout', 'POST'); window.location.assign('/'); return {}; })}><LogOut size={18}/> Log out</button></div>
            </div>
        </aside>
        <div className="workspace-content">
            <div className="workspace-bar"><span>{settings.name} / <strong>{tab}</strong></span><div className="actions"><span>{user.name}</span><span className="user-dot" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span></div></div>
            <main className="workspace-main">
                <header className="workspace-header"><div>{tab === 'Overview' && <p className="eyebrow"><span/> {dateLabel(today)}</p>}<h1>{title}</h1><p className="muted">{descriptions[tab]}</p></div>
                    {['Overview', 'Attendance', 'Sales records', 'Transactions'].includes(tab) && <label>Reporting month<input aria-label="Reporting month" type="month" value={month} onChange={event => event.target.value && setMonth(event.target.value)}/></label>}
                    {role === 'customer' && tab === 'Reservations' && <a className="button primary" href="/book"><ArrowRight size={17}/> Book a wash</a>}
                </header>
                <Message error={notice.error}>{notice.message}</Message>
                <div className="stack" aria-busy={busy}>
                    {tab === 'Overview' && <>
                        <Message error={overviewSales.error || overviewBookings.error}/>
                        <div className="metric-grid">
                            <Metric icon={Gauge} label="Monthly sales" value={overviewSales.data ? money(overviewSales.data.total) : '…'}/>
                            <Metric icon={CalendarDays} label="Pending arrivals today" value={overviewBookings.data ? todayRows.filter(row => row.status === 'confirmed' && !row.checked_in_at).length : '…'}/>
                            <Metric icon={ReceiptText} label="Monthly transactions" value={overviewSales.data?.transactions.length ?? '…'}/>
                        </div>
                        <div className="portal-grid">
                            <SalesTrend transactions={overviewSales.data?.transactions ?? []}/>
                            <section className="panel"><h2>Operations at a glance</h2><p className="muted">{dateLabel(today)}</p><div className="actions">
                                <button className="button primary" onClick={() => { setMonth(today.slice(0, 7)); openTab('Reservations'); }}><ArrowRight size={16}/> Open calendar</button>
                                <button className="button outline" onClick={() => openTab('Transactions')}>Record a sale</button>
                            </div></section>
                        </div>
                        <section className="panel"><h2>Today’s reservations</h2><DataTable headings={['Time', 'Customer', 'Service', 'Vehicle', 'Status']}
                            empty={overviewBookings.loading ? 'Loading reservations…' : 'No reservations for today.'}
                            rows={todayRows.map(row => ({ id: row.id, cells: [time(row.slot), row.customer, serviceNames(row), row.vehicle, <ReservationStatus row={row} showArrival/>] }))}/></section>
                    </>}
                    {tab === 'Reservations' && <Reservations {...{ month, today, arrivalDate, role, version, update, onAction, move }}/>}
                    {tab === 'Check in' && <CheckIn onSuccess={result => {
                        setArrivalDate(result.date);
                        setMonth(result.date.slice(0, 7));
                        openTab('Reservations');
                        setNotice({ message: result.message });
                        update();
                    }}/>}
                    {tab === 'Services' && <Services/>}
                    {tab === 'Attendance' && <Attendance {...{ role, today, month, version, update }}/>}
                    {tab === 'Employees' && <Employees {...{ version, update }}/>}
                    {['Sales records', 'Transactions'].includes(tab) && <Sales key={tab} trend={tab === 'Sales records'} {...{ month, version, update }}/>}
                    {tab === 'Settings' && <AccountSettings {...{ business, user, onUser, onBusiness, changeAppearance, appearancePending, appearanceError }}/>}
                </div>
            </main>
        </div>
    </div>;
}
function App() {
    const [user, setUser] = useState(null);
    const [business, setBusiness] = useState(null);
    const [error, setError] = useState('');
    const [ready, setReady] = useState(false);
    const theme = user?.theme ?? 'light';
    const primaryColor = user?.primary_color;
    const accent = primaryColor ?? business?.settings.accent;
    useLayoutEffect(() => {
        const root = document.documentElement;
        root.dataset.theme = theme;
        root.toggleAttribute('data-custom-primary', Boolean(primaryColor));
        root.style.setProperty('--accent', accent ?? '');
    }, [theme, primaryColor, accent]);
    async function refreshBusiness() {
        try {
            const result = await api('/business');
            document.title = result.settings.name + ' · Car Wash';
            setBusiness(result);
        } catch (failure) {
            setError(failure.message);
        }
    }
    useEffect(() => {
        Promise.all([refreshBusiness(), api('/session').then(result => setUser(result.user))])
            .then(() => setReady(true)).catch(failure => setError(failure.message));
    }, []);
    if (error && !business) return <main className="container section"><h1>Spade Car Wash</h1><Message error={error}/></main>;
    if (error && !ready) return <main className="container section"><Message error={error}/></main>;
    if (!ready || !business) return <p className="container section" role="status">Loading Spade Car Wash…</p>;
    if (location.pathname === '/portal') {
        if (!user) return <AuthPage business={business} user={user} onUser={setUser}/>;
        return <Portal business={business} user={user} onUser={setUser} onBusiness={refreshBusiness}/>;
    }
    if (location.pathname === '/book') return <BookingPage business={business} user={user}/>;
    if (location.pathname !== '/') return <AuthPage business={business} user={user} onUser={setUser}/>;
    return <Landing business={business} user={user}/>;
}

createRoot(document.getElementById('root')).render(<App/>);

