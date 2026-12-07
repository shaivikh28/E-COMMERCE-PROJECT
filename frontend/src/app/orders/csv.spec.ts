import { ordersToCsv } from './csv';
import { mapsEmbedUrl, mapsUrl } from './maps';
import type { SalesOrder } from './order.service';

const order = (id: number, name: string): SalesOrder => ({
  orderId: id, customerId: 1, customerName: name, orderDate: '2026-12-01T10:00:00', status: 'PLACED',
  subtotal: 249.99, taxAmount: 45, grandTotal: 294.99,
  items: [{ productId: 1, sku: 'K', productName: 'Keyboard', quantity: 1, unitPrice: 249.99, lineTotal: 249.99 }], statusHistory: []
});

describe('orders CSV export', () => {
  it('writes a header and one row per order with 2-decimal amounts', () => {
    const lines = ordersToCsv([order(5, 'Asha Rao')]).split('\r\n');
    expect(lines[0]).toBe('Order ID,Customer,Order date,Status,Payment,Items,Subtotal,Tax,Grand total');
    expect(lines[1]).toBe('5,Asha Rao,2026-12-01T10:00:00,PLACED,UNPAID,1,249.99,45.00,294.99');
    expect(lines.length).toBe(2);
  });

  it('quotes values that contain commas or quotes', () => {
    const csv = ordersToCsv([order(6, 'Rao, Asha "AR"')]);
    expect(csv).toContain('"Rao, Asha ""AR"""');
  });

  it('header only for no orders', () => {
    expect(ordersToCsv([]).split('\r\n').length).toBe(1);
  });
});

describe('Google Maps link', () => {
  it('encodes the address', () => {
    expect(mapsUrl('12 MG Road, Bengaluru')).toBe('https://www.google.com/maps/search/?api=1&query=12%20MG%20Road%2C%20Bengaluru');
  });
  it('returns null for a blank address', () => {
    expect(mapsUrl('  ')).toBeNull();
    expect(mapsUrl(null)).toBeNull();
  });
});

describe('Google Maps embed', () => {
  it('uses the key-less embed when no API key is set', () => {
    expect(mapsEmbedUrl('12 MG Road, Bengaluru')).toBe('https://maps.google.com/maps?q=12%20MG%20Road%2C%20Bengaluru&output=embed');
  });
  it('uses the official Maps Embed API when a key is set', () => {
    expect(mapsEmbedUrl('Mysuru', ' KEY123 ')).toBe('https://www.google.com/maps/embed/v1/place?key=KEY123&q=Mysuru');
  });
  it('returns null for a blank address', () => {
    expect(mapsEmbedUrl('   ')).toBeNull();
    expect(mapsEmbedUrl(null, 'KEY')).toBeNull();
  });
});

describe('CSV payment column', () => {
  it('shows the payment status of each order', () => {
    const paid = { ...order(9, 'Ravi K'), paymentStatus: 'PAID' };
    expect(ordersToCsv([paid]).split('\r\n')[1]).toBe('9,Ravi K,2026-12-01T10:00:00,PLACED,PAID,1,249.99,45.00,294.99');
  });
});
