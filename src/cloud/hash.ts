// Solution hash sent with a ranked submission: sha256 of the 81 solution digits, hex.
// The server compares it with known bank/daily solutions, and across players for endless codes.
export async function solutionHash(solution: number[] | string): Promise<string> {
  const text = typeof solution === 'string' ? solution : solution.join('');
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Same hash for Node scripts (pass node:crypto's createHash). */
export function solutionHashSync(digits: string, createHash: (alg: string) => { update(s: string): { digest(enc: 'hex'): string } }): string {
  return createHash('sha256').update(digits).digest('hex');
}
