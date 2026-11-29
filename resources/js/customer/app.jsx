import React from 'react';
import { createRoot } from 'react-dom/client';
import '../carwash.css';
import { Message } from '../shared/components';
import { AuthSkeleton, BookingSkeleton, LandingSkeleton, WorkspaceSkeleton } from '../shared/Skeleton';
import { useAppBootstrap } from '../shared/useAppBootstrap';
import { BookingAssistant } from './BookingAssistant';
import { BookingPage } from './BookingPage';
import { CustomerAuthPage } from './CustomerAuthPage';
import CustomerPortal from './CustomerPortal';
import { Landing } from './Landing';
import { TermsPage } from './TermsPage';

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
    let page;

    if (location.pathname === '/portal') {
        page = customerUser
            ? <CustomerPortal business={business} user={customerUser} onUser={setUser}/>
            : <CustomerAuthPage business={business} user={customerUser} onUser={setUser}/>;
    } else if (location.pathname === '/book') {
        page = <BookingPage business={business} user={customerUser}/>;
    } else if (location.pathname === '/terms') {
        page = <TermsPage business={business} user={customerUser}/>;
    } else if (location.pathname !== '/') {
        page = <CustomerAuthPage business={business} user={customerUser} onUser={setUser}/>;
    } else {
        page = <Landing business={business} user={customerUser}/>;
    }

    return <>
        {page}
        <BookingAssistant business={business}/>
    </>;
}

createRoot(document.getElementById('root')).render(<CustomerApp/>);
