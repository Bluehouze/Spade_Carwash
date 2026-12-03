import React from 'react';

function Block({ className = '', style }) {
    return <span className={'skeleton ' + className} style={style} aria-hidden="true"/>;
}

function HeaderSkeleton() {
    return <header className="site-header"><div className="container navigation">
        <Block className="sk-logo"/>
        <div className="actions"><Block className="sk-nav"/><Block className="sk-nav"/><Block className="sk-nav"/><Block className="sk-nav"/></div>
        <div className="actions"><Block className="sk-nav"/><Block className="sk-btn"/></div>
    </div></header>;
}

export function LandingSkeleton() {
    return <div className="skeleton-screen" role="status" aria-busy="true">
        <span className="sr-only">Loading Spade Car Wash…</span>
        <HeaderSkeleton/>
        <main>
            <div className="hero-band"><section className="container hero">
                <div className="stack">
                    <Block className="sk-pill" style={{ width: 170 }}/>
                    <Block className="sk-title" style={{ width: '88%' }}/>
                    <Block className="sk-title" style={{ width: '66%' }}/>
                    <Block className="sk-line" style={{ width: '78%' }}/>
                    <Block className="sk-line" style={{ width: '58%' }}/>
                    <div className="actions"><Block className="sk-btn" style={{ width: 156 }}/><Block className="sk-btn" style={{ width: 142 }}/></div>
                </div>
                <div className="hero-photo"><Block className="sk-media"/></div>
            </section></div>
            <div className="benefit-band"><div className="container benefits">
                {[0, 1, 2, 3].map(i => <Block key={i} className="sk-line" style={{ width: '72%' }}/>)}
            </div></div>
            <section className="container section">
                <div className="section-title service-heading">
                    <div className="stack" style={{ flex: 1 }}>
                        <Block className="sk-line" style={{ width: 140, height: 12 }}/>
                        <Block className="sk-title" style={{ width: 280, height: 32 }}/>
                    </div>
                    <Block className="sk-line" style={{ width: 210 }}/>
                </div>
                <div className="service-grid">
                    {[0, 1, 2].map(i => <article className="service-card stack" key={i}>
                        <Block className="sk-icon"/>
                        <Block className="sk-line" style={{ width: '56%', height: 20 }}/>
                        <Block className="sk-line" style={{ width: '94%' }}/>
                        <Block className="sk-line" style={{ width: '76%' }}/>
                        <Block className="sk-line" style={{ width: '40%', height: 24, marginTop: 8 }}/>
                        <Block className="sk-btn" style={{ width: '100%' }}/>
                    </article>)}
                </div>
            </section>
        </main>
    </div>;
}

export function BookingSkeleton() {
    return <div className="skeleton-screen" role="status" aria-busy="true">
        <span className="sr-only">Loading online booking…</span>
        <HeaderSkeleton/>
        <main className="booking-page"><div className="container section">
            <Block className="sk-line" style={{ width: 110, marginBottom: 16 }}/>
            <div className="section-title booking-heading">
                <div className="stack" style={{ flex: 1 }}>
                    <Block className="sk-line" style={{ width: 130, height: 12 }}/>
                    <Block className="sk-title" style={{ width: 340, height: 38 }}/>
                    <Block className="sk-line" style={{ width: 300 }}/>
                </div>
                <Block className="sk-pill" style={{ width: 170 }}/>
            </div>
            <div className="booking-flow">
                <div className="stack booking-fields">
                    <section className="panel stack">
                        <Block className="sk-line" style={{ width: 190, height: 24 }}/>
                        <div className="booking-services">
                            {[0, 1, 2].map(i => <div className="sk-box stack" key={i}>
                                <Block className="sk-line" style={{ width: '62%', height: 18 }}/>
                                <Block className="sk-line" style={{ width: '40%', height: 22 }}/>
                                <Block className="sk-line" style={{ width: '88%' }}/>
                            </div>)}
                        </div>
                    </section>
                    <section className="panel stack">
                        <Block className="sk-line" style={{ width: 220, height: 24 }}/>
                        <div className="day-strip" style={{ '--days': 7 }}>
                            {[0, 1, 2, 3, 4, 5, 6].map(i => <Block key={i} className="sk-day"/>)}
                        </div>
                        <div className="time-grid">
                            {[0, 1, 2, 3].map(i => <Block key={i} className="sk-btn" style={{ width: '100%' }}/>)}
                        </div>
                    </section>
                </div>
                <aside className="booking-summary stack">
                    <section className="panel stack">
                        <Block className="sk-line" style={{ width: 160, height: 24 }}/>
                        <Block className="sk-line" style={{ width: '82%' }}/>
                        <Block className="sk-line" style={{ width: '68%' }}/>
                        <Block className="sk-line" style={{ width: '90%' }}/>
                        <Block className="sk-btn" style={{ width: '100%', marginTop: 10 }}/>
                    </section>
                </aside>
            </div>
        </div></main>
    </div>;
}

export function AuthSkeleton() {
    return <main className="auth-split skeleton-screen" role="status" aria-busy="true">
        <span className="sr-only">Loading sign in…</span>
        <aside className="auth-story"><div className="stack">
            <Block className="sk-logo"/>
            <Block className="sk-line" style={{ width: 160, height: 12 }}/>
            <Block className="sk-title" style={{ width: '82%', height: 34 }}/>
            <Block className="sk-line" style={{ width: '76%' }}/>
            <Block className="sk-media" style={{ marginTop: 12 }}/>
        </div></aside>
        <div className="auth-main">
            <Block className="sk-line" style={{ width: 130, marginBottom: 24 }}/>
            <section className="auth-form stack">
                <div className="auth-mobile-brand"><Block className="sk-logo"/><Block className="sk-pill" style={{ width: 120, height: 22 }}/></div>
                <Block className="sk-title" style={{ width: 210, height: 34 }}/>
                <Block className="sk-line" style={{ width: '78%' }}/>
                <Block className="sk-input"/>
                <Block className="sk-input"/>
                <Block className="sk-btn" style={{ width: '100%' }}/>
            </section>
        </div>
    </main>;
}

export function WorkspaceSkeleton({ showMetrics = false }) {
    return <div className="workspace skeleton-screen" role="status" aria-busy="true">
        <span className="sr-only">Loading workspace…</span>
        <aside className="sidebar">
            <div className="sidebar-heading stack">
                <Block className="sk-logo"/>
                <Block className="sk-line" style={{ width: 120, height: 11 }}/>
            </div>
            <div className="portal-menu" data-open="true">
                <div className="stack" style={{ gap: 10 }}>
                    {[0, 1, 2, 3, 4].map(i => <Block key={i} className="sk-nav-item"/>)}
                </div>
            </div>
        </aside>
        <div className="workspace-content">
            <div className="workspace-bar">
                <Block className="sk-line" style={{ width: 160 }}/>
                <div className="actions"><Block className="sk-line" style={{ width: 100 }}/><Block className="sk-avatar"/></div>
            </div>
            <main className="workspace-main">
                <header className="workspace-header">
                    <div className="stack" style={{ flex: 1 }}>
                        <Block className="sk-title" style={{ width: 240, height: 34 }}/>
                        <Block className="sk-line" style={{ width: 300 }}/>
                    </div>
                    <Block className="sk-btn" style={{ width: 140 }}/>
                </header>
                <div className="stack">
                    {showMetrics && <div className="metric-grid">
                        {[0, 1, 2].map(i => <section className="panel stack" key={i}>
                            <div className="section-title"><Block className="sk-line" style={{ width: 120 }}/><Block className="sk-icon"/></div>
                            <Block className="sk-title" style={{ width: '58%', height: 30 }}/>
                        </section>)}
                    </div>}
                    <div className="portal-grid">
                        <section className="panel stack">
                            <div className="section-title"><Block className="sk-line" style={{ width: 150, height: 22 }}/><div className="actions"><Block className="sk-icon"/><Block className="sk-icon"/></div></div>
                            <div className="calendar">
                                {Array.from({ length: 28 }, (_, i) => <Block key={i} className="sk-cal-cell"/>)}
                            </div>
                        </section>
                        <section className="panel stack">
                            <Block className="sk-line" style={{ width: 110, height: 12 }}/>
                            <Block className="sk-line" style={{ width: 200, height: 24 }}/>
                            {[0, 1, 2].map(i => <div className="sk-box stack" key={i}>
                                <div className="section-title"><Block className="sk-line" style={{ width: 80 }}/><Block className="sk-pill" style={{ width: 84, height: 22 }}/></div>
                                <Block className="sk-line" style={{ width: '65%', height: 18 }}/>
                                <Block className="sk-line" style={{ width: '48%' }}/>
                            </div>)}
                        </section>
                    </div>
                </div>
            </main>
        </div>
    </div>;
}
