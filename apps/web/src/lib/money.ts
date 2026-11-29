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
