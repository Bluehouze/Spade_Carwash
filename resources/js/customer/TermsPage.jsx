import React from 'react';
import { ChevronLeft, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { PublicFooter, PublicHeader } from './PublicLayout';

export function TermsPage({ business, user }) {
    const { settings } = business;

    return <>
        <PublicHeader settings={settings} user={user}/>
        <main className="booking-page terms-page">
            <div className="container section">
                <a className="text-link back-link" href="/"><ChevronLeft size={15}/> Back to home</a>
                <div className="terms-heading">
                    <p className="section-kicker">Legal &amp; Trust</p>
                    <h1>Terms, Data Privacy &amp; <em>Security.</em></h1>
                    <p className="muted">How {settings.name} Car Wash protects your bookings, your vehicle, and your personal information.</p>
                </div>

                <div className="terms-highlights">
                    <article className="panel">
                        <span className="service-icon"><UserCheck size={20}/></span>
                        <h3>Customer protection</h3>
                        <p className="muted">Upfront pricing per vehicle, zero online deposit, and free cancellation before check-in.</p>
                    </article>
                    <article className="panel">
                        <span className="service-icon"><ShieldCheck size={20}/></span>
                        <h3>Data privacy</h3>
                        <p className="muted">We only collect what’s needed to schedule your wash and never sell your information.</p>
                    </article>
                    <article className="panel">
                        <span className="service-icon"><Lock size={20}/></span>
                        <h3>Account security</h3>
                        <p className="muted">Hashed passwords, encrypted sessions, and private QR check-in codes tied to your account.</p>
                    </article>
                </div>

                <div className="terms-sections stack">
                    <section id="customer-terms" className="panel terms-card">
                        <h2>1. Customer Terms &amp; Booking Protection</h2>
                        <ul>
                            <li><strong>Upfront pricing:</strong> Every wash and optional add-on lists its exact price per vehicle before you confirm. Prices locked at booking apply to that reservation even if menu prices change later.</li>
                            <li><strong>Pay at the bay:</strong> No credit card or online deposit is required to reserve a slot. Payment is settled in person via Cash, Card, or E-wallet when your service is completed.</li>
                            <li><strong>Cancellations &amp; rescheduling:</strong> You may cancel any upcoming reservation free of charge through your Customer Portal at any time before check-in.</li>
                            <li><strong>Arrival &amp; QR check-in:</strong> Your check-in QR code remains valid throughout your reservation date so our team can verify your booking even if you arrive early or run late.</li>
                            <li><strong>Vehicle care &amp; personal items:</strong> Please remove valuables from your cabin before handing over your vehicle. Any pre-existing scratches or loose trim should be noted with the bay attendant during check-in.</li>
                        </ul>
                    </section>

                    <section id="data-privacy" className="panel terms-card">
                        <h2>2. Data Privacy Policy</h2>
                        <p className="muted">We respect your privacy and handle personal data responsibly in line with the Data Privacy Act of 2012 (RA 10173).</p>
                        <ul>
                            <li><strong>Information we collect:</strong> Your name, email address, vehicle/plate description, reservation dates, and optional display preferences (theme and accent color).</li>
                            <li><strong>How we use it:</strong> Strictly to manage your reservations, verify arrivals via QR check-in, send password reset links you request, and maintain accurate service receipts.</li>
                            <li><strong>No third-party selling:</strong> We never sell, rent, or trade your personal details to advertisers or external marketers.</li>
                            <li><strong>Your rights:</strong> You can review and update your profile details anytime in your Customer Portal, or contact us directly to request account or record removal.</li>
                        </ul>
                    </section>

                    <section id="security" className="panel terms-card">
                        <h2>3. Platform &amp; Account Security</h2>
                        <ul>
                            <li><strong>Password &amp; session protection:</strong> Passwords require at least 12 characters and are securely hashed—never stored in plain text. Sessions are encrypted, rate-limited against brute-force attempts, and protected against CSRF.</li>
                            <li><strong>Role-isolated access:</strong> Customer accounts can only view and manage their own reservations. Staff and administrator operations run on a separate, role-restricted portal.</li>
                            <li><strong>Private QR check-in tokens:</strong> Each booking generates a unique 40-character check-in code visible only to the customer who made the reservation and valid only on the scheduled date.</li>
                            <li><strong>Password resets:</strong> Resetting or changing your password automatically invalidates other active sessions on your account.</li>
                        </ul>
                    </section>

                    <section id="contact" className="panel terms-card">
                        <h2>4. Questions or Privacy Requests</h2>
                        <p className="muted">
                            If you have questions about these terms, your booking, or how your data is handled, visit us at <strong>{settings.address}</strong> or call <a className="text-link" href={'tel:' + settings.phone.replace(/[^+\d]/g, '')}>{settings.phone}</a>.
                        </p>
                    </section>
                </div>
            </div>
        </main>
        <PublicFooter settings={settings}/>
    </>;
}
