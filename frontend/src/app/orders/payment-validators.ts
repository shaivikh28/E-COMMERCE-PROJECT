import type { Errors } from '../validators';

/**
 * Payment form rules (pure functions, no Angular). They mirror PaymentValidator on the backend,
 * so the customer sees the message before anything is sent. Card number and CVV are never stored.
 * Test mode: card 4111 1111 1111 1111 succeeds, 4000 0000 0000 0002 is declined,
 * UPI success@upi succeeds, fail@upi is declined.
 */
export interface PaymentForm { method: string; upiId: string; cardNumber: string; cardHolder: string; expiry: string; cvv: string; }

export const PAYMENT_METHODS = [
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Credit / debit card' },
  { value: 'COD', label: 'Cash on delivery' }
];

const UPI_RE = /^[a-z0-9._-]{2,}@[a-z]{2,}$/;
const EXPIRY_RE = /^(0[1-9]|1[0-2])\/(\d{2})$/;
const CVV_RE = /^\d{3,4}$/;

export function digitsOnly(s: string | null | undefined): string {
  return (s ?? '').replace(/[\s-]/g, '');
}

/** Luhn checksum used by every card number. */
export function luhn(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function validatePayment(f: PaymentForm, now: Date = new Date()): Errors {
  const e: Errors = {};
  if (!['UPI', 'CARD', 'COD'].includes(f.method)) { e['method'] = 'Choose a payment method.'; return e; }
  if (f.method === 'UPI') {
    if (!UPI_RE.test((f.upiId ?? '').trim().toLowerCase())) e['upiId'] = 'Enter a valid UPI id, for example name@bank.';
  } else if (f.method === 'CARD') {
    const digits = digitsOnly(f.cardNumber);
    if (digits.length < 13 || digits.length > 19 || !luhn(digits)) e['cardNumber'] = 'Enter a valid card number.';
    const name = (f.cardHolder ?? '').trim();
    if (name.length < 2 || name.length > 60) e['cardHolder'] = 'Enter the card holder name (2 to 60 characters).';
    const m = EXPIRY_RE.exec((f.expiry ?? '').trim());
    if (!m) e['expiry'] = 'Expiry must be in MM/YY format.';
    else {
      const expiryIndex = (2000 + Number(m[2])) * 12 + Number(m[1]);
      const nowIndex = now.getFullYear() * 12 + (now.getMonth() + 1);
      if (expiryIndex < nowIndex) e['expiry'] = 'The card has expired.';
    }
    if (!CVV_RE.test((f.cvv ?? '').trim())) e['cvv'] = 'Enter a valid 3 or 4 digit CVV.';
  }
  return e;
}

/** An order can be paid unless it is cancelled, already paid, refunded or waiting for cash on delivery. */
export function canPay(order: { status: string; paymentStatus?: string | null }): boolean {
  const ps = order.paymentStatus || 'UNPAID';
  return order.status !== 'CANCELLED' && (ps === 'UNPAID' || ps === 'FAILED');
}
