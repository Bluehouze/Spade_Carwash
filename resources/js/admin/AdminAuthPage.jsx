import React, { useState } from 'react';
import { ArrowRight, ChevronLeft, Sparkles, Users } from 'lucide-react';
import { api } from '../shared/api';
import { Brand, Field, Form } from '../shared/components';

/**
 * Dedicated sign-in and password recovery for staff and administrators.
 */
export function AdminAuthPage({ business, user, onUser, customerUrl }) {
    const reset = location.pathname.startsWith('/reset-password/');
    const [mode, setMode] = useState(reset ? 'reset' : 'login');
    const query = new URLSearchParams(location.search);
    const roles = {
        staff: 'View the daily wash schedule, scan arrivals, and record your attendance.',
        admin: 'Manage bookings, services, sales, employees, and website settings.',
    };
    const [role, setRole] = useState(Object.hasOwn(roles, query.get('role')) ? query.get('role') : 'staff');
    const titles = { login: 'Team portal.', forgot: 'Reset your password.', reset: 'Set a new password.' };
    const endpoints = { login: '/login', forgot: '/forgot-password', reset: '/reset-password' };
    const isTeam = user && (user.role === 'admin' || user.role === 'staff');

    return <main className="auth-split">
        <aside className="auth-story"><div>
            <Brand name={business.settings.name}/>
            <p className="eyebrow">ADMIN &amp; STAFF WORKSPACE</p>
            <h2>A well-run bay.<br/>Every shift, every shine.</h2>
            <p>Manage daily arrivals, staff attendance, service menus, and sales from your dedicated team site.</p>
            <img src="/tideway-wash.jpg" alt="A freshly washed silver car outside the wash bay"/>
            <div className="auth-story-note"><Sparkles size={23}/><div><strong>Team operations</strong><p>Sign in with your assigned staff or administrator account.</p></div></div>
        </div></aside>
        <div className="auth-main">
            <a className="text-link back-link" href={customerUrl} target="_blank" rel="noreferrer"><ChevronLeft size={16}/> Visit customer website</a>
            <section className="auth-form">
                <div className="auth-mobile-brand">
                    <Brand name={business.settings.name}/>
                    <span className="auth-mobile-badge">Admin &amp; Staff</span>
                </div>
                <h1>{titles[mode]}</h1>
                {mode === 'login' && <p className="muted">Sign in to the {business.settings.name} team workspace.</p>}
                {mode === 'forgot' && <p className="muted">Enter your employee email address to request a reset link.</p>}
                {isTeam && mode === 'login' ? <a className="button primary" href="/">Open workspace <ArrowRight size={17}/></a> : <>
                    {mode === 'login' && <><div className="role-switch" aria-label="Team roles">{Object.keys(roles).map(value => <button key={value} type="button" aria-pressed={value === role} onClick={() => setRole(value)}>{value}</button>)}</div><p className="muted role-description">{roles[role]}</p></>}
                    <Form key={mode} label={{ login: 'Log in', forgot: 'Send reset link', reset: 'Reset password' }[mode]}
                        submit={data => api(endpoints[mode], 'POST', {
                            ...data,
                            ...(mode === 'login' ? { portal: 'admin' } : {}),
                            ...(mode === 'reset' ? { token: location.pathname.split('/').pop() } : {}),
                        })}
                        onSuccess={result => {
                            if (result.user) {
                                onUser(result.user);
                                window.location.assign('/');
                            }
                        }}>
                        <Field label="Email address" name="email" type="email" autoComplete="email" defaultValue={query.get('email') ?? ''} placeholder="team@example.com"/>
                        {mode !== 'forgot' && <Field label="Password" name="password" type="password" minLength={mode === 'login' ? undefined : 12} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Enter your password"/>}
                        {mode === 'reset' && <Field label="Confirm password" name="password_confirmation" type="password" minLength="12" autoComplete="new-password"/>}
                        {mode === 'login' && <button type="button" className="forgot-link" onClick={() => setMode('forgot')}>Forgot password?</button>}
                    </Form>
                    {mode !== 'login' && <div className="auth-links"><a href="/login">Back to login</a></div>}
                </>}
                {mode === 'login' && !isTeam && <p className="role-help"><Users size={17}/> Staff accounts are created by an administrator. Access is based on your assigned role.</p>}
            </section>
        </div>
    </main>;
}
