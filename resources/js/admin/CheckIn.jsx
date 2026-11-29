import React, { useEffect, useRef, useState } from 'react';
import { QrCode } from 'lucide-react';
import { api } from '../shared/api';
import { Field, Message } from '../shared/components';

export function CheckIn({ onSuccess }) {
    const video = useRef(null);
    const controls = useRef(null);
    const cameraRun = useRef(0);
    const active = useRef(false);
    const processing = useRef(false);
    const [cameraOn, setCameraOn] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        active.current = true;
        return () => {
            active.current = false;
            cameraRun.current++;
            controls.current?.stop();
        };
    }, []);

    function stopCamera() {
        cameraRun.current++;
        controls.current?.stop();
        controls.current = null;
        setCameraOn(false);
    }

    async function checkIn(code) {
        if (!active.current || processing.current) return;
        processing.current = true;
        stopCamera();
        setBusy(true);
        setError('');
        try {
            const result = await api('/reservations/check-in', 'POST', { code: code.trim() });
            if (active.current) onSuccess(result);
        } catch (failure) {
            if (active.current) setError(failure.message);
        } finally {
            processing.current = false;
            if (active.current) setBusy(false);
        }
    }

    async function startCamera() {
        const run = ++cameraRun.current;
        setCameraOn(true);
        setError('');
        try {
            const { BrowserQRCodeReader } = await import('@zxing/browser');
            if (run !== cameraRun.current) return;
            const reader = new BrowserQRCodeReader();
            const scanner = await reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, video.current, (result, _, current) => {
                if (result && run === cameraRun.current) {
                    controls.current = current;
                    checkIn(result.getText());
                }
            });
            if (run === cameraRun.current) controls.current = scanner;
            else scanner.stop();
        } catch {
            if (run === cameraRun.current) {
                stopCamera();
                setError('Could not open the camera. Upload a QR image or enter the code below.');
            }
        }
    }

    async function scanImage(event) {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        const url = URL.createObjectURL(file);
        setBusy(true);
        setError('');
        try {
            const { BrowserQRCodeReader } = await import('@zxing/browser');
            const result = await new BrowserQRCodeReader().decodeFromImageUrl(url);
            await checkIn(result.getText());
        } catch {
            if (active.current) setError('No QR code was found in that image. Try a clearer image or enter the code.');
        } finally {
            URL.revokeObjectURL(url);
            if (active.current) setBusy(false);
        }
    }

    return <section className="panel check-in-panel">
        <h2>Scan a booking QR code</h2>
        <p className="muted">Scan anytime on the reservation date to record the customer’s actual arrival time.</p>
        <div className="actions">{cameraOn
            ? <button className="button outline" onClick={stopCamera}>Stop camera</button>
            : <button className="button primary" onClick={startCamera} disabled={busy}><QrCode size={17}/> Start camera</button>}</div>
        <video ref={video} hidden={!cameraOn} playsInline muted aria-label="QR scanner camera preview"/>
        <label>Or upload a QR image<input type="file" accept="image/*" disabled={cameraOn || busy} onChange={scanImage}/></label>
        <form className="form" onSubmit={event => {
            event.preventDefault();
            checkIn(new FormData(event.currentTarget).get('code'));
        }}>
            <Field label="Or enter the check-in code" name="code" autoComplete="off" placeholder="SPADE:…" maxLength="46"/>
            <button className="button outline" disabled={busy}>{busy ? 'Checking…' : 'Confirm arrival'}</button>
        </form>
        <Message error={error}/>
    </section>;
}
