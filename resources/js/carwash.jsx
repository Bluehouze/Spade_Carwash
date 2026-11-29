import React, { useEffect, useLayoutEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './carwash.css';
import AdminPortal from './admin/AdminPortal';
import { BookingPage } from './customer/BookingPage';
import CustomerPortal from './customer/CustomerPortal';
import { Landing } from './customer/Landing';
import { api } from './shared/api';
import { AuthPage } from './shared/AuthPage';
import { Message } from './shared/components';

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
        if (user.role === 'customer') return <CustomerPortal business={business} user={user} onUser={setUser}/>;
        return <AdminPortal business={business} user={user} onUser={setUser} onBusiness={refreshBusiness}/>;
    }
    if (location.pathname === '/book') return <BookingPage business={business} user={user}/>;
    if (location.pathname !== '/') return <AuthPage business={business} user={user} onUser={setUser}/>;
    return <Landing business={business} user={user}/>;
}

createRoot(document.getElementById('root')).render(<App/>);
