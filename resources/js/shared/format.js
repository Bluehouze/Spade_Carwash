export const money = value => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(value);
export const serviceNames = row => row.service_items?.length ? row.service_items.map(item => item.name).join(', ') : row.service;
export const time = slot => {
    const [h, m] = slot.split(':').map(Number);
    return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 || h === 24 ? ' AM' : ' PM');
};
export const monthLabel = month => new Date(month + '-01T12:00').toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
export const dateLabel = date => new Date(date + 'T12:00').toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' });
export const map = address => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address);

export function offsetDate(date, days) {
    const result = new Date(date + 'T12:00Z');
    result.setUTCDate(result.getUTCDate() + days);
    return result.toISOString().slice(0, 10);
}
