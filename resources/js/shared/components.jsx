import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { dateLabel } from './format';

export function Message({ error, children }) {
    if (!error && !children) return null;
    return <p className={'message ' + (error ? 'error' : 'success')} role={error ? 'alert' : 'status'}>{error || children}</p>;
}

export function Form({ children, label, submit, onSuccess, disabled = false, className = '', footer }) {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    async function handle(event) {
        event.preventDefault();
        if (pending || disabled) return;
        const form = event.currentTarget;
        setPending(true);
        setError('');
        setMessage('');
        try {
            const result = await submit(Object.fromEntries(new FormData(form)));
            setMessage(result.message);
            onSuccess?.(result, form);
        } catch (failure) {
            setError(failure.message);
        } finally {
            setPending(false);
        }
    }
    const button = <button className="button primary" disabled={pending || disabled}><ArrowRight size={16}/>{pending ? 'Saving…' : label}</button>;
    const feedback = <Message error={error}>{message}</Message>;
    return <form className={'form ' + className} onSubmit={handle}>
        {children}
        {footer ? footer({ button, feedback }) : <>{button}{feedback}</>}
    </form>;
}

export function Field({ label, name, type = 'text', ...props }) {
    return <label>{label}<input name={name} type={type} required {...props}/></label>;
}

export function Brand({ name }) {
    return <a className="brand" href="/" aria-label={name + ' Car Wash home'}>
        <img src="/spade-car-wash-transparent.png" alt="Spade Car Wash" width="2094" height="751" fetchPriority="high"/>
    </a>;
}

export function DataTable({ headings, rows, empty }) {
    if (!rows.length) return <p className="empty">{empty}</p>;
    return <div className="table-wrap"><table><thead><tr>{headings.map(heading => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
        <tbody>{rows.map(({ id, cells }) => <tr key={id}>{cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody>
    </table></div>;
}

export function Calendar({ month, date, onSelect, rows }) {
    const [year, number] = month.split('-').map(Number);
    const offset = new Date(year, number - 1, 1).getDay();
    const days = new Date(year, number, 0).getDate();
    const counts = rows.reduce((result, row) => {
        if (row.status !== 'cancelled') {
            const day = result[row.date] ??= { reservations: 0, arrivals: 0 };
            day.reservations++;
            if (row.checked_in_at) day.arrivals++;
        }
        return result;
    }, {});
    return <div className="calendar">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <span className="weekday" key={day}>{day}</span>)}
        {Array.from({ length: offset }, (_, i) => <span key={'empty' + i}/>)}
        {Array.from({ length: days }, (_, i) => {
            const key = month + '-' + String(i + 1).padStart(2, '0');
            const { reservations = 0, arrivals = 0 } = counts[key] ?? {};
            return <button key={key} type="button" aria-pressed={date === key} aria-label={dateLabel(key) + ', ' + reservations + ' reservations, ' + arrivals + ' checked in'} onClick={() => onSelect(key)}>
                {i + 1}{reservations > 0 && <small>{reservations}{arrivals > 0 && <span className="calendar-arrivals"> · {arrivals} in</span>}</small>}
            </button>;
        })}
    </div>;
}

export function ReservationStatus({ row, showArrival = false }) {
    let status = row.status;
    if (status === 'confirmed') {
        if (row.checked_in_at) status = 'checked-in';
        else if (showArrival) status = 'pending';
    }
    return <span className={'badge ' + status}>{status === 'checked-in' ? 'Checked in' : status}</span>;
}
