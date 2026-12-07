import { emptyToNull, validateCategory, validateCustomer, validateProduct } from './validators';

describe('validators', () => {
  it('category: accepts a good name and rejects blank / short / long values', () => {
    expect(validateCategory({ categoryName: 'Electronics', description: 'Gadgets' })).toEqual({});
    expect(validateCategory({ categoryName: '' })['categoryName']).toContain('required');
    expect(validateCategory({ categoryName: 'A' })['categoryName']).toContain('2 to 100');
    expect(validateCategory({ categoryName: 'x'.repeat(101) })['categoryName']).toContain('2 to 100');
    expect(validateCategory({ categoryName: 'Ok', description: 'd'.repeat(256) })['description']).toContain('255');
  });

  it('customer: code, name, email and phone rules', () => {
    const good = { customerCode: 'CUST-001', fullName: 'Asha Rao', email: 'asha@example.com', phone: '9876543210' };
    expect(validateCustomer(good)).toEqual({});
    expect(validateCustomer({ ...good, customerCode: '' })['customerCode']).toContain('required');
    expect(validateCustomer({ ...good, customerCode: 'bad code!' })['customerCode']).toContain('letters');
    expect(validateCustomer({ ...good, fullName: 'Al' })['fullName']).toContain('3 to 150');
    expect(validateCustomer({ ...good, email: 'not-an-email' })['email']).toContain('valid email');
    expect(validateCustomer({ ...good, phone: 'abc' })['phone']).toContain('7 to 20');
  });

  it('customer: email, phone and addresses are optional when blank', () => {
    expect(validateCustomer({ customerCode: 'C1', fullName: 'Ravi Kumar', email: '', phone: null, billingAddress: '', shippingAddress: null })).toEqual({});
    expect(validateCustomer({ customerCode: 'C1', fullName: 'Ravi Kumar', shippingAddress: 'a'.repeat(256) })['shippingAddress']).toContain('255');
  });

  it('product: valid product passes', () => {
    expect(validateProduct({ sku: 'KB-001', productName: 'Keyboard', categoryId: 1, unitPrice: 499.5, stockQuantity: 10, description: '' })).toEqual({});
    expect(validateProduct({ sku: 'KB-001', productName: 'Keyboard', categoryId: 1, unitPrice: 10, stockQuantity: 0 })).toEqual({});
  });

  it('product: every field is validated', () => {
    const e = validateProduct({ sku: '', productName: 'K', categoryId: null, unitPrice: 0, stockQuantity: -1 });
    expect(e['sku']).toContain('required');
    expect(e['productName']).toContain('2 to 150');
    expect(e['categoryId']).toContain('category');
    expect(e['unitPrice']).toContain('greater than 0');
    expect(e['stockQuantity']).toContain('whole number');
  });

  it('product: price decimals, non-integer stock and null numbers', () => {
    const base = { sku: 'A1', productName: 'Pen', categoryId: 2, description: '' };
    expect(validateProduct({ ...base, unitPrice: 10.555, stockQuantity: 1 })['unitPrice']).toContain('2 decimals');
    expect(validateProduct({ ...base, unitPrice: 10.5, stockQuantity: 1.5 })['stockQuantity']).toContain('whole number');
    expect(validateProduct({ ...base, unitPrice: null, stockQuantity: null })['unitPrice']).toContain('greater than 0');
  });

  it('emptyToNull converts blanks to null and trims text', () => {
    expect(emptyToNull('')).toBeNull();
    expect(emptyToNull('   ')).toBeNull();
    expect(emptyToNull(null)).toBeNull();
    expect(emptyToNull('  hi ')).toBe('hi');
  });
});
