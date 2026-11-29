import React from 'react';
import { api } from '../shared/api';
import { ReservationStatus } from '../shared/components';
import { serviceNames, time } from '../shared/format';
import { ReservationBoard } from '../shared/ReservationBoard';

/**
 * Every customer's bookings, refreshed every 10 seconds. Admins can complete or cancel them.
 */
export function TeamReservations({ role, today, arrivalDate, portal }) {
    const { month, version, update, onAction, move } = portal;
    const setStatus = (row, status) => onAction(async () => {
        const result = await api('/reservations/' + row.id, 'PATCH', { status });
        update();
        return result;
    });
    return <ReservationBoard month={month} initialDate={arrivalDate ?? today} version={version} move={move} pollMs={10000} renderReservation={row => <>
        <div className="section-title"><strong>{time(row.slot)}</strong><ReservationStatus row={row} showArrival/></div>
        <h3>{serviceNames(row)}</h3><p>{row.customer + ' · ' + row.vehicle}</p>
        {row.checked_in_at && <p className="muted">Arrived at {time(row.checked_in_at.slice(11, 16))}</p>}
        {row.status === 'confirmed' && role === 'admin' && <div className="actions">
            <button className="button outline" onClick={() => setStatus(row, 'completed')}>Mark complete</button>
            <button className="button outline" onClick={() => setStatus(row, 'cancelled')}>Cancel booking</button>
        </div>}
    </>}/>;
}
