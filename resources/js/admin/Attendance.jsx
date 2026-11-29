import React from 'react';
import { api, useData } from '../shared/api';
import { DataTable, Form, Message } from '../shared/components';
import { dateLabel, time } from '../shared/format';

export function Attendance({ role, today, month, version, update }) {
    const state = useData('/attendance?month=' + month, version);
    const todayState = useData(role === 'staff' && month !== today.slice(0, 7) ? '/attendance?month=' + today.slice(0, 7) : null, version);
    const current = (month === today.slice(0, 7) ? state.data : todayState.data)?.find(row => row.date === today);
    const ready = month === today.slice(0, 7) ? state.data : todayState.data;
    return <>
        {role === 'staff' && <section className="panel"><h2>Today’s shift</h2><p className="muted">{dateLabel(today)}</p>
            {ready && !current?.clock_out && <Form key={current?.id ?? 'in'} label={current ? 'Clock out' : 'Clock in'} submit={() => api('/attendance', 'POST', { action: current ? 'out' : 'in' })} onSuccess={update}/>}
            {current?.clock_out && <p className="badge completed">Shift complete</p>}<Message error={todayState.error}/>
        </section>}
        <section className="panel"><h2>Attendance records</h2><Message error={state.error}/>
            <DataTable headings={['Employee', 'Date', 'Clock in', 'Clock out']} empty={state.loading ? 'Loading attendance…' : 'No attendance recorded this month.'} rows={(state.data ?? []).map(row => ({
                id: row.id, cells: [row.name, row.date, time(row.clock_in.split(' ')[1]), row.clock_out ? time(row.clock_out.split(' ')[1]) : 'In progress'],
            }))}/>
        </section>
    </>;
}
