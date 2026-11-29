import React, { useRef, useState } from 'react';
import { CarFront, ChevronDown, LogOut } from 'lucide-react';
import { api } from './api';
import { Brand, Message } from './components';

/**
 * State shared by the customer and admin/staff portals: the open tab, mobile menu,
 * reporting month, refresh counter, and the notice shown after an action.
 */
export function usePortal(today, initialTab) {
    const [tab, setTab] = useState(initialTab);
    const [menuOpen, setMenuOpen] = useState(false);
    const menuToggle = useRef(null);
    const [month, setMonth] = useState(today.slice(0, 7));
    const [version, setVersion] = useState(0);
    const [notice, setNotice] = useState({});
    const [busy, setBusy] = useState(false);
    const update = () => setVersion(value => value + 1);
    const move = delta => {
        const date = new Date(month + '-01T12:00Z');
        date.setUTCMonth(date.getUTCMonth() + delta);
        setMonth(date.toISOString().slice(0, 7));
    };
    function openTab(label) {
        setTab(label);
        setNotice({});
        setMenuOpen(false);
        if (menuOpen) menuToggle.current?.focus();
    }
    async function onAction(action) {
        if (busy) return;
        setBusy(true);
        setNotice({});
        try {
            setNotice(await action());
        } catch (error) {
            setNotice({ error: error.message });
        } finally {
            setBusy(false);
        }
    }
    return { tab, openTab, menuOpen, setMenuOpen, menuToggle, month, setMonth, move, version, update, notice, setNotice, busy, onAction };
}

/**
 * Sidebar, top bar, and page header around a portal's content.
 */
export function PortalLayout({ user, settings, portal, navigation, title, description, eyebrow, showMonth = false, headerAction, websiteUrl = '/', logoutUrl = '/', children }) {
    const { tab, openTab, menuOpen, setMenuOpen, menuToggle, month, setMonth, notice, busy, onAction } = portal;
    const externalWebsite = /^https?:\/\//.test(websiteUrl);
    return <div className={'workspace workspace-' + user.role}>
        <aside className="sidebar">
            <div className="sidebar-heading"><Brand name={settings.name}/><p className="eyebrow">{user.role.toUpperCase()} WORKSPACE</p>
                <button ref={menuToggle} className="portal-menu-toggle" type="button" aria-label={'Portal menu: ' + tab} aria-expanded={menuOpen} aria-controls="portal-menu" onClick={() => setMenuOpen(open => !open)}>
                    {tab}<ChevronDown size={16}/>
                </button>
            </div>
            <div id="portal-menu" className="portal-menu" data-open={menuOpen}>
                <nav aria-label="Portal navigation">{navigation.map(([group, items]) => <div className="portal-nav-group" key={group}>
                    <p>{group}</p>{items.map(([label, Icon]) => <button type="button" key={label} aria-current={tab === label ? 'page' : undefined} onClick={() => openTab(label)}><Icon size={18}/>{label}</button>)}
                </div>)}</nav>
                <div className="sidebar-bottom">
                    <a href={websiteUrl} target={externalWebsite ? '_blank' : undefined} rel={externalWebsite ? 'noreferrer' : undefined}><CarFront size={18}/> View website</a>
                    <button onClick={() => onAction(async () => { await api('/logout', 'POST'); window.location.assign(logoutUrl); return {}; })}><LogOut size={18}/> Log out</button>
                </div>
            </div>
        </aside>
        <div className="workspace-content">
            <div className="workspace-bar"><span>{settings.name} / <strong>{tab}</strong></span><div className="actions"><span>{user.name}</span><span className="user-dot" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span></div></div>
            <main className="workspace-main">
                <header className="workspace-header"><div>{eyebrow && <p className="eyebrow"><span/> {eyebrow}</p>}<h1>{title}</h1><p className="muted">{description}</p></div>
                    {showMonth && <label>Reporting month<input aria-label="Reporting month" type="month" value={month} onChange={event => event.target.value && setMonth(event.target.value)}/></label>}
                    {headerAction}
                </header>
                <Message error={notice.error}>{notice.message}</Message>
                <div className="stack" aria-busy={busy}>
                    {children}
                </div>
            </main>
        </div>
    </div>;
}
