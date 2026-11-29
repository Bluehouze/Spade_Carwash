import React, { useEffect, useState } from 'react';
import { Check, Star, X } from 'lucide-react';

const STORAGE_KEY = 'spade_customer_reviews';
const LABELS = ['', 'Needs work', 'Fair', 'Good', 'Great', 'Excellent'];

const DEFAULT_REVIEWS = [
    { id: 'r1', rating: 5, service: 'Full Detail', comment: 'Pulled right in with my QR code—interior and glass came out spotless.', author: 'Marco R.' },
    { id: 'r2', rating: 5, service: 'Express Wash', comment: 'Zero wait on a Saturday morning and super careful with the paint.', author: 'Carla D.' },
    { id: 'r3', rating: 5, service: 'Deluxe Wash', comment: 'Clean microfiber towels and friendly bay attendants every visit.', author: 'Jayson T.' },
];

export function loadReviews() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(saved) ? [...saved, ...DEFAULT_REVIEWS] : DEFAULT_REVIEWS;
    } catch {
        return DEFAULT_REVIEWS;
    }
}

export function RatingPopup({ open, onClose, business, onSaved }) {
    const washes = business.services.filter(s => s.kind === 'wash');
    const [rating, setRating] = useState(5);
    const [hovered, setHovered] = useState(0);
    const [service, setService] = useState(washes[0]?.name ?? 'Car Wash');
    const [author, setAuthor] = useState('');
    const [comment, setComment] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [reviews, setReviews] = useState(loadReviews);

    useEffect(() => {
        if (!open) return;
        const onKey = event => { if (event.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open) return null;

    const activeStars = hovered || rating;
    const avg = (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1);

    function handleSubmit(event) {
        event.preventDefault();
        const entry = {
            id: 'u-' + Date.now(),
            rating,
            service,
            author: author.trim() || 'Verified Customer',
            comment: comment.trim() || `Rated ${rating} out of 5 stars for ${service}.`,
        };
        try {
            const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            const nextUser = [entry, ...(Array.isArray(existing) ? existing : [])].slice(0, 20);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
        } catch {}
        const updated = [entry, ...reviews];
        setReviews(updated);
        setSubmitted(true);
        setAuthor('');
        setComment('');
        onSaved?.(updated);
    }

    return <div className="rating-backdrop" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
        <section className="rating-modal" role="dialog" aria-modal="true" aria-labelledby="rating-modal-title">
            <header className="rating-modal-header">
                <div>
                    <p className="section-kicker">Customer rating</p>
                    <h2 id="rating-modal-title">Rate {business.settings.name}</h2>
                </div>
                <button type="button" className="icon-button" aria-label="Close rating popup" onClick={onClose}><X size={17}/></button>
            </header>

            <div className="rating-summary">
                <strong>{avg}</strong>
                <div>
                    <div className="rating-stars-static" aria-label={`${avg} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map(n => <Star key={n} size={15} fill="currentColor"/>)}
                    </div>
                    <small className="muted">Based on {reviews.length} customer reviews</small>
                </div>
            </div>

            {submitted ? <div className="rating-thanks">
                <span className="service-icon"><Check size={20}/></span>
                <h3>Thank you for rating us!</h3>
                <p className="muted">Your {rating}-star feedback helps us keep every wash bay spotless.</p>
                <div className="actions">
                    <button type="button" className="button primary" onClick={() => { setSubmitted(false); onClose(); }}>Done</button>
                    <button type="button" className="button outline" onClick={() => setSubmitted(false)}>Write another</button>
                </div>
            </div> : <form className="form rating-form" onSubmit={handleSubmit}>
                <div className="star-picker-wrap">
                    <div className="star-picker" role="radiogroup" aria-label="Star rating">
                        {[1, 2, 3, 4, 5].map(value => <button
                            type="button"
                            key={value}
                            role="radio"
                            aria-checked={rating === value}
                            aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                            className={value <= activeStars ? 'is-lit' : ''}
                            onMouseEnter={() => setHovered(value)}
                            onMouseLeave={() => setHovered(0)}
                            onClick={() => setRating(value)}>
                            <Star size={28} fill={value <= activeStars ? 'currentColor' : 'none'}/>
                        </button>)}
                    </div>
                    <span className="star-label">{LABELS[activeStars]} · {activeStars}/5</span>
                </div>

                {washes.length > 0 && <label>Service visited
                    <select value={service} onChange={event => setService(event.target.value)}>
                        {washes.map(item => <option key={item.id} value={item.name}>{item.name}</option>)}
                    </select>
                </label>}
                <label>Your name (optional)
                    <input type="text" maxLength="60" value={author} onChange={event => setAuthor(event.target.value)} placeholder="e.g. Alex M."/>
                </label>
                <label>How was our service? (optional)
                    <textarea rows="3" maxLength="300" value={comment} onChange={event => setComment(event.target.value)} placeholder="Tell us about your wash experience…"/>
                </label>
                <button type="submit" className="button primary">Submit {rating}-star rating</button>
            </form>}

            <div className="rating-recent">
                <p className="section-kicker">Recent feedback</p>
                <div className="rating-recent-list">
                    {reviews.slice(0, 3).map(item => <article key={item.id}>
                        <div className="section-title">
                            <strong>{item.author}</strong>
                            <span className="rating-mini-stars">{'★'.repeat(item.rating)}</span>
                        </div>
                        <small className="muted">{item.service}</small>
                        <p>{item.comment}</p>
                    </article>)}
                </div>
            </div>
        </section>
    </div>;
}
