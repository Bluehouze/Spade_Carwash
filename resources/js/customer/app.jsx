import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Star } from 'lucide-react';
import '../carwash.css';
import { api } from '../shared/api';
import { Message } from '../shared/components';
import { AuthSkeleton, BookingSkeleton, LandingSkeleton, WorkspaceSkeleton } from '../shared/Skeleton';
import { useAppBootstrap } from '../shared/useAppBootstrap';
import { BookingAssistant } from './BookingAssistant';
import { BookingPage } from './BookingPage';
import { CustomerAuthPage } from './CustomerAuthPage';
import CustomerPortal from './CustomerPortal';
import { Landing } from './Landing';
import { loadReviews, RatingPopup } from './RatingPopup';
import { TermsPage } from './TermsPage';

function GoogleCallback({ business, onUser }) {
    const [error, setError] = useState('');

    useEffect(() => {
        const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
        const queryParams = new URLSearchParams(location.search);
        const accessToken = hashParams.get('access_token');
        const oauthError = hashParams.get('error_description') || queryParams.get('error_description');

        if (location.hash) history.replaceState(null, '', location.pathname);

        if (oauthError) {
            setError(oauthError);
            return;
        }
        if (!accessToken) {
            setError('Google sign-in did not return an access token. Make sure Google provider and redirect URLs are enabled in Supabase.');
            return;
        }

        api('/auth/google', 'POST', { access_token: accessToken })
            .then(result => {
                if (result.user) onUser(result.user);
                let next = '/portal';
                try {
                    next = sessionStorage.getItem('spade_oauth_next') || '/portal';
                    sessionStorage.removeItem('spade_oauth_next');
                } catch {}
                window.location.assign(next);
            })
            .catch(failure => setError(failure.message));
    }, []);

    if (error) {
        return <CustomerAuthPage business={business} user={null} onUser={onUser} initialError={error}/>;
    }
    return <AuthSkeleton/>;
}

function CustomerApp() {
    const { user, setUser, business, error, ready } = useAppBootstrap('Car Wash');
    const [ratingOpen, setRatingOpen] = useState(false);
    const [reviews, setReviews] = useState(loadReviews);

    if (error && !business) return <main className="container section"><h1>Spade Car Wash</h1><Message error={error}/></main>;
    if (error && !ready) return <main className="container section"><Message error={error}/></main>;
    if (!ready || !business) {
        if (location.pathname === '/book') return <BookingSkeleton/>;
        if (location.pathname === '/portal') return <WorkspaceSkeleton/>;
        if (location.pathname !== '/') return <AuthSkeleton/>;
        return <LandingSkeleton/>;
    }

    const ratingAvg = (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1);
    const customerUser = user?.role === 'customer' ? user : null;
    const isAuthView = location.pathname === '/auth/google/callback'
        || (location.pathname === '/portal' && !customerUser)
        || (location.pathname === '/book' && !customerUser)
        || (location.pathname !== '/' && location.pathname !== '/terms' && location.pathname !== '/portal' && location.pathname !== '/book');
    let page;

    if (location.pathname === '/auth/google/callback') {
        page = <GoogleCallback business={business} onUser={setUser}/>;
    } else if (location.pathname === '/portal') {
        page = customerUser
            ? <CustomerPortal business={business} user={customerUser} onUser={setUser}/>
            : <CustomerAuthPage business={business} user={customerUser} onUser={setUser}/>;
    } else if (location.pathname === '/book') {
        page = customerUser
            ? <BookingPage business={business} user={customerUser}/>
            : <CustomerAuthPage business={business} user={customerUser} onUser={setUser} redirectToBooking/>;
    } else if (location.pathname === '/terms') {
        page = <TermsPage business={business} user={customerUser}/>;
    } else if (location.pathname !== '/') {
        page = <CustomerAuthPage business={business} user={customerUser} onUser={setUser}/>;
    } else {
        page = <Landing business={business} user={customerUser} onOpenRating={() => setRatingOpen(true)} ratingAvg={ratingAvg}/>;
    }

    return <>
        {page}
        {!isAuthView && <div className="floating-tools">
            <button type="button" className="rate-fab" onClick={() => setRatingOpen(true)} aria-label="Rate our service">
                <Star size={16} fill="currentColor"/><span>Rate us · {ratingAvg}</span>
            </button>
            <BookingAssistant business={business}/>
        </div>}
        <RatingPopup open={ratingOpen} onClose={() => setRatingOpen(false)} business={business} onSaved={setReviews}/>
    </>;
}

createRoot(document.getElementById('root')).render(<CustomerApp/>);
