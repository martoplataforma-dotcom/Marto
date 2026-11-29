import { expect, test } from '@playwright/test';
import { formatOrderMoneyBRL } from '../src/lib/money';

const unavailable = '\u2014';

function brl(value: string): string {
  return 'R$\u00a0' + value;
}

const validCases: Array<[string, number, string]> = [
  ['zero', 0, brl('0,00')],
  ['negative zero', -0, brl('0,00')],
  ['single cent', 1, brl('0,01')],
  ['nine cents', 9, brl('0,09')],
  ['ten cents', 10, brl('0,10')],
  ['ninety-nine cents', 99, brl('0,99')],
  ['one real', 100, brl('1,00')],
  ['one real and one cent', 101, brl('1,01')],
  ['ordinary unit price', 29990, brl('299,90')],
  ['before thousands grouping', 99999, brl('999,99')],
  ['thousands grouping', 100000, brl('1.000,00')],
  ['grouped price', 149990, brl('1.499,90')],
  ['furniture order total', 274949, brl('2.749,49')],
  ['orders summary', 451799, brl('4.517,99')],
  ['millions grouping', 123456789, brl('1.234.567,89')],
  ['maximum unit price', 999999999999, brl('9.999.999.999,99')],
  ['maximum safe cents', Number.MAX_SAFE_INTEGER, brl('90.071.992.547.409,91')],
  ['one cent below maximum', Number.MAX_SAFE_INTEGER - 1, brl('90.071.992.547.409,90')],
  ['two cents below maximum', Number.MAX_SAFE_INTEGER - 2, brl('90.071.992.547.409,89')],
  ['whole amount near maximum', 9007199254740900, brl('90.071.992.547.409,00')],
];

for (const [name, input, expected] of validCases) {
  test(`money format: ${name}`, () => {
    expect(formatOrderMoneyBRL(input)).toBe(expected);
  });
}

const invalidCases: Array<[string, unknown]> = [
  ['null', null],
  ['undefined', undefined],
  ['NaN', NaN],
  ['positive Infinity', Infinity],
  ['negative Infinity', -Infinity],
  ['negative cents', -1],
  ['fractional cents', 1.5],
  ['unsafe integer', Number.MAX_SAFE_INTEGER + 1],
  ['numeric string', '29990'],
  ['decimal string', '299.90'],
  ['empty string', ''],
  ['boolean', true],
  ['object', {}],
  ['array', [29990]],
  ['BigInt', BigInt(29990)],
  ['Symbol', Symbol('money')],
];

for (const [name, input] of invalidCases) {
  test(`money format: rejects ${name}`, () => {
    expect(formatOrderMoneyBRL(input)).toBe(unavailable);
  });
}
