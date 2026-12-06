import { Prisma } from '@prisma/client';

// OrderItem.unitPrice: Decimal(12, 2).
const MAX_ORDER_UNIT_PRICE_CENTS = 999_999_999_999;

// PostgreSQL Int / Prisma Int.
const MAX_ORDER_ITEM_QUANTITY = 2_147_483_647;

/**
 * Converts an exact order unit price to integer cents.
 *
 * Accepts canonical decimal strings and Prisma Decimal instances.
 * Invalid, negative or unrepresentable values return null.
 * Raw JavaScript numbers are intentionally rejected.
 */
export function parseOrderUnitPriceCents(raw: unknown): number | null {
  let value: string;

  if (typeof raw === 'string') {
    value = raw.trim();
  } else if (raw instanceof Prisma.Decimal) {
    if (!raw.isFinite() || raw.isNegative()) {
      return null;
    }

    if (raw.decimalPlaces() > 2) {
      return null;
    }

    value = raw.toString();
  } else {
    return null;
  }

  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) {
    return null;
  }

  const [whole, fraction = ''] = value.split('.');

  const integerPart = Number(whole);
  const fractionalPart = Number(fraction.padEnd(2, '0'));

  if (
    !Number.isSafeInteger(integerPart) ||
    integerPart < 0 ||
    integerPart > 9_999_999_999
  ) {
    return null;
  }

  const cents = integerPart * 100 + fractionalPart;

  if (
    !Number.isSafeInteger(cents) ||
    cents < 0 ||
    cents > MAX_ORDER_UNIT_PRICE_CENTS
  ) {
    return null;
  }

  return cents;
}

/**
 * Calculates the complete order item total in integer cents.
 *
 * This calculation does not include shipping, discounts or fees.
 * It does not silently ignore invalid items.
 * Payment-specific persistence limits are separate.
 */
export function orderItemsTotalCents(items: unknown): number | null {
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  let total = 0;

  for (let index = 0; index < items.length; index++) {
    if (!Object.prototype.hasOwnProperty.call(items, index)) {
      return null;
    }

    const item: unknown = items[index];

    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return null;
    }

    const record = item as Record<string, unknown>;

    if (
      !Object.prototype.hasOwnProperty.call(record, 'quantity') ||
      !Object.prototype.hasOwnProperty.call(record, 'unitPrice')
    ) {
      return null;
    }

    const quantity = record.quantity;

    if (
      typeof quantity !== 'number' ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      quantity > MAX_ORDER_ITEM_QUANTITY
    ) {
      return null;
    }

    const unitPriceCents = parseOrderUnitPriceCents(record.unitPrice);

    if (unitPriceCents === null) {
      return null;
    }

    const lineTotalCents = quantity * unitPriceCents;

    if (!Number.isSafeInteger(lineTotalCents) || lineTotalCents < 0) {
      return null;
    }

    if (lineTotalCents > Number.MAX_SAFE_INTEGER - total) {
      return null;
    }

    total += lineTotalCents;
  }

  return total;
}

/**
 * Serializes integer cents as an exact decimal string.
 *
 * No floating-point division or monetary rounding is performed.
 * The caller must enforce the destination field's limits.
 */
export function formatOrderCentsDecimal(cents: unknown): string | null {
  if (typeof cents !== 'number' || !Number.isSafeInteger(cents) || cents < 0) {
    return null;
  }

  const digits = String(cents).padStart(3, '0');

  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
