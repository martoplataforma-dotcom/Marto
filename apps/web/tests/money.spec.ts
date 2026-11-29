import { expect, test } from '@playwright/test';
import { parseOrderPriceCents } from '../src/lib/money';

const decimalCases: Array<[string, unknown, number | null]> = [
  ['integer string', '100', 10000],
  ['two decimal places', '299.90', 29990],
  ['one decimal place', '299.9', 29990],
  ['decimal without grouping', '1499.90', 149990],
  ['single cent', '0.01', 1],
  ['zero string', '0', 0],
  ['zero number', 0, 0],
  ['numeric input', 299.90, 29990],
  ['outer whitespace', ' 299.90 ', 29990],
  ['maximum supported price', '9999999999.99', 999999999999],
  ['above database limit', '10000000000.00', null],
  ['excess decimal places', '299.999', null],
  ['ambiguous decimal', '1.500', null],
  ['brazilian decimal rejected', '299,90', null],
  ['grouped price rejected', '1.499,90', null],
  ['negative string rejected', '-100.00', null],
  ['negative number rejected', -100, null],
  ['empty string', '', null],
  ['whitespace only', '   ', null],
  ['null input', null, null],
  ['undefined input', undefined, null],
  ['invalid text', 'abc', null],
  ['NaN rejected', NaN, null],
  ['Infinity rejected', Infinity, null],
  ['boolean rejected', true, null],
  ['object rejected', {}, null],
  ['array rejected', [100], null],
  ['scientific notation string rejected', '1e3', null],
  ['hexadecimal rejected', '0x10', null],
  ['currency symbol rejected', 'R$ 100.00', null],
];

for (const [name, input, expected] of decimalCases) {
  test(`decimal: ${name}`, () => {
    expect(parseOrderPriceCents(input, 'decimal')).toBe(expected);
  });
}

const brazilianCases: Array<[string, unknown, number | null]> = [
  ['integer string', '100', 10000],
  ['two decimal places', '299,90', 29990],
  ['one decimal place', '299,9', 29990],
  ['grouped price', '1.499,90', 149990],
  ['multiple groups', '1.234.567,89', 123456789],
  ['grouped integer', '1.500', 150000],
  ['ungrouped price', '1499,90', 149990],
  ['single cent', '0,01', 1],
  ['zero', '0,00', 0],
  ['outer whitespace', ' 299,90 ', 29990],
  ['maximum supported price', '9.999.999.999,99', 999999999999],
  ['above database limit', '10.000.000.000,00', null],
  ['wrong decimal format', '299.90', null],
  ['wrong grouping', '12.34,56', null],
  ['mixed format', '1,499.90', null],
  ['excess decimal places', '10,999', null],
  ['negative price', '-100,00', null],
  ['empty string', '', null],
  ['null input', null, null],
  ['invalid text', 'abc', null],
  ['numeric input rejected', 299.90, null],
  ['currency symbol rejected', 'R$ 299,90', null],
];

for (const [name, input, expected] of brazilianCases) {
  test(`pt-BR: ${name}`, () => {
    expect(parseOrderPriceCents(input, 'pt-BR')).toBe(expected);
  });
}
