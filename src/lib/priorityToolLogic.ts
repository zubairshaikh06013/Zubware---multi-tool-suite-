export type LetterCase = 'upper' | 'lower' | 'mixed';
export type LetterFilter = 'all' | 'vowels' | 'consonants';
export const ALPHABETS: Record<LetterFilter, string> = {
  all: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', vowels: 'AEIOU', consonants: 'BCDFGHJKLMNPQRSTVWXYZ',
};
export function randomLetters(filter: LetterFilter, casing: LetterCase, quantity: number, duplicates: boolean, rng = Math.random): string[] {
  const pool = [...ALPHABETS[filter]];
  const length = Math.min(Math.max(1, Math.trunc(Number.isFinite(quantity) ? quantity : 1)), duplicates ? 100 : pool.length);
  return Array.from({length}, () => {
    const idx = Math.floor(rng() * pool.length);
    const char = duplicates ? pool[idx] : pool.splice(idx, 1)[0];
    return casing === 'lower' || (casing === 'mixed' && rng() < .5) ? char.toLowerCase() : char;
  });
}
export type ReverseMode = 'char' | 'word' | 'line';
export const graphemeReverse = (s: string) => {
  const units = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter(undefined, {granularity:'grapheme'}).segment(s), x => x.segment)
    : Array.from(s);
  return units.reverse().join('');
};
export function reverseText(text: string, mode: ReverseMode, preserve: boolean): string {
  // Keep original newline delimiters (CRLF, LF or CR) intact.
  const lines = text.split(/(\r\n|\n|\r)/);
  if (mode === 'line') {
    const reversed = lines.filter((_, i) => i % 2 === 0).reverse();
    return lines.map((part, i) => i % 2 ? part : reversed[i / 2]).join('');
  }
  const reverse = mode === 'char' ? graphemeReverse : (s: string) => s.split(/(\s+)/).reverse().join('');
  return preserve ? lines.map((part, i) => i % 2 ? part : reverse(part)).join('') : reverse(text);
}
export function quoteEstimate(amount: number, rate: number, feePercent: number, fixedFee: number) {
  if (![amount, rate, feePercent, fixedFee].every(Number.isFinite) || amount < 0 || rate <= 0 || feePercent < 0 || feePercent > 100 || fixedFee < 0) return null;
  // Source-currency fee deducted before conversion. No assumption about a provider's actual fee method.
  const percentFee = amount * feePercent / 100;
  const fee = percentFee + fixedFee;
  return { fee, converted: Math.max(0, amount - fee) * rate, beforeFees: amount * rate, exceedsAmount: fee > amount };
}
