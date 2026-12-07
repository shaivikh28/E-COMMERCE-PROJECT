/**
 * Form-level validation (pure functions, no Angular dependency).
 * The rules mirror the Bean Validation annotations on the Spring Boot entities,
 * so the user sees the message before the request is sent.
 */
export type Errors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s]{7,20}$/;
const CODE_RE = /^[A-Za-z0-9._\-]+$/;

const blank = (v: unknown): boolean => v === null || v === undefined || String(v).trim() === '';
const tooLong = (v: unknown, max: number): boolean => !blank(v) && String(v).trim().length > max;

export function validateCategory(v: { categoryName?: string | null; description?: string | null }): Errors {
  const e: Errors = {};
  const name = (v.categoryName ?? '').trim();
  if (name.length < 2 || name.length > 100) e['categoryName'] = 'Category name is required (2 to 100 characters).';
  if (tooLong(v.description, 255)) e['description'] = 'Description must be at most 255 characters.';
  return e;
}

export function validateCustomer(v: {
  customerCode?: string | null; fullName?: string | null; email?: string | null; phone?: string | null;
  billingAddress?: string | null; shippingAddress?: string | null;
}): Errors {
  const e: Errors = {};
  const code = (v.customerCode ?? '').trim();
  if (!code) e['customerCode'] = 'Customer code is required.';
  else if (code.length > 50 || !CODE_RE.test(code)) e['customerCode'] = 'Use letters, digits, dot, dash or underscore (max 50), e.g. CUST-001.';
  const name = (v.fullName ?? '').trim();
  if (name.length < 3 || name.length > 150) e['fullName'] = 'Full name is required (3 to 150 characters).';
  if (!blank(v.email) && (!EMAIL_RE.test(String(v.email).trim()) || String(v.email).trim().length > 150)) e['email'] = 'Enter a valid email address.';
  if (!blank(v.phone) && !PHONE_RE.test(String(v.phone).trim())) e['phone'] = 'Phone must be 7 to 20 digits (+, - and spaces allowed).';
  if (tooLong(v.billingAddress, 255)) e['billingAddress'] = 'Billing address must be at most 255 characters.';
  if (tooLong(v.shippingAddress, 255)) e['shippingAddress'] = 'Shipping address must be at most 255 characters.';
  return e;
}

export function validateProduct(v: {
  sku?: string | null; productName?: string | null; categoryId?: number | null; unitPrice?: number | null;
  stockQuantity?: number | null; description?: string | null;
}): Errors {
  const e: Errors = {};
  const sku = (v.sku ?? '').trim();
  if (!sku) e['sku'] = 'SKU is required.';
  else if (sku.length > 50 || !CODE_RE.test(sku)) e['sku'] = 'SKU may use letters, digits, dot, dash or underscore (max 50).';
  const name = (v.productName ?? '').trim();
  if (name.length < 2 || name.length > 150) e['productName'] = 'Product name is required (2 to 150 characters).';
  if (v.categoryId === null || v.categoryId === undefined || !Number.isInteger(Number(v.categoryId))) e['categoryId'] = 'Please choose a category.';
  const price = v.unitPrice;
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0 || price > 9999999999.99) e['unitPrice'] = 'Unit price must be a number greater than 0.';
  else if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-6) e['unitPrice'] = 'Unit price can have at most 2 decimals.';
  const stock = v.stockQuantity;
  if (typeof stock !== 'number' || !Number.isInteger(stock) || stock < 0) e['stockQuantity'] = 'Stock must be a whole number, 0 or more.';
  if (tooLong(v.description, 500)) e['description'] = 'Description must be at most 500 characters.';
  return e;
}

/** Blank strings become null so optional fields are not sent as "". */
export function emptyToNull(v: string | null | undefined): string | null {
  return blank(v) ? null : String(v).trim();
}
