import React, { useState } from 'react';
import { flushSync } from 'react-dom';
import { api } from './api';
import { Field, Form, Message } from './components';

const themes = [
    ['light', 'Light', 'Bright backgrounds and clear contrast.'],
    ['dark', 'Dark', 'Deep navy backgrounds with lighter text.'],
    ['comfort', 'Eye Comfort', 'Warm, softer colors and less glare.'],
    ['system', 'System', 'Follow your device’s light or dark setting.'],
];

async function revealAppearance(option, updateAppearance) {
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !option.isConnected) {
        updateAppearance();
        return;
    }

    const { left, top, width, height } = option.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    if (x < 0 || x > window.innerWidth || y < 0 || y > window.innerHeight) {
        updateAppearance();
        return;
    }

    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const { style } = document.documentElement;
    style.setProperty('--theme-reveal-origin', `${x}px ${y}px`);
    style.setProperty('--theme-reveal-radius', `${radius}px`);
    try {
        const transition = document.startViewTransition(() => flushSync(updateAppearance));
        await transition.finished;
    } finally {
        style.removeProperty('--theme-reveal-origin');
        style.removeProperty('--theme-reveal-radius');
    }
}

function useAppearance(user, onUser) {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');

    async function changeAppearance(changes, option) {
        if (pending) return false;
        setPending(true);
        setError('');
        const previous = { theme: user.theme, primary_color: user.primary_color };
        const apply = values => onUser(current => current?.id === user.id ? { ...current, ...values } : current);
        const [animation, save] = await Promise.allSettled([
            revealAppearance(option, () => apply(changes)),
            api('/profile/theme', 'PATCH', changes),
        ]);
        setPending(false);

        if (save.status === 'rejected') {
            apply(previous);
            setError(save.reason.message);
            return false;
        }
        if (animation.status === 'rejected') apply(save.value);
        return true;
    }

    return { changeAppearance, appearancePending: pending, appearanceError: error };
}

/**
 * Profile, password, and appearance settings for every role.
 * Portals can place extra role-specific panels above these through `children`.
 */
export function AccountSettings({ user, business, onUser, children }) {
    const { settings } = business;
    const { changeAppearance, appearancePending, appearanceError } = useAppearance(user, onUser);
    const [colorDraft, setColorDraft] = useState(null);
    const savedColor = (user.primary_color ?? settings.accent).toLowerCase();
    const primaryColor = colorDraft ?? savedColor;

    async function savePrimaryColor(color, option) {
        if (await changeAppearance({ primary_color: color }, option)) setColorDraft(null);
    }

    return <div className="stack">
        {children}
        <div className="stack settings-account">
            <section className="panel"><h2>Edit profile</h2>
                <Form label="Save profile" submit={data => api('/profile', 'PATCH', data)} onSuccess={({ user: profile }) => {
                    onUser(current => current?.id === profile.id ? { ...current, name: profile.name, email: profile.email } : current);
                }}>
                    <Field label="Name" name="name" defaultValue={user.name} autoComplete="name"/>
                    <Field label="Email address" name="email" type="email" defaultValue={user.email} autoComplete="email"/>
                    <Field label="Current password" name="current_password" type="password" autoComplete="current-password"/>
                </Form>
            </section>
            <section className="panel"><h2>Change password</h2>
                <Form label="Update password" submit={data => api('/password', 'PUT', data)} onSuccess={(_, form) => form.reset()}>
                    <Field label="Current password" name="current_password" type="password" autoComplete="current-password"/>
                    <Field label="New password" name="password" type="password" minLength="12" autoComplete="new-password"/>
                    <Field label="Confirm new password" name="password_confirmation" type="password" minLength="12" autoComplete="new-password"/>
                </Form>
            </section>
        </div>
        <section className="panel">
            <h2 id="appearance-heading">Appearance</h2>
            <p className="muted">Your theme and primary color follow your account when you sign in.</p>
            <div className="theme-options" role="group" aria-labelledby="appearance-heading">
                {themes.map(([value, label, description]) => <label className="theme-option" key={value}>
                    <input type="radio" name="display-theme" value={value} checked={user.theme === value} disabled={appearancePending}
                        onChange={event => changeAppearance({ theme: value }, event.currentTarget.closest('label'))}/>
                    <span><strong>{label}</strong><small>{description}</small></span>
                </label>)}
            </div>
            <form className="primary-color-settings" onSubmit={event => {
                event.preventDefault();
                savePrimaryColor(primaryColor, event.nativeEvent.submitter ?? event.currentTarget);
            }}>
                <label>Primary color<input type="color" value={primaryColor} disabled={appearancePending} onInput={event => setColorDraft(event.currentTarget.value)}/></label>
                <div className="actions">
                    <button className="button primary" type="submit" disabled={appearancePending || primaryColor === savedColor}>Apply color</button>
                    <button className="button outline" type="button" disabled={appearancePending || !user.primary_color}
                        onClick={event => savePrimaryColor(null, event.currentTarget)}>Use website default</button>
                </div>
            </form>
            <Message error={appearanceError}/>
        </section>
    </div>;
}
