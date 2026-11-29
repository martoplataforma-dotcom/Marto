import { expect, test } from '@playwright/test';

import {
  orderItemTotalCents,
  orderItemsTotalCents,
  sumOrderTotalsCents,
} from '../src/lib/money';

function item(unitPrice: unknown, quantity: unknown) {
  return { unitPrice, quantity };
}

const itemCases: Array<[string, unknown, number | null]> = [
  ['single item', item('299.90', 1), 29990],
  ['four chairs', item('399.90', 4), 159960],
  ['one cent times three', item('0.01', 3), 3],
  ['exact decimal multiplication', item('19.99', 3), 5997],
  ['numeric price', item(299.90, 2), 59980],
  ['zero price', item('0', 5), 0],
  ['maximum unit price', item('9999999999.99', 1), 999999999999],
  ['safe multiplication near limit', item('9999999999.99', 9007), 9006999999990993],
  ['unsafe multiplication', item('9999999999.99', 9008), null],
  ['missing price', item(null, 1), null],
  ['invalid price', item('abc', 1), null],
  ['localized price rejected by API contract', item('299,90', 1), null],
  ['negative price', item('-100.00', 1), null],
  ['zero quantity', item('100.00', 0), null],
  ['negative quantity', item('100.00', -1), null],
  ['fractional quantity', item('100.00', 1.5), null],
  ['string quantity', item('100.00', '2'), null],
  ['missing quantity', item('100.00', undefined), null],
  ['infinite quantity', item('100.00', Infinity), null],
  ['unsafe quantity', item('0', Number.MAX_SAFE_INTEGER + 1), null],
  ['invalid item', null, null],
  ['empty item', {}, null],
];

for (const [name, input, expected] of itemCases) {
  test(`item total: ${name}`, () => {
    expect(orderItemTotalCents(input)).toBe(expected);
  });
}

const orderCases: Array<[string, unknown, number | null]> = [
  [
    'furniture order',
    [
      item('399.90', 4),
      item('799.99', 1),
      item('349.90', 1),
    ],
    274949,
  ],
  [
    'exact cent addition',
    [item('0.10', 1), item('0.20', 1)],
    30,
  ],
  [
    'repeated product lines',
    [item('399.90', 1), item('399.90', 1)],
    79980,
  ],
  [
    'valid zero total',
    [item('0', 2), item('0.00', 1)],
    0,
  ],
  [
    'invalid price prevents partial total',
    [item('100.00', 1), item('abc', 1)],
    null,
  ],
  [
    'invalid quantity prevents partial total',
    [item('100.00', 1), item('200.00', -1)],
    null,
  ],
  [
    'unsafe aggregate',
    [
      item('9999999999.99', 9007),
      item('9999999999.99', 1),
    ],
    null,
  ],
  ['empty order', [], null],
  ['missing items', undefined, null],
  ['null items', null, null],
  ['invalid items container', {}, null],
  ['sparse items', new Array(2), null],
];

for (const [name, input, expected] of orderCases) {
  test(`order total: ${name}`, () => {
    expect(orderItemsTotalCents(input)).toBe(expected);
  });
}

const summaryCases: Array<[string, unknown, number | null]> = [
  ['three orders', [274949, 136900, 39950], 451799],
  ['one cent plus two cents', [1, 2], 3],
  ['zero value order', [100, 0, 200], 300],
  ['no filtered orders', [], 0],
  ['unknown order total', [10000, null], null],
  ['undefined order total', [10000, undefined], null],
  ['negative order total', [10000, -1], null],
  ['fractional cents', [10000, 0.5], null],
  ['string cents', [10000, '200'], null],
  ['infinite total', [Infinity], null],
  ['maximum safe sum', [Number.MAX_SAFE_INTEGER - 1, 1], Number.MAX_SAFE_INTEGER],
  ['unsafe sum', [Number.MAX_SAFE_INTEGER, 1], null],
  ['invalid summary container', null, null],
  ['sparse totals', new Array(2), null],
];

for (const [name, input, expected] of summaryCases) {
  test(`orders summary: ${name}`, () => {
    expect(sumOrderTotalsCents(input)).toBe(expected);
  });
}
