const PLAIN_DECIMAL = /^(\d+)(?:\.(\d{1,2}))?$/;
const PAISE_PER_RUPEE = 100n;

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Money arrives as an exact decimal string; Intl formats a string without turning it into a float. */
export function formatRupees(amount: string): string {
  return rupees.format(amount as `${number}`);
}

function toPaise(amount: string): bigint {
  const match = PLAIN_DECIMAL.exec(amount);
  if (!match) throw new Error(`Not a plain decimal amount: "${amount}"`);
  const [, whole = '0', fraction = ''] = match;
  return BigInt(whole) * PAISE_PER_RUPEE + BigInt(fraction.padEnd(2, '0'));
}

function fromPaise(paise: bigint): string {
  const fraction = (paise % PAISE_PER_RUPEE).toString().padStart(2, '0');
  return `${paise / PAISE_PER_RUPEE}.${fraction}`;
}

/** Exact unitPrice x quantity using whole paise in a BigInt: no float ever touches the money. */
export function multiplyPrice(unitPrice: string, quantity: number): string {
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error(`Quantity must be a whole number of 0 or more, got ${quantity}`);
  }
  return fromPaise(toPaise(unitPrice) * BigInt(quantity));
}

/** Exact comparison of two decimal strings (never through floats). */
export function compareAmounts(a: string, b: string): -1 | 0 | 1 {
  const [left, right] = [toPaise(a), toPaise(b)];
  if (left === right) return 0;
  return left > right ? 1 : -1;
}
