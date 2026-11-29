import React from 'react';
import { createRoot } from 'react-dom/client';
import '../carwash.css';
import { Message } from '../shared/components';
import { AuthSkeleton, BookingSkeleton, LandingSkeleton, WorkspaceSkeleton } from '../shared/Skeleton';
import { useAppBootstrap } from '../shared/useAppBootstrap';
import { BookingPage } from './BookingPage';
import { CustomerAuthPage } from './CustomerAuthPage';
import CustomerPortal from './CustomerPortal';
import { Landing } from './Landing';

function CustomerApp() {
    const { user, setUser, business, error, ready } = useAppBootstrap('Car Wash');

    if (error && !business) return <main className="container section"><h1>Spade Car Wash</h1><Message error={error}/></main>;
    if (error && !ready) return <main className="container section"><Message error={error}/></main>;
    if (!ready || !business) {
        if (location.pathname === '/book') return <BookingSkeleton/>;
        if (location.pathname === '/portal') return <WorkspaceSkeleton/>;
        if (location.pathname !== '/') return <AuthSkeleton/>;
        return <LandingSkeleton/>;
    }

    const customerUser = user?.role === 'customer' ? user : null;

    if (location.pathname === '/portal') {
        if (!customerUser) return <CustomerAuthPage business={business} user={customerUser} onUser={setUser}/>;
        return <CustomerPortal business={business} user={customerUser} onUser={setUser}/>;
    }
    if (location.pathname === '/book') return <BookingPage business={business} user={customerUser}/>;
    if (location.pathname !== '/') return <CustomerAuthPage business={business} user={customerUser} onUser={setUser}/>;
    return <Landing business={business} user={customerUser}/>;
}

createRoot(document.getElementById('root')).render(<CustomerApp/>);
