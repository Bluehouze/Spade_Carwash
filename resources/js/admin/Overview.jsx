import React from 'react';
import { ArrowRight, CalendarDays, Gauge, ReceiptText } from 'lucide-react';
import { useData } from '../shared/api';
import { DataTable, Message, ReservationStatus } from '../shared/components';
import { dateLabel, money, serviceNames, time } from '../shared/format';
import { Metric, SalesTrend } from './Sales';

export function Overview({ today, portal }) {
    const { month, setMonth, version, openTab } = portal;
    const sales = useData('/sales?month=' + month, version);
    const bookings = useData('/reservations?month=' + today.slice(0, 7), version, 10000);
    const todayRows = bookings.data?.filter(row => row.date === today) ?? [];
    return <>
        <Message error={sales.error || bookings.error}/>
        <div className="metric-grid">
            <Metric icon={Gauge} label="Monthly sales" value={sales.data ? money(sales.data.total) : '…'}/>
            <Metric icon={CalendarDays} label="Pending arrivals today" value={bookings.data ? todayRows.filter(row => row.status === 'confirmed' && !row.checked_in_at).length : '…'}/>
            <Metric icon={ReceiptText} label="Monthly transactions" value={sales.data?.transactions.length ?? '…'}/>
        </div>
        <div className="portal-grid">
            <SalesTrend transactions={sales.data?.transactions ?? []}/>
            <section className="panel"><h2>Operations at a glance</h2><p className="muted">{dateLabel(today)}</p><div className="actions">
                <button className="button primary" onClick={() => { setMonth(today.slice(0, 7)); openTab('Reservations'); }}><ArrowRight size={16}/> Open calendar</button>
                <button className="button outline" onClick={() => openTab('Transactions')}>Record a sale</button>
            </div></section>
        </div>
        <section className="panel"><h2>Today’s reservations</h2><DataTable headings={['Time', 'Customer', 'Service', 'Vehicle', 'Status']}
            empty={bookings.loading ? 'Loading reservations…' : 'No reservations for today.'}
            rows={todayRows.map(row => ({ id: row.id, cells: [time(row.slot), row.customer, serviceNames(row), row.vehicle, <ReservationStatus row={row} showArrival/>] }))}/></section>
    </>;
}
