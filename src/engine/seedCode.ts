// Shareable puzzle codes: version + level + 40-bit seed (Crockford base32) + check char.
// e.g. "A3-7Q4M-9XTZ-K". The version letter pins the generator+grader; bump it only when output changes.
// Kept free of generator imports so the UI can parse codes without loading the generator.
export const GEN_VERSION = 'A';
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export interface SeedCode { version: string; level: number; seed: number }

function checkChar(body: string) {
  let s = 0;
  for (let i = 0; i < body.length; i++) s = (s * 7 + B32.indexOf(body[i]) + i) % 32;
  return B32[s];
}

export function encodeSeed(level: number, seed: number): string {
  let x = seed, out = '';
  for (let i = 0; i < 8; i++) { out = B32[x % 32] + out; x = Math.floor(x / 32); }
  const body = GEN_VERSION + level + out;
  return body + checkChar(body);
}
export const formatCode = (code: string) => `${code.slice(0, 2)}-${code.slice(2, 6)}-${code.slice(6, 10)}-${code.slice(10)}`;

export function parseCode(input: string): SeedCode | null {
  const c = input.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
  if (c.length !== 11) return null;
  const body = c.slice(0, 10);
  if (checkChar(body) !== c[10]) return null;
  const version = c[0], level = Number(c[1]);
  if (version !== GEN_VERSION || !(level >= 1 && level <= 5)) return null;
  let seed = 0;
  for (const ch of body.slice(2)) {
    const v = B32.indexOf(ch);
    if (v < 0) return null;
    seed = seed * 32 + v;
  }
  return { version, level, seed };
}

export function randomSeed(): number {
  const a = new Uint32Array(2);
  try { crypto.getRandomValues(a); } catch { a[0] = (Math.random() * 2 ** 32) >>> 0; a[1] = (Math.random() * 2 ** 32) >>> 0; }
  return (a[0] & 0xff) * 2 ** 32 + a[1];
}

