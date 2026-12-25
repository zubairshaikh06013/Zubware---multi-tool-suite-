/** Each nonempty line is one entry; equal-probability index via rejection sampling. */
export const parseNameEntries = (text: string) => text.split(/\r\n|\r|\n/).map(x=>x.trim()).filter(Boolean);
export const removeExactDuplicateEntries = (entries: string[]) => [...new Set(entries)];
export function uniformIndex(length: number, next = () => crypto.getRandomValues(new Uint32Array(1))[0]): number {
  if (!Number.isInteger(length) || length < 1 || length > 0x100000000) throw new RangeError('Invalid entry count');
  const bound = Math.floor(0x100000000 / length) * length;
  let value: number;
  do { value = next(); } while (value >= bound);
  return value % length;
}
export const removeEntryAt = (entries: string[], index: number) => entries.filter((_, i)=>i!==index);
export function wheelTargetAngle(start: number, index: number, count: number, rotations = 6): number {
  const tau = Math.PI * 2;
  const desired = (-((index + .5) * tau / count) + 3 * Math.PI / 2 + tau) % tau;
  return start + rotations*tau + ((desired - (start%tau) + tau) % tau);
}
export function wheelIndexAtPointer(angle: number, count: number): number {
  const tau = Math.PI * 2;
  return Math.floor(((3*Math.PI/2 - angle % tau + tau) % tau) / (tau/count)) % count;
}
