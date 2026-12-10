import { compareAmounts, formatRupees, multiplyPrice } from '@/lib/money';

describe('formatRupees', () => {
  it('formats a decimal string as rupees with two places', () => {
    expect(formatRupees('49.99')).toBe('₹49.99');
  });

  it('pads whole and one-decimal amounts to two places', () => {
    expect(formatRupees('1500')).toBe('₹1,500.00');
    expect(formatRupees('0.5')).toBe('₹0.50');
  });

  it('groups digits the Indian way (lakh and crore)', () => {
    expect(formatRupees('1234567.5')).toBe('₹12,34,567.50');
    expect(formatRupees('99999999.99')).toBe('₹9,99,99,999.99');
  });
});

describe('multiplyPrice', () => {
  it('multiplies a decimal price by a ticket count', () => {
    expect(multiplyPrice('49.99', 3)).toBe('149.97');
  });

  it('is exact where floating point is not', () => {
    // 0.07 * 100 is 7.000000000000001 as a float.
    expect(multiplyPrice('0.07', 100)).toBe('7.00');
    expect(multiplyPrice('0.1', 3)).toBe('0.30');
  });

  it('returns two places for whole prices and zero tickets', () => {
    expect(multiplyPrice('10', 3)).toBe('30.00');
    expect(multiplyPrice('49.99', 0)).toBe('0.00');
  });

  it('stays exact at the backend limits', () => {
    // 99,999,999.99 x 2,147,483,647 needs more than 53 bits.
    expect(multiplyPrice('99999999.99', 2147483647)).toBe('214748364678525163.53');
  });

  it('rejects amounts that are not plain decimals', () => {
    expect(() => multiplyPrice('abc', 2)).toThrow();
    expect(() => multiplyPrice('1e3', 2)).toThrow();
    expect(() => multiplyPrice('-5', 2)).toThrow();
  });

  it('rejects counts that are not whole non-negative numbers', () => {
    expect(() => multiplyPrice('10', 1.5)).toThrow();
    expect(() => multiplyPrice('10', -1)).toThrow();
  });
});

describe('compareAmounts', () => {
  it('orders decimal strings exactly', () => {
    expect(compareAmounts('10', '9.99')).toBe(1);
    expect(compareAmounts('1', '2')).toBe(-1);
    expect(compareAmounts('99999999.99', '99999999.98')).toBe(1);
  });

  it('treats the same amount written differently as equal', () => {
    expect(compareAmounts('0.1', '0.10')).toBe(0);
    expect(compareAmounts('5', '5.00')).toBe(0);
  });

  it('rejects amounts that are not plain decimals', () => {
    expect(() => compareAmounts('abc', '1')).toThrow();
  });
});
