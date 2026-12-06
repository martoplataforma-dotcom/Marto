import { Prisma } from '@prisma/client';

import {
  parseOrderUnitPriceCents,
  orderItemsTotalCents,
  formatOrderCentsDecimal,
} from './order-money';

describe('Order money contract', () => {
  describe('parseOrderUnitPriceCents', () => {
    const valid: Array<[string, unknown, number]> = [
      ['integer string', '100', 10000],
      ['decimal string', '299.90', 29990],
      ['one decimal place', '299.9', 29990],
      ['one cent', '0.01', 1],
      ['zero', '0', 0],
      ['zero decimal', '0.00', 0],
      ['surrounding spaces', ' 299.90 ', 29990],
      ['leading zeros', '00012.34', 1234],
      ['Prisma Decimal', new Prisma.Decimal('299.90'), 29990],
      ['Prisma Decimal zero', new Prisma.Decimal('0'), 0],
      ['Prisma Decimal exact scale', new Prisma.Decimal('1.230'), 123],
      ['maximum unit price', '9999999999.99', 999999999999],
      [
        'maximum Prisma Decimal',
        new Prisma.Decimal('9999999999.99'),
        999999999999,
      ],
    ];

    for (const [name, raw, expected] of valid) {
      it(`accepts ${name}`, () => {
        expect(parseOrderUnitPriceCents(raw)).toBe(expected);
      });
    }

    const invalid: Array<[string, unknown]> = [
      ['null', null],
      ['undefined', undefined],
      ['empty string', ''],
      ['spaces', '   '],
      ['negative', '-1.00'],
      ['positive sign', '+1.00'],
      ['localized decimal', '299,90'],
      ['localized thousands', '1.299,90'],
      ['currency symbol', 'R$ 100.00'],
      ['three decimal places', '1.001'],
      ['trailing decimal point', '1.'],
      ['missing integer part', '.01'],
      ['scientific notation', '1e2'],
      ['hexadecimal', '0x10'],
      ['invalid text', 'abc'],
      ['raw number', 299.9],
      ['boolean', true],
      ['array', ['100']],
      ['plain object', {}],
      ['coercible object', { toString: () => '100.00' }],
      ['NaN string', 'NaN'],
      ['Infinity string', 'Infinity'],
      ['Decimal NaN', new Prisma.Decimal(NaN)],
      ['Decimal Infinity', new Prisma.Decimal(Infinity)],
      ['Decimal negative', new Prisma.Decimal('-0.01')],
      ['Decimal excessive scale', new Prisma.Decimal('1.001')],
      ['unit price overflow', '10000000000.00'],
      ['Decimal overflow', new Prisma.Decimal('10000000000')],
    ];

    for (const [name, raw] of invalid) {
      it(`rejects ${name}`, () => {
        expect(parseOrderUnitPriceCents(raw)).toBeNull();
      });
    }
  });

  describe('orderItemsTotalCents', () => {
    const valid: Array<[string, unknown, number]> = [
      ['single item', [{ quantity: 1, unitPrice: '299.90' }], 29990],
      ['four chairs', [{ quantity: 4, unitPrice: '299.90' }], 119960],
      [
        'six chairs',
        [{ quantity: 6, unitPrice: new Prisma.Decimal('299.90') }],
        179940,
      ],
      [
        'multiple products',
        [
          { quantity: 1, unitPrice: '4999.00' },
          { quantity: 2, unitPrice: '399.50' },
        ],
        579800,
      ],
      ['cent multiplication', [{ quantity: 3, unitPrice: '0.01' }], 3],
      [
        'exact decimal sum',
        [
          { quantity: 1, unitPrice: '0.10' },
          { quantity: 1, unitPrice: '0.20' },
        ],
        30,
      ],
      ['legitimate zero price', [{ quantity: 3, unitPrice: '0' }], 0],
      [
        'zero price together with paid item',
        [
          { quantity: 1, unitPrice: '100.00' },
          { quantity: 1, unitPrice: '0' },
        ],
        10000,
      ],
      [
        'repeated lines remain distinct',
        [
          { quantity: 1, unitPrice: '10.00' },
          { quantity: 1, unitPrice: '10.00' },
        ],
        2000,
      ],
      [
        'maximum database quantity',
        [{ quantity: 2147483647, unitPrice: '0.01' }],
        2147483647,
      ],
      [
        'order total is independent of payment Int limit',
        [{ quantity: 2147483647, unitPrice: '0.02' }],
        4294967294,
      ],
      [
        'maximum safe total',
        [
          { quantity: 9007, unitPrice: '9999999999.99' },
          { quantity: 1, unitPrice: '1992547499.98' },
        ],
        Number.MAX_SAFE_INTEGER,
      ],
    ];

    for (const [name, items, expected] of valid) {
      it(`calculates ${name}`, () => {
        expect(orderItemsTotalCents(items)).toBe(expected);
      });
    }

    const invalid: Array<[string, unknown]> = [
      ['missing items', undefined],
      ['null items', null],
      ['empty order', []],
      ['invalid collection', {}],
      ['null item', [null]],
      ['sparse collection', new Array(1)],
      ['missing quantity', [{ unitPrice: '100' }]],
      ['missing price', [{ quantity: 1 }]],
      ['zero quantity', [{ quantity: 0, unitPrice: '100' }]],
      ['negative quantity', [{ quantity: -1, unitPrice: '100' }]],
      ['fractional quantity', [{ quantity: 1.5, unitPrice: '100' }]],
      ['string quantity', [{ quantity: '1', unitPrice: '100' }]],
      ['boolean quantity', [{ quantity: true, unitPrice: '100' }]],
      ['NaN quantity', [{ quantity: NaN, unitPrice: '100' }]],
      ['infinite quantity', [{ quantity: Infinity, unitPrice: '100' }]],
      [
        'database quantity overflow',
        [{ quantity: 2147483648, unitPrice: '0.01' }],
      ],
      [
        'partial invalid price',
        [
          { quantity: 1, unitPrice: '100' },
          { quantity: 1, unitPrice: null },
        ],
      ],
      [
        'partial invalid quantity',
        [
          { quantity: 1, unitPrice: '100' },
          { quantity: -1, unitPrice: '10' },
        ],
      ],
      [
        'partial negative price',
        [
          { quantity: 1, unitPrice: '100' },
          { quantity: 1, unitPrice: '-5' },
        ],
      ],
      ['alternative fields only', [{ qty: 1, priceCents: 10000 }]],
      [
        'line multiplication overflow',
        [{ quantity: 2147483647, unitPrice: '9999999999.99' }],
      ],
      [
        'accumulated total overflow',
        [
          { quantity: 9007, unitPrice: '9999999999.99' },
          { quantity: 1, unitPrice: '1992547499.99' },
        ],
      ],
    ];

    for (const [name, items] of invalid) {
      it(`rejects ${name}`, () => {
        expect(orderItemsTotalCents(items)).toBeNull();
      });
    }

    it('does not mutate the original items', () => {
      const items = Object.freeze([
        Object.freeze({ quantity: 3, unitPrice: '299.90' }),
      ]);

      expect(orderItemsTotalCents(items)).toBe(89970);
      expect(items[0].unitPrice).toBe('299.90');
      expect(items[0].quantity).toBe(3);
    });

    it('preserves the canonical fields over alternatives', () => {
      expect(
        orderItemsTotalCents([
          {
            quantity: 2,
            unitPrice: '10.50',
            qty: 99,
            priceCents: 999999,
          },
        ]),
      ).toBe(2100);
    });

    it('is independent of item ordering', () => {
      const items = [
        { quantity: 3, unitPrice: '299.90' },
        { quantity: 2, unitPrice: '399.50' },
        { quantity: 1, unitPrice: '0.01' },
      ];

      expect(orderItemsTotalCents(items)).toBe(169871);
      expect(orderItemsTotalCents([...items].reverse())).toBe(169871);
    });
  });

  describe('formatOrderCentsDecimal', () => {
    const valid: Array<[number, string]> = [
      [0, '0.00'],
      [1, '0.01'],
      [9, '0.09'],
      [10, '0.10'],
      [99, '0.99'],
      [100, '1.00'],
      [101, '1.01'],
      [29990, '299.90'],
      [499900, '4999.00'],
      [2147483647, '21474836.47'],
      [99999999999999, '999999999999.99'],
      [Number.MAX_SAFE_INTEGER, '90071992547409.91'],
    ];

    for (const [cents, expected] of valid) {
      it(`formats ${cents} exactly`, () => {
        expect(formatOrderCentsDecimal(cents)).toBe(expected);
      });
    }

    const invalid: Array<[string, unknown]> = [
      ['null', null],
      ['undefined', undefined],
      ['string', '100'],
      ['negative', -1],
      ['fractional', 1.5],
      ['NaN', NaN],
      ['Infinity', Infinity],
      ['unsafe integer', Number.MAX_SAFE_INTEGER + 1],
      ['boolean', true],
      ['object', {}],
    ];

    for (const [name, raw] of invalid) {
      it(`rejects ${name}`, () => {
        expect(formatOrderCentsDecimal(raw)).toBeNull();
      });
    }

    it('composes calculation and decimal serialization', () => {
      const total = orderItemsTotalCents([
        { quantity: 3, unitPrice: new Prisma.Decimal('299.90') },
      ]);

      expect(formatOrderCentsDecimal(total)).toBe('899.70');
    });
  });
});
