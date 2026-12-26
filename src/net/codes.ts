/** Room codes: 5 characters nobody can mishear or misread. No vowels, so no accidental words. No 0/O, 1/I/L or 5/S. */
export const CODE_ALPHABET = 'BCDFGHJKMNPQRTVWXYZ2346789';
export const CODE_LENGTH = 5;

export function makeCode(): string {
  const n = CODE_ALPHABET.length, limit = 256 - (256 % n);
  const b = new Uint8Array(1);
  let s = '';
  while (s.length < CODE_LENGTH) {
    crypto.getRandomValues(b);
    if (b[0]! < limit) s += CODE_ALPHABET[b[0]! % n];
  }
  return s;
}

/** Upper-cases and drops spaces, dashes and other punctuation. null if it cannot be a room code. */
export function normalizeCode(input: string): string | null {
  const s = String(input).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.length !== CODE_LENGTH) return null;
  for (const c of s) if (!CODE_ALPHABET.includes(c)) return null;
  return s;
}
