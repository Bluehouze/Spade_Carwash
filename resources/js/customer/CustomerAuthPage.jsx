import React, { useState } from 'react';
import { ArrowRight, ChevronLeft, Sparkles } from 'lucide-react';
import { api } from '../shared/api';
import { Brand, Field, Form, Message } from '../shared/components';

const supabaseUrl = (document.querySelector('meta[name="supabase-url"]')?.content || '').replace(/\/$/, '');
const directGoogleAuth = document.querySelector('meta[name="google-auth-direct"]')?.content === '1';

function GoogleIcon() {
    return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"/>
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.3v3.1A12 12 0 0 0 12 24Z"/>
        <path fill="#FBBC05" d="M5.29 14.29A7.22 7.22 0 0 1 4.91 12c0-.79.14-1.57.38-2.29v-3.1H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.39l3.99-3.1Z"/>
        <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.61l3.99 3.1c.94-2.84 3.59-4.95 6.71-4.95Z"/>
    </svg>;
}

/**
 * Customer sign-in, account creation, and password recovery.
 */
export function CustomerAuthPage({ business, user, onUser, redirectToBooking = false, initialError = '' }) {
    const reset = location.pathname.startsWith('/reset-password/');
    const [mode, setMode] = useState(reset ? 'reset' : 'login');
    const query = new URLSearchParams(location.search);
    const titles = { login: 'Welcome back.', register: 'Create an account.', forgot: 'Reset your password.', reset: 'Set a new password.' };
    const endpoints = { login: '/login', register: '/register', forgot: '/forgot-password', reset: '/reset-password' };
    const bookingQuery = new URLSearchParams();
    for (const key of ['date', 'slot', 'service']) for (const value of query.getAll(key)) bookingQuery.append(key, value);
    const bookingUrl = '/book' + (bookingQuery.size ? '?' + bookingQuery : '');
    const goToBooking = redirectToBooking || query.get('next') === 'booking';
    const isCustomer = user?.role === 'customer';
    const googleError = query.get('google_error') || '';
    const authError = initialError || googleError;

    function continueWithGoogle() {
        const next = goToBooking ? bookingUrl : '/portal';
        if (directGoogleAuth) {
            window.location.assign(`/auth/google/redirect?next=${encodeURIComponent(next)}`);
            return;
        }
        if (!supabaseUrl) return;
        try { sessionStorage.setItem('spade_oauth_next', next); } catch {}
        const redirectTo = window.location.origin + '/auth/google/callback';
        window.location.assign(`${supabaseUrl}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`);
    }

    return <main className="auth-split">
        <aside className="auth-story"><div>
            <Brand name={business.settings.name}/>
            <p className="eyebrow">A LITTLE CARE GOES A LONG WAY</p>
            <h2>Good to see you.<br/>Better to see you shine.</h2>
            <p>Book your next wash, keep your QR check-in handy, and manage your reservations in one place.</p>
            <img src="/tideway-wash.jpg" alt="A freshly washed silver car outside the wash bay"/>
            <div className="auth-story-note"><Sparkles size={23}/><div><strong>Every detail. Every visit.</strong><p>Thoughtful car care, with a friendly human touch.</p></div></div>
        </div></aside>
        <div className="auth-main">
            <a className="text-link back-link" href="/"><ChevronLeft size={16}/> Back to website</a>
            <section className="auth-form">
                <div className="auth-mobile-brand">
                    <Brand name={business.settings.name}/>
                    <span className="auth-mobile-badge">Customer Account</span>
                </div>
                <h1>{titles[mode]}</h1>
                {mode === 'login' && <p className="muted">{goToBooking ? 'Please sign in or create a customer account to book a wash.' : `Sign in to your customer account at ${business.settings.name}.`}</p>}
                {mode === 'forgot' && <p className="muted">Enter the email address on your account to request a reset link.</p>}
                {isCustomer && mode === 'login' ? <a className="button primary" href={goToBooking ? bookingUrl : '/portal'}>{goToBooking ? 'Continue to booking' : 'Open my portal'} <ArrowRight size={17}/></a> : <>
                    {authError && <Message error={authError}/>}
                    {(mode === 'login' || mode === 'register') && (directGoogleAuth || supabaseUrl) && <>
                        <button type="button" className="button outline google-button" onClick={continueWithGoogle}>
                            <GoogleIcon/> Continue with Google (Gmail)
                        </button>
                        <div className="auth-divider" aria-hidden="true"><span>or continue with email</span></div>
                    </>}
                    <Form key={mode} label={{ login: 'Log in', register: 'Create account', forgot: 'Send reset link', reset: 'Reset password' }[mode]}
                        submit={data => api(endpoints[mode], 'POST', {
                            ...data,
                            ...(mode === 'login' ? { portal: 'customer' } : {}),
                            ...(mode === 'reset' ? { token: location.pathname.split('/').pop() } : {}),
                        })}
                        onSuccess={result => {
                            if (result.user) {
                                onUser(result.user);
                                window.location.assign(goToBooking ? bookingUrl : '/portal');
                            }
                        }}>
                        {mode === 'register' && <Field label="Full name" name="name" autoComplete="name"/>}
                        <Field label="Email address" name="email" type="email" autoComplete="email" defaultValue={query.get('email') ?? ''} placeholder="you@example.com"/>
                        {mode !== 'forgot' && <Field label="Password" name="password" type="password" minLength={mode === 'login' ? undefined : 12} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Enter your password"/>}
                        {mode === 'reset' && <Field label="Confirm password" name="password_confirmation" type="password" minLength="12" autoComplete="new-password"/>}
                        {mode === 'login' && <button type="button" className="forgot-link" onClick={() => setMode('forgot')}>Forgot password?</button>}
                    </Form>
                    <div className="auth-links">{mode === 'login' ? <><span>New here?</span><button type="button" onClick={() => setMode('register')}>Create a customer account</button></> : <a href={'/login' + location.search}>Back to login</a>}</div>
                    <p className="auth-terms">By continuing, you agree to our <a href="/terms">Terms, Data Privacy &amp; Security Policy</a>.</p>
                </>}
            </section>
        </div>
    </main>;
}
