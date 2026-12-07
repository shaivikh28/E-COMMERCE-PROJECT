import type { SalesOrder } from './order.service';

const esc = (v: unknown): string => {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Builds a CSV (header + one row per order) that opens in Excel / Google Sheets. */
export function ordersToCsv(orders: SalesOrder[]): string {
  const rows = [['Order ID', 'Customer', 'Order date', 'Status', 'Payment', 'Items', 'Subtotal', 'Tax', 'Grand total']];
  for (const o of orders) {
    rows.push([String(o.orderId), o.customerName, o.orderDate, o.status, o.paymentStatus ?? 'UNPAID', String(o.items.length),
      o.subtotal.toFixed(2), o.taxAmount.toFixed(2), o.grandTotal.toFixed(2)]);
  }
  return rows.map(r => r.map(esc).join(',')).join('\r\n');
}
