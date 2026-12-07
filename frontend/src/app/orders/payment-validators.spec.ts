import { canPay, digitsOnly, luhn, validatePayment } from './payment-validators';
import type { PaymentForm } from './payment-validators';

const NOW = new Date(2026, 11, 5); // 5 December 2026
const card = (over: Partial<PaymentForm> = {}): PaymentForm =>
  ({ method: 'CARD', upiId: '', cardNumber: '4111 1111 1111 1111', cardHolder: 'Asha Rao', expiry: '12/30', cvv: '123', ...over });

describe('payment validation', () => {
  it('luhn accepts real test cards and rejects other numbers', () => {
    expect(luhn('4111111111111111')).toBe(true);
    expect(luhn('4000000000000002')).toBe(true);
    expect(luhn('4111111111111112')).toBe(false);
    expect(luhn('abcd')).toBe(false);
    expect(luhn('')).toBe(false);
  });

  it('digitsOnly removes spaces and dashes', () => {
    expect(digitsOnly('4111 1111-1111 1111')).toBe('4111111111111111');
    expect(digitsOnly(null)).toBe('');
  });

  it('a valid card passes, spaces in the number are fine', () => {
    expect(validatePayment(card(), NOW)).toEqual({});
    expect(validatePayment(card({ cardNumber: '4111-1111-1111-1111', cvv: '1234' }), NOW)).toEqual({});
  });

  it('every invalid card field gets its own message', () => {
    const e = validatePayment(card({ cardNumber: '4111111111111112', cardHolder: 'A', expiry: '13/30', cvv: '12' }), NOW);
    expect(e['cardNumber']).toContain('valid card number');
    expect(e['cardHolder']).toContain('holder');
    expect(e['expiry']).toContain('MM/YY');
    expect(e['cvv']).toContain('CVV');
  });

  it('expiry: the current month is valid, a past month is expired', () => {
    expect(validatePayment(card({ expiry: '12/26' }), NOW)).toEqual({});
    expect(validatePayment(card({ expiry: '11/26' }), NOW)['expiry']).toContain('expired');
    expect(validatePayment(card({ expiry: '1230' }), NOW)['expiry']).toContain('MM/YY');
  });

  it('UPI id format', () => {
    const upi = (id: string): PaymentForm => ({ method: 'UPI', upiId: id, cardNumber: '', cardHolder: '', expiry: '', cvv: '' });
    expect(validatePayment(upi('success@upi'), NOW)).toEqual({});
    expect(validatePayment(upi(' Asha.Rao-1@okbank '), NOW)).toEqual({});
    expect(validatePayment(upi('nonsense'), NOW)['upiId']).toContain('UPI');
    expect(validatePayment(upi(''), NOW)['upiId']).toContain('UPI');
  });

  it('cash on delivery needs no extra fields; an unknown method is rejected', () => {
    expect(validatePayment({ method: 'COD', upiId: '', cardNumber: '', cardHolder: '', expiry: '', cvv: '' }, NOW)).toEqual({});
    expect(validatePayment({ method: 'BITCOIN', upiId: '', cardNumber: '', cardHolder: '', expiry: '', cvv: '' }, NOW)['method']).toContain('Choose');
  });

  it('canPay: only unpaid or failed orders that are not cancelled', () => {
    expect(canPay({ status: 'PLACED' })).toBe(true);
    expect(canPay({ status: 'PLACED', paymentStatus: 'UNPAID' })).toBe(true);
    expect(canPay({ status: 'SHIPPED', paymentStatus: 'FAILED' })).toBe(true);
    expect(canPay({ status: 'PLACED', paymentStatus: 'PAID' })).toBe(false);
    expect(canPay({ status: 'PLACED', paymentStatus: 'PENDING' })).toBe(false);
    expect(canPay({ status: 'CANCELLED', paymentStatus: 'REFUNDED' })).toBe(false);
    expect(canPay({ status: 'CANCELLED', paymentStatus: 'UNPAID' })).toBe(false);
  });
});
