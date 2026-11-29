import React from 'react';
import { api, useData } from '../shared/api';
import { DataTable, Field, Form, Message } from '../shared/components';

export function Employees({ version, update }) {
    const state = useData('/employees', version);
    return <div className="portal-grid"><section className="panel"><h2>Staff accounts</h2><Message error={state.error}/>
        <DataTable headings={['Name', 'Email']} empty={state.loading ? 'Loading employees…' : 'No employees added yet.'} rows={(state.data ?? []).map(row => ({ id: row.id, cells: [row.name, row.email] }))}/>
    </section><section className="panel"><h2>Add employee</h2>
        <Form label="Create staff account" submit={data => api('/employees', 'POST', data)} onSuccess={(_, form) => { form.reset(); update(); }}>
            <Field label="Name" name="name"/><Field label="Email address" name="email" type="email"/><Field label="Initial password" name="password" type="password" minLength="12" autoComplete="new-password"/>
        </Form>
    </section></div>;
}
