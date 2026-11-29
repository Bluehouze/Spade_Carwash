import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowRight, CalendarDays, Clock3, Diamond, Droplets, MapPin, ReceiptText, Sparkles } from 'lucide-react';
import { useData } from '../shared/api';
import { Message } from '../shared/components';
import { dateLabel, map, money, time } from '../shared/format';
import { DayStrip, PublicFooter, PublicHeader } from './PublicLayout';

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

export function Landing({ business, user }) {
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
