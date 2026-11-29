import React from 'react';
import { CalendarDays, Gauge, ReceiptText } from 'lucide-react';
import { api, useData } from '../shared/api';
import { DataTable, Field, Form, Message } from '../shared/components';
import { money, monthLabel, serviceNames } from '../shared/format';

export function SalesTrend({ transactions }) {
    const weeks = Array(5).fill(0);
    for (const row of transactions) {
        const day = Number(row.recorded_at.slice(8, 10));
        weeks[Math.floor((day - 1) / 7)] += Number(row.amount);
    }
    const scale = Math.max(1, ...weeks);
    return <section className="panel"><h2>Revenue trend</h2><p className="muted">Sales recorded by week of the month</p>
        <div className="sales-bars">{weeks.map((amount, index) => <div key={index}>
            <span>{money(amount)}</span><div className="bar-track" aria-hidden="true"><span style={{ height: amount / scale * 100 + '%' }}/></div><span>Week {index + 1}</span>
        </div>)}</div>
    </section>;
}

export function Metric({ icon: Icon, label, value }) {
    return <section className="panel metric"><div className="section-title"><span>{label}</span><span className="service-icon"><Icon/></span></div><h2>{value}</h2></section>;
}

export function Sales({ month, version, update, trend }) {
    const state = useData('/sales?month=' + month, version);
    const bookings = useData(trend ? null : '/reservations?month=' + month, version);
    const linked = new Set((state.data?.transactions ?? []).map(row => row.reservation_id));
    const completed = (bookings.data ?? []).filter(row => row.status === 'completed' && !linked.has(row.id));
    if (trend) {
        const transactions = state.data?.transactions ?? [];
        return <div className="stack"><Message error={state.error}/>
            <div className="metric-grid">
                <Metric icon={Gauge} label="Recorded sales" value={state.data ? money(state.data.total) : '…'}/>
                <Metric icon={ReceiptText} label="Transactions" value={state.data ? transactions.length : '…'}/>
                <Metric icon={CalendarDays} label="Average sale" value={state.data ? money(transactions.length ? state.data.total / transactions.length : 0) : '…'}/>
            </div>
            <SalesTrend transactions={transactions}/>
        </div>;
    }
    return <div className="portal-grid"><div className="stack">
        <section className="panel"><p className="eyebrow"><span/> {monthLabel(month)}</p><h2>{state.data ? money(state.data.total) : 'Monthly sales'}</h2><p className="muted">Recorded sales</p></section>
        <section className="panel"><h2>Transaction history</h2><Message error={state.error}/>
            <DataTable headings={['Date', 'Description', 'Method', 'Amount', 'Recorded by']} empty={state.loading ? 'Loading transactions…' : 'No transactions recorded this month.'} rows={(state.data?.transactions ?? []).map(row => ({
                id: row.id, cells: [row.recorded_at.slice(0, 10), row.description, row.method, money(row.amount), row.cashier],
            }))}/>
        </section>
    </div><section className="panel"><h2>Record a sale</h2>
        <Form label="Save transaction" submit={data => api('/sales', 'POST', data)} onSuccess={(_, form) => { form.reset(); update(); }}>
            <label>Reservation<select name="reservation_id" onChange={event => {
                const reservation = completed.find(row => String(row.id) === event.target.value);
                const fields = event.target.form.elements;
                fields.namedItem('description').value = reservation ? Array.from(serviceNames(reservation)).slice(0, 255).join('') : '';
                fields.namedItem('amount').value = reservation?.service_price ?? '';
            }}><option value="">Walk-in / no linked reservation</option>
                {completed.map(row => <option value={row.id} key={row.id}>{row.date} · {row.customer} · {serviceNames(row)}</option>)}
            </select></label>
            <Field label="Description" name="description" placeholder="e.g. Express Wash"/>
            <Field label="Amount (₱)" name="amount" type="number" min="0.01" step="0.01"/>
            <label>Payment method<select name="method"><option>Cash</option><option>Card</option><option>E-wallet</option></select></label>
        </Form>
    </section></div>;
}
