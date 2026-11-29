import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { api, useData } from '../shared/api';
import { Field, Form, Message } from '../shared/components';
import { money } from '../shared/format';

export function Services() {
    const [selected, setSelected] = useState(null);
    const [version, refresh] = useState(0);
    const state = useData('/services', version);
    return <div className="portal-grid">
        <section className="panel">
            <div className="section-title"><h2>Service menu</h2><button type="button" className="button outline" onClick={() => setSelected(null)}>Add a service</button></div>
            <Message error={state.error}/>
            {state.loading && <p className="muted">Loading services…</p>}
            {state.data?.length === 0 && <p className="empty">Add your first service to open online booking.</p>}
            <div className="admin-services">{state.data?.map(item => <button type="button" key={item.id} aria-pressed={selected?.id === item.id} onClick={() => setSelected(item)}>
                <span><strong>{item.name}</strong><small>{item.kind === 'addon' ? 'Add-on' : 'Main wash'} · {money(item.price)}</small></span>
                <span className={'badge ' + (item.is_visible ? 'confirmed' : '')}>{item.is_visible ? 'Published' : 'Hidden'}</span>
                <ChevronRight size={16}/>
            </button>)}</div>
        </section>
        <section className="panel">
            <h2>{selected ? 'Edit service' : 'Add a service'}</h2>
            <Form key={selected?.id ?? 'new'} label={selected ? 'Save changes' : 'Add service'}
                submit={data => api(selected ? '/services/' + selected.id : '/services', selected ? 'PATCH' : 'POST', data)}
                onSuccess={(_, form) => { if (!selected) form.reset(); refresh(value => value + 1); }}>
                <Field label="Service name" name="name" maxLength="100" defaultValue={selected?.name}/>
                <label>Description<textarea name="description" rows="4" required maxLength="500" defaultValue={selected?.description}/></label>
                <Field label="Price per vehicle (₱)" name="price" type="number" min="0.01" max="99999999.99" step="0.01" defaultValue={selected?.price}/>
                <label>Service type<select name="kind" defaultValue={selected?.kind ?? 'wash'}>
                    <option value="wash">Main wash</option><option value="addon">Optional add-on</option>
                </select></label>
                <label>Customer visibility<select name="is_visible" defaultValue={selected?.is_visible === false ? '0' : '1'}>
                    <option value="1">Published and bookable</option><option value="0">Hidden</option>
                </select></label>
            </Form>
        </section>
    </div>;
}
