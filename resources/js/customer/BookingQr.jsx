import React, { useEffect, useState } from 'react';
import { Message } from '../shared/components';

export function BookingQr({ token }) {
    const code = 'SPADE:' + token;
    const [image, setImage] = useState('');
    const [error, setError] = useState('');
    useEffect(() => {
        let active = true;
        import('qrcode').then(({ default: QRCode }) => QRCode.toDataURL(code, { width: 280 }))
            .then(url => { if (active) setImage(url); })
            .catch(() => { if (active) setError('The QR image could not load. Staff can enter the code below.'); });
        return () => { active = false; };
    }, [code]);

    return <div className="booking-qr">
        <p className="muted">Show this QR code to staff when you arrive. It works throughout your reservation date, even if you’re early or late.</p>
        {image ? <><img src={image} width="180" height="180" alt="Reservation check-in QR code"/>
            <a className="button outline" href={image} download="spade-check-in.png">Download QR code</a></> : !error && <p role="status">Preparing your QR code…</p>}
        <Message error={error}/>
        <div className="manual-check-in"><strong>Manual check-in code</strong><code>{code}</code></div>
    </div>;
}
