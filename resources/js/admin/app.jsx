import React from 'react';
import { createRoot } from 'react-dom/client';
import '../carwash.css';
import { Message } from '../shared/components';
import { AuthSkeleton, WorkspaceSkeleton } from '../shared/Skeleton';
import { useAppBootstrap } from '../shared/useAppBootstrap';
import { AdminAuthPage } from './AdminAuthPage';
import AdminPortal from './AdminPortal';

const customerUrl = document.querySelector('meta[name="customer-url"]')?.content || 'http://127.0.0.1:8000';

function AdminApp() {
    const { user, setUser, business, refreshBusiness, error, ready } = useAppBootstrap('Admin & Staff');

    if (error && !business) return <main className="container section"><h1>Spade Car Wash · Admin &amp; Staff</h1><Message error={error}/></main>;
    if (error && !ready) return <main className="container section"><Message error={error}/></main>;
    if (!ready || !business) {
        if (location.pathname.startsWith('/reset-password/') || location.pathname === '/login') {
            return <AuthSkeleton/>;
        }
        return <WorkspaceSkeleton showMetrics/>;
    }

    const teamUser = user && (user.role === 'admin' || user.role === 'staff') ? user : null;

    if (location.pathname.startsWith('/reset-password/') || location.pathname === '/login' || !teamUser) {
        return <AdminAuthPage business={business} user={teamUser} onUser={setUser} customerUrl={customerUrl}/>;
    }

    return <AdminPortal business={business} user={teamUser} onUser={setUser} onBusiness={refreshBusiness} customerUrl={customerUrl}/>;
}

createRoot(document.getElementById('root')).render(<AdminApp/>);
