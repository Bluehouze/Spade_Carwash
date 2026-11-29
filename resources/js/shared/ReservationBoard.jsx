import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useData } from './api';
import { Calendar, Message } from './components';
import { dateLabel, monthLabel } from './format';

/**
 * Month calendar plus the schedule for the selected day.
 * Each portal decides how a single reservation is shown through `renderReservation`.
 */
export function ReservationBoard({ month, initialDate, version, move, pollMs = 0, renderReservation }) {
    const [picked, select] = useState(initialDate);
    const date = picked.startsWith(month) ? picked : month + '-01';
    const state = useData('/reservations?month=' + month, version, pollMs);
    const rows = state.data ?? [];
    const day = rows.filter(row => row.date === date);
    return <div className="portal-grid">
        <section className="panel"><div className="section-title"><h2>{monthLabel(month)}</h2><div className="actions"><button className="icon-button" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft size={19}/></button><button className="icon-button" aria-label="Next month" onClick={() => move(1)}><ChevronRight size={19}/></button></div></div>
            <Calendar month={month} date={date} onSelect={select} rows={rows}/><Message error={state.error}/>
        </section>
        <section className="panel"><p className="eyebrow"><span/> DAILY SCHEDULE</p><h2>{dateLabel(date)}</h2>
            {state.loading ? <p>Loading reservations…</p> : day.length ? <div className="reservation-list">{day.map(row => <article key={row.id}>
                {renderReservation(row, date)}
            </article>)}</div> : <p className="empty">No reservations for this date.</p>}
        </section>
    </div>;
}
