export type OrderPriceFormat = 'decimal' | 'pt-BR';

// Maximum supported by Prisma Decimal(12, 2).
const MAX_ORDER_PRICE_CENTS = 999_999_999_999;

export function parseOrderPriceCents(
  raw: unknown,
  format: OrderPriceFormat,
): number | null {
  if (format !== 'decimal' && format !== 'pt-BR') {
    return null;
  }

  let value: string;

  if (typeof raw === 'string') {
    value = raw.trim();
  } else if (
    typeof raw === 'number' &&
    format === 'decimal' &&
    Number.isFinite(raw)
  ) {
    value = String(raw);
  } else {
    return null;
  }

  if (!value) return null;

  let normalized: string;

  if (format === 'decimal') {
    if (!/^\d+(?:\.\d{1,2})?$/.test(value)) {
      return null;
    }

    normalized = value;
  } else {
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(value)) {
      return null;
    }

    normalized = value.replace(/\./g, '').replace(',', '.');
  }

  const [whole, fraction = ''] = normalized.split('.');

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
    cents > MAX_ORDER_PRICE_CENTS
  ) {
    return null;
  }

  return cents;
}

/**
 * Calculates the gross item amount using integer cents.
 * Invalid or incomplete items return null, never a false zero.
 */
export function orderItemTotalCents(item: unknown): number | null {
  if (
    typeof item !== 'object' ||
    item === null ||
    Array.isArray(item)
  ) {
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
    quantity <= 0
  ) {
    return null;
  }

  const unitPriceCents = parseOrderPriceCents(
    record.unitPrice,
    'decimal',
  );

  if (unitPriceCents === null) {
    return null;
  }

  const total = unitPriceCents * quantity;

  if (!Number.isSafeInteger(total) || total < 0) {
    return null;
  }

  return total;
}

/**
 * Sums non-negative integer cent amounts.
 * An empty collection has a valid total of zero.
 * Unknown values prevent an incomplete sum from being returned.
 */
export function sumOrderTotalsCents(totals: unknown): number | null {
  if (!Array.isArray(totals)) {
    return null;
  }

  let total = 0;

  for (let index = 0; index < totals.length; index++) {
    if (!Object.prototype.hasOwnProperty.call(totals, index)) {
      return null;
    }

    const value: unknown = totals[index];

    if (
      typeof value !== 'number' ||
      !Number.isSafeInteger(value) ||
      value < 0
    ) {
      return null;
    }

    if (value > Number.MAX_SAFE_INTEGER - total) {
      return null;
    }

    total += value;
  }

  return total;
}

/**
 * Calculates the gross product amount of an order.
 * An empty or incomplete order has no confirmed total.
 */
export function orderItemsTotalCents(items: unknown): number | null {
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  const totals: number[] = [];

  for (let index = 0; index < items.length; index++) {
    if (!Object.prototype.hasOwnProperty.call(items, index)) {
      return null;
    }

    const itemTotal = orderItemTotalCents(items[index]);

    if (itemTotal === null) {
      return null;
    }

    totals.push(itemTotal);
  }

  return sumOrderTotalsCents(totals);
}

/**
 * Formats non-negative integer cents as Brazilian reais.
 * String-based formatting preserves every cent without rounding.
 * Unknown or invalid amounts are displayed as an em dash.
 */
export function formatOrderMoneyBRL(cents: unknown): string {
  if (
    typeof cents !== 'number' ||
    !Number.isSafeInteger(cents) ||
    cents < 0
  ) {
    return '\u2014';
  }

  const digits = String(cents).padStart(3, '0');

  const whole = digits.slice(0, -2);
  const fraction = digits.slice(-2);

  const grouped = whole.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    '.',
  );

  return `R$\u00a0${grouped},${fraction}`;
}
