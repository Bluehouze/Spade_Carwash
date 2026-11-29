import React from 'react';
import { ArrowRight, CalendarDays, Settings } from 'lucide-react';
import { api } from '../shared/api';
import { AccountSettings } from '../shared/AccountSettings';
import { ReservationStatus } from '../shared/components';
import { serviceNames, time } from '../shared/format';
import { PortalLayout, usePortal } from '../shared/PortalLayout';
import { ReservationBoard } from '../shared/ReservationBoard';
import { BookingQr } from './BookingQr';

const navigation = [
    ['Operations', [['Reservations', CalendarDays]]],
    ['Account', [['Settings', Settings]]],
];

const descriptions = {
    Reservations: 'Choose a date to see the reservation details.',
    Settings: 'Manage your account and website preferences.',
};

function MyReservations({ today, portal }) {
    const { month, version, update, onAction, move } = portal;
    const cancel = row => onAction(async () => {
        const result = await api('/reservations/' + row.id, 'PATCH', { status: 'cancelled' });
        update();
        return result;
    });
    return <ReservationBoard month={month} initialDate={today} version={version} move={move} renderReservation={(row, date) => <>
        <div className="section-title"><strong>{time(row.slot)}</strong><ReservationStatus row={row}/></div>
        <h3>{serviceNames(row)}</h3><p>{row.vehicle}</p>
        {row.checked_in_at && <p className="muted">Arrived at {time(row.checked_in_at.slice(11, 16))}</p>}
        {row.check_in_token && date >= today && <details><summary>Show QR and check-in code</summary><BookingQr token={row.check_in_token}/></details>}
        {row.status === 'confirmed' && date >= today && !row.checked_in_at && <div className="actions">
            <button className="button outline" onClick={() => cancel(row)}>Cancel booking</button>
        </div>}
    </>}/>;
}

export default function CustomerPortal({ business, user, onUser }) {
    const { today, settings } = business;
    const portal = usePortal(today, 'Reservations');
    const { tab } = portal;
    return <PortalLayout user={user} settings={settings} portal={portal} navigation={navigation}
        title={tab} description={descriptions[tab]}
        headerAction={tab === 'Reservations' && <a className="button primary" href="/book"><ArrowRight size={17}/> Book a wash</a>}>
        {tab === 'Reservations' && <MyReservations today={today} portal={portal}/>}
        {tab === 'Settings' && <AccountSettings business={business} user={user} onUser={onUser}/>}
    </PortalLayout>;
}
