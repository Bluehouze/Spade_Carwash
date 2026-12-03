import { useEffect, useLayoutEffect, useState } from 'react';
import { api } from './api';

/**
 * Loads business settings and the current session, and keeps the page theme/accent in sync.
 */
export function useAppBootstrap(titleSuffix) {
    const [user, setUser] = useState(null);
    const [business, setBusiness] = useState(null);
    const [error, setError] = useState('');
    const [ready, setReady] = useState(false);

    const [guestTheme, setGuestTheme] = useState(() => {
        try { return localStorage.getItem('spade_guest_theme') || 'system'; } catch { return 'system'; }
    });

    const theme = user?.theme ?? guestTheme;
    const primaryColor = user?.primary_color;
    const accent = primaryColor ?? business?.settings.accent;

    useEffect(() => {
        const onGuestTheme = event => setGuestTheme(event.detail);
        window.addEventListener('spade:theme', onGuestTheme);
        return () => window.removeEventListener('spade:theme', onGuestTheme);
    }, []);

    useLayoutEffect(() => {
        const root = document.documentElement;
        root.dataset.theme = theme;
        root.toggleAttribute('data-custom-primary', Boolean(primaryColor));
        root.style.setProperty('--accent', accent ?? '');
    }, [theme, primaryColor, accent]);

    async function refreshBusiness() {
        try {
            const result = await api('/business');
            document.title = result.settings.name + ' · ' + titleSuffix;
            setBusiness(result);
        } catch (failure) {
            setError(failure.message);
        }
    }

    useEffect(() => {
        Promise.all([refreshBusiness(), api('/session').then(result => setUser(result.user))])
            .then(() => setReady(true))
            .catch(failure => setError(failure.message));
    }, []);

    return { user, setUser, business, refreshBusiness, error, ready };
}
