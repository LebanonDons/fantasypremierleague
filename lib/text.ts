/**
 * Fantrax names sometimes arrive double-encoded ("GalÃ¡cticos" instead of "Galácticos").
 * This reverses that: map each character back to its Windows-1252 byte, then decode the bytes as UTF-8.
 * Text that is already fine is returned unchanged.
 */
const cp1252 = new TextDecoder("windows-1252");
const REVERSE = new Map<string, number>();
for (let b = 0; b < 256; b++) {
  const ch = cp1252.decode(new Uint8Array([b]));
  if (!REVERSE.has(ch)) REVERSE.set(ch, b);
}

export function fixText(s: string): string {
  if (!/[ÃÂ]/.test(s)) return s;
  const bytes: number[] = [];
  for (const ch of s) {
    const b = REVERSE.get(ch);
    if (b === undefined) return s;
    bytes.push(b);
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes));
  } catch {
    return s;
  }
}

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ø/gi, "o")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
