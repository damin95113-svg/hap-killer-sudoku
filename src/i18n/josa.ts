// Korean particle (조사) helper.
function hasBatchim(word: string): boolean {
  const ch = word.trim().slice(-1);
  if (!ch) return false;
  if (/[0-9]/.test(ch)) return '013678'.includes(ch);
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  return false;
}
/** josa('3행', '이/가') -> '3행이' */
export function josa(word: string | number, pair: string): string {
  const w = String(word);
  const [a, b] = pair.split('/');
  return w + (hasBatchim(w) ? a : b ?? a);
}
