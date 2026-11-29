import React, { useState } from 'react';
import { ArrowRight, ChevronLeft, Sparkles, Users } from 'lucide-react';
import { api } from './api';
import { Brand, Field, Form } from './components';

/**
 * Login, registration, and password reset. Customers, staff, and admins all sign in here.
 */
export function AuthPage({ business, user, onUser }) {
    const reset = location.pathname.startsWith('/reset-password/');
    const [mode, setMode] = useState(reset ? 'reset' : 'login');
    const query = new URLSearchParams(location.search);
    const roles = { customer: 'Book a wash and manage your reservations.', staff: 'View the schedule and record your attendance.', admin: 'Manage bookings, sales, employees, and settings.' };
    const [role, setRole] = useState(Object.hasOwn(roles, query.get('role')) ? query.get('role') : 'customer');
    const titles = { login: 'Welcome back.', register: 'Create an account.', forgot: 'Reset your password.', reset: 'Set a new password.' };
    const endpoints = { login: '/login', register: '/register', forgot: '/forgot-password', reset: '/reset-password' };
    const bookingQuery = new URLSearchParams();
    for (const key of ['date', 'slot', 'service']) for (const value of query.getAll(key)) bookingQuery.append(key, value);
    const bookingUrl = '/book' + (bookingQuery.size ? '?' + bookingQuery : '');
    return <main className="auth-split">
        <aside className="auth-story"><div>
            <Brand name={business.settings.name}/>
            <p className="eyebrow">A LITTLE CARE GOES A LONG WAY</p>
            <h2>Good to see you.<br/>Better to see you shine.</h2>
            <p>From your next wash to a well-run workday, everything starts here.</p>
            <img src="/tideway-wash.jpg" alt="A freshly washed silver car outside the wash bay"/>
            <div className="auth-story-note"><Sparkles size={23}/><div><strong>Every detail. Every visit.</strong><p>Thoughtful car care, with a friendly human touch.</p></div></div>
        </div></aside>
        <div className="auth-main">
            <a className="text-link back-link" href={query.get('next') === 'booking' ? bookingUrl : '/'}><ChevronLeft size={16}/> Back to website</a>
            <section className="auth-form">
                <h1>{titles[mode]}</h1>
                {mode === 'login' && <p className="muted">Log in for a smoother day at {business.settings.name}.</p>}
                {mode === 'forgot' && <p className="muted">Enter the email address on your account to request a reset link.</p>}
                {user && mode === 'login' ? <a className="button primary" href="/portal">Open my portal <ArrowRight size={17}/></a> : <>
                    {mode === 'login' && <><div className="role-switch" aria-label="Account types">{Object.keys(roles).map(value => <button key={value} type="button" aria-pressed={value === role} onClick={() => setRole(value)}>{value}</button>)}</div><p className="muted role-description">{roles[role]}</p></>}
                    <Form key={mode} label={{ login: 'Log in', register: 'Create account', forgot: 'Send reset link', reset: 'Reset password' }[mode]}
                        submit={data => api(endpoints[mode], 'POST', { ...data, ...(mode === 'reset' ? { token: location.pathname.split('/').pop() } : {}) })}
                        onSuccess={result => {
                            if (result.user) {
                                onUser(result.user);
                                window.location.assign(result.user.role === 'customer' && query.get('next') === 'booking' ? bookingUrl : '/portal');
                            }
                        }}>
                        {mode === 'register' && <Field label="Full name" name="name" autoComplete="name"/>}
                        <Field label="Email address" name="email" type="email" autoComplete="email" defaultValue={query.get('email') ?? ''} placeholder="you@example.com"/>
                        {mode !== 'forgot' && <Field label="Password" name="password" type="password" minLength={mode === 'login' ? undefined : 12} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Enter your password"/>}
                        {mode === 'reset' && <Field label="Confirm password" name="password_confirmation" type="password" minLength="12" autoComplete="new-password"/>}
                        {mode === 'login' && <button type="button" className="forgot-link" onClick={() => setMode('forgot')}>Forgot password?</button>}
                    </Form>
                    <div className="auth-links">{mode === 'login' ? <><span>New here?</span><button type="button" onClick={() => setMode('register')}>Create a customer account</button></> : <a href={'/login' + location.search}>Back to login</a>}</div>
                </>}
                {mode === 'login' && !user && <p className="role-help"><Users size={17}/> Staff and admins can log in with the email linked to their employee account. Access is based on your assigned role.</p>}
            </section>
        </div>
    </main>;
}
