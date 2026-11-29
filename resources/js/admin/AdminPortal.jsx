import React, { useState } from 'react';
import { CalendarDays, Clock3, Droplets, Gauge, LayoutDashboard, QrCode, ReceiptText, Settings, Users } from 'lucide-react';
import { AccountSettings } from '../shared/AccountSettings';
import { dateLabel } from '../shared/format';
import { PortalLayout, usePortal } from '../shared/PortalLayout';
import { Attendance } from './Attendance';
import { CheckIn } from './CheckIn';
import { Employees } from './Employees';
import { Overview } from './Overview';
import { Sales } from './Sales';
import { Services } from './Services';
import { TeamReservations } from './TeamReservations';
import { WebsiteSettings } from './WebsiteSettings';

const descriptions = {
    Overview: 'Review the schedule and track how the wash bay is doing.',
    Reservations: 'Choose a date to see the reservation details.',
    'Check in': 'Scan a customer’s booking QR code to record their arrival.',
    Services: 'Manage what customers see and can book.',
    'Sales records': 'Track recorded revenue by month.',
    Transactions: 'Review payment history and record a new sale.',
    Employees: 'Manage the people behind the shine.',
    Attendance: 'Review clock-in and clock-out times.',
    Settings: 'Manage your account and website preferences.',
};

export default function AdminPortal({ business, user, onUser, onBusiness, customerUrl = 'http://127.0.0.1:8000' }) {
    const { role } = user;
    const { today, settings } = business;
    const portal = usePortal(today, role === 'admin' ? 'Overview' : 'Reservations');
    const { tab, openTab, month, setMonth, version, update, setNotice } = portal;
    const [arrivalDate, setArrivalDate] = useState(null);

    const navigation = [
        ['Operations', [
            ...(role === 'admin' ? [['Overview', LayoutDashboard]] : []),
            ['Reservations', CalendarDays],
            ['Check in', QrCode],
            ...(role === 'admin' ? [['Services', Droplets], ['Sales records', Gauge], ['Transactions', ReceiptText]] : []),
        ]],
        ['Team', [
            ...(role === 'admin' ? [['Employees', Users]] : []),
            ['Attendance', Clock3],
        ]],
        ['Account', [['Settings', Settings]]],
    ];

    const title = tab === 'Overview'
        ? 'A fresh look at your day.'
        : tab === 'Reservations' && role === 'staff'
            ? 'A clear view of the day.'
            : tab;

    return <PortalLayout user={user} settings={settings} portal={portal} navigation={navigation}
        title={title} description={descriptions[tab]}
        eyebrow={tab === 'Overview' ? dateLabel(today) : null}
        showMonth={['Overview', 'Attendance', 'Sales records', 'Transactions'].includes(tab)}
        websiteUrl={customerUrl} logoutUrl="/login">
        {tab === 'Overview' && <Overview today={today} portal={portal}/>}
        {tab === 'Reservations' && <TeamReservations role={role} today={today} arrivalDate={arrivalDate} portal={portal}/>}
        {tab === 'Check in' && <CheckIn onSuccess={result => {
            setArrivalDate(result.date);
            setMonth(result.date.slice(0, 7));
            openTab('Reservations');
            setNotice({ message: result.message });
            update();
        }}/>}
        {tab === 'Services' && <Services/>}
        {tab === 'Attendance' && <Attendance role={role} today={today} month={month} version={version} update={update}/>}
        {tab === 'Employees' && <Employees version={version} update={update}/>}
        {['Sales records', 'Transactions'].includes(tab) && <Sales key={tab} trend={tab === 'Sales records'} month={month} version={version} update={update}/>}
        {tab === 'Settings' && <AccountSettings business={business} user={user} onUser={onUser}>
            {role === 'admin' && <WebsiteSettings settings={settings} onBusiness={onBusiness}/>}
        </AccountSettings>}
    </PortalLayout>;
}
