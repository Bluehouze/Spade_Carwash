import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowRight, CalendarDays, Check, ChevronDown, Clock3, MapPin, QrCode, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { useData } from '../shared/api';
import { Message } from '../shared/components';
import { dateLabel, map, money, offsetDate, time } from '../shared/format';
import { DayStrip, PublicFooter, PublicHeader } from './PublicLayout';

const faqs = [
    ['Do I need to pay online to reserve a slot?', 'No. Booking online holds your bay with zero upfront deposit—just pay by cash, card, or e-wallet at the wash.'],
    ['How does QR check-in work when I arrive?', 'Right after booking, your confirmation and customer portal show a QR code. Show it to our bay attendant on arrival to log your check-in immediately.'],
    ['What if I arrive a bit early or run late?', 'Your QR check-in stays valid throughout your reservation date. Let the bay team know when you pull in and we’ll slot you right in.'],
    ['Can I cancel or change my wash?', 'Yes. Sign in to your customer portal anytime before check-in to cancel an upcoming booking and pick a new slot.'],
];

function HeroPhoto({ business }) {
    const state = useData('/slots?date=' + business.today);
    const next = state.data?.slots[0];
    return <div className="hero-photo" data-reveal="right">
        <img src="/tideway-wash.jpg" alt="A freshly washed silver car outside a coastal wash bay" fetchPriority="high"/>
        <a href="/book" className="hero-availability">
            <span className="live-dot" aria-hidden="true"/>
            <span>
                <small>Live bay schedule</small>
                <strong>{next ? 'Next open bay today · ' + time(next) : 'View open bay times'}</strong>
            </span>
            <ArrowDownRight size={17}/>
        </a>
    </div>;
}

function Availability({ business }) {
    const max = offsetDate(business.today, 90);
    const [date, setDate] = useState(business.today);
    const state = useData('/slots?date=' + date + '&all=1');
    const schedule = state.data?.schedule ?? [];
    const openCount = state.data?.slots.length ?? 0;
    return <section id="booking" className="container section availability">
        <div data-reveal="left" className="reveal-copy">
            <p className="section-kicker">03 / Live bay schedule</p>
            <h2>Check open bays before you drive over.</h2>
            <p className="muted">Pick any date to see which hours are open and which are already booked in real time.</p>
            <a href={'/book?date=' + date} className="button primary"><ArrowRight size={16}/> Book for this date</a>
        </div>
        <div className="panel" data-reveal="right">
            <div className="section-title">
                <div>
                    <h3>{dateLabel(date)}</h3>
                    {!state.loading && !state.error && <small className="muted">{openCount ? `${openCount} ${openCount === 1 ? 'slot' : 'slots'} available` : 'Fully booked / closed for the day'}</small>}
                </div>
                <label className="date-jump">
                    <span>Pick date</span>
                    <input type="date" aria-label="Check specific date" min={business.today} max={max} value={date}
                        onChange={event => event.target.value && setDate(event.target.value)}/>
                </label>
            </div>
            <DayStrip start={business.today} count={5} max={max} date={date} onSelect={setDate}/>
            <div className="slot-legend" aria-hidden="true">
                <span><i className="dot available"/> Available</span>
                <span><i className="dot booked"/> Booked</span>
                <span><i className="dot past"/> Passed</span>
            </div>
            <div className="time-grid time-grid-status">
                {schedule.map(item => item.available
                    ? <a key={item.slot} className="slot-card is-available" href={'/book?date=' + date + '&slot=' + item.slot}>
                        <strong>{time(item.slot)}</strong><span>Available</span>
                    </a>
                    : <span key={item.slot} className={'slot-card is-' + item.status} aria-disabled="true">
                        <strong>{time(item.slot)}</strong><span>{item.status === 'booked' ? 'Booked' : 'Passed'}</span>
                    </span>
                )}
            </div>
            {state.loading ? <p className="muted">Loading availability…</p> : !state.error && !schedule.length ? <p className="muted">No times available. Choose another date.</p> : <small className="muted">Shown in local bay time · Open until {time(business.settings.closes + ':00')}.</small>}
            <Message error={state.error}/>
        </div>
    </section>;
}

export function Landing({ business, user }) {
    const { settings, services } = business;
    const washes = services.filter(item => item.kind === 'wash');
    const extras = services.filter(item => item.kind === 'addon');
    const headline = settings.tagline.match(/^(.+?[.!?])\s+(.+)$/);
    const featuredIndex = washes.length >= 2 ? 1 : 0;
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
        }, { threshold: 0.1 });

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
                <div className="hero-copy reveal-copy" data-reveal="left">
                    <p className="section-kicker">{settings.name} · Open daily {time(settings.opens + ':00')}–{time(settings.closes + ':00')}</p>
                    <h1>{headline ? <>{headline[1]} <em>{headline[2]}</em></> : settings.tagline}</h1>
                    <p className="intro">Hand-washed bays, clean microfiber on every car, and live online slots—so you pull straight in without waiting in a weekend queue.</p>
                    <div className="actions">
                        <a href="/book" className="button primary"><ArrowRight size={17}/> Book your bay</a>
                        <a href="#services" className="button outline">View wash menu</a>
                    </div>
                    <div className="hero-proof">
                        <span><Star size={14} fill="currentColor"/> 4.9 rated locally</span>
                        <span><Check size={14}/> Pay at the bay</span>
                        <span><QrCode size={14}/> Instant QR check-in</span>
                    </div>
                </div>
                <HeroPhoto business={business}/>
            </section></div>

            <div className="standards-band"><div className="container standards-grid">
                <div data-reveal="left"><strong>Two-bucket hand wash</strong><p className="muted">pH-neutral foam and grit guards to protect clear coat.</p></div>
                <div data-reveal="left"><strong>Fresh microfiber every car</strong><p className="muted">Dedicated drying towels—never reused between vehicles.</p></div>
                <div data-reveal="right"><strong>Zero deposit online</strong><p className="muted">Reserve your hour in seconds and pay in person.</p></div>
                <div data-reveal="right"><strong>QR bay check-in</strong><p className="muted">Scan on arrival so your wash starts right on schedule.</p></div>
            </div></div>

            <section id="services" className="container section">
                <div className="section-title service-heading">
                    <div data-reveal="left" className="reveal-copy">
                        <p className="section-kicker">01 / Wash menu</p>
                        <h2>Straightforward pricing, <em>per vehicle.</em></h2>
                    </div>
                    <p className="muted" data-reveal="right">Pick one main wash, then add optional extras during booking.</p>
                </div>
                {!washes.length && <p className="panel empty">There are no washes available to book right now.</p>}
                <div className="service-grid">{washes.map((item, index) => {
                    const featured = index === featuredIndex;
                    return <article className={'service-card reveal-copy' + (featured ? ' is-featured' : '')} key={item.id} data-reveal={['left', 'center', 'right'][index % 3]}>
                        <div className="section-title">
                            <span className="tier-index">0{index + 1}</span>
                            {featured && <span className="tier-tag">Most booked</span>}
                        </div>
                        <h3>{item.name}</h3>
                        <p>{item.description}</p>
                        <div className="service-price"><strong>{money(item.price)}</strong><small> / vehicle</small></div>
                        <a className={'button ' + (featured ? 'primary' : 'outline')} href={'/book?service=' + item.id}>Book {item.name}<ArrowRight size={16}/></a>
                    </article>;
                })}</div>
                {washes.length > 0 && extras.length > 0 && <div className="service-extras">
                    <div className="section-title extras-heading" data-reveal="left">
                        <div><h3>Optional add-ons</h3><p className="muted">Pair any extra with your main wash at checkout.</p></div>
                    </div>
                    <div className="extras-list">{extras.map((item, index) => <article className="extra-row reveal-copy" key={item.id} data-reveal={index % 2 === 0 ? 'left' : 'right'}>
                        <div>
                            <h4>{item.name}</h4>
                            <p className="muted">{item.description}</p>
                        </div>
                        <div className="extra-action">
                            <strong>+{money(item.price)}</strong>
                            <a className="button outline" href={'/book?service=' + item.id}>Add<ArrowRight size={15}/></a>
                        </div>
                    </article>)}</div>
                </div>}
            </section>

            <section id="how-it-works" className="steps-band"><div className="container steps">
                <div data-reveal="left" className="reveal-copy">
                    <p className="section-kicker">02 / How it works</p>
                    <h2>In and out in <em>three steps.</em></h2>
                </div>
                {[
                    ['Pick your wash', 'Select a main wash and any optional wax or interior add-ons.'],
                    ['Lock in a bay', 'Choose a live open hour up to 90 days ahead—no card needed.'],
                    ['Scan & roll in', 'Show your booking QR at the bay, relax, and pay when we finish.'],
                ].map(([title, copy], index) => <article key={title} className="reveal-copy" data-reveal={index === 0 ? 'left' : 'right'}>
                    <span>0{index + 1}</span><h3>{title}</h3><p>{copy}</p>
                </article>)}
            </div></section>

            <Availability business={business}/>

            <section id="location" className="container section visit">
                <img data-reveal="left" src="/tideway-detail.jpg" alt="A wash attendant drying a silver car by hand" loading="lazy"/>
                <div data-reveal="right" className="reveal-copy">
                    <p className="section-kicker">04 / Visit the bay</p>
                    <h2>Pull straight in. Leave spotless.</h2>
                    <p className="muted">Easy driveway access, shaded waiting area, and attendants who treat daily drivers like weekend cars.</p>
                    <div className="visit-details">
                        <div><h3>Address</h3><p>{settings.address}</p><a href={'tel:' + settings.phone.replace(/[^+\d]/g, '')}>{settings.phone}</a></div>
                        <div><h3>Hours</h3><p>Open daily<br/>{time(settings.opens + ':00')} – {time(settings.closes + ':00')}</p></div>
                    </div>
                    <div className="actions">
                        <a className="button outline" href={map(settings.address)} target="_blank" rel="noreferrer"><MapPin size={16}/> Get directions</a>
                        <a className="button primary" href="/book">Book a bay</a>
                    </div>
                </div>
            </section>

            <section id="faq" className="container section faq-section">
                <div className="faq-grid">
                    <div data-reveal="left" className="reveal-copy">
                        <p className="section-kicker">05 / Common questions</p>
                        <h2>Before you book.</h2>
                        <p className="muted">Quick answers on scheduling, QR check-in, and paying at the bay.</p>
                    </div>
                    <div className="faq-list" data-reveal="right">
                        {faqs.map(([question, answer]) => <details className="faq-item" key={question}>
                            <summary>{question}<ChevronDown size={18}/></summary>
                            <p className="muted">{answer}</p>
                        </details>)}
                    </div>
                </div>
            </section>

            <section className="container section closing-wrap">
                <div className="closing-card">
                    <div data-reveal="left" className="reveal-copy">
                        <p className="section-kicker">Ready when you are</p>
                        <h2>Skip the weekend line.</h2>
                        <p>Check today’s open bays and reserve your wash in under a minute.</p>
                    </div>
                    <a data-reveal="right" className="button closing-cta" href="/book"><ArrowRight size={16}/> Reserve your bay</a>
                </div>
            </section>
        </main>
        <PublicFooter settings={settings}/>
    </>;
}
