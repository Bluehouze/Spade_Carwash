import React from 'react';
import { api } from '../shared/api';
import { Field, Form } from '../shared/components';

export function WebsiteSettings({ settings, onBusiness }) {
    return <section className="panel"><h2>Website settings</h2>
        <Form label="Save website settings" submit={data => api('/business', 'PATCH', data)} onSuccess={onBusiness}>
            <Field label="Business name" name="name" defaultValue={settings.name}/>
            <Field label="Headline" name="tagline" defaultValue={settings.tagline}/>
            <Field label="Address" name="address" defaultValue={settings.address}/>
            <Field label="Phone" name="phone" type="tel" defaultValue={settings.phone}/>
            <Field label="Opening hour (0–23)" name="opens" type="number" min="0" max="23" defaultValue={settings.opens}/>
            <Field label="Closing hour (1–24)" name="closes" type="number" min="1" max="24" defaultValue={settings.closes}/>
            <Field label="Accent color" name="accent" type="color" defaultValue={settings.accent}/>
        </Form>
    </section>;
}
