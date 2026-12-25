// Tidies names and catches keyboard mashing. Real names vary a lot, so when in doubt these let text through.

const KEY_RUNS = ["asdfghjkl", "zxcvbnm"].flatMap((row) => runs(row, 4)).concat(runs("qwertyuiop", 5));

function runs(row: string, size: number): string[] {
  const back = [...row].reverse().join("");
  return [row, back].flatMap((r) => Array.from({ length: r.length - size + 1 }, (_, i) => r.slice(i, i + size)));
}

/** True for words such as "asdfgh", "xkcdfgh" or "aaaa". */
export function isMash(word: string): boolean {
  const w = word.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}]/gu, "");
  if (/(\p{L})\1\1/u.test(w) && !/^i+$/.test(w)) return true;
  if (!/^[a-z]+$/.test(w)) return false; // Other alphabets follow other rules.
  return KEY_RUNS.some((run) => w.includes(run)) || /[^aeiouy]{7}/.test(w) || (w.length > 5 && !/[aeiouy]/.test(w));
}

const words = (text: string) => text.split(/[\s/&,]+/).filter((w) => /\p{L}/u.test(w));

export function looksLikeName(text: string): boolean {
  return /^[\p{L}\p{M}][\p{L}\p{M}\s.'’,-]*$/u.test(text) && (text.match(/\p{L}/gu)?.length ?? 0) >= 2
    && !words(text).some((w) => isMash(w) || (/^[a-z]{4,}$/i.test(w) && !/[aeiouy]/i.test(w)));
}

/** For job titles, workplaces and answers. Longer text can hold the odd strange word. */
export function looksLikeText(text: string): boolean {
  const all = words(text);
  return all.length > 0 && all.filter(isMash).length <= (all.length < 5 ? 0 : all.length * 0.3);
}

const capital = (word: string) => word.replace(/\p{L}/u, (c) => c.toUpperCase());
const oneCase = (text: string) => text === text.toLowerCase() || (text === text.toUpperCase() && text.length > 3);
const clean = (text: string) => text.normalize("NFC").replace(/\s+/g, " ").trim();

/** "mary-jane o'neil" becomes "Mary-Jane O'Neil". Names already in mixed case are left alone. */
export function tidyName(text: string): string {
  const name = clean(text);
  if (!oneCase(name)) return name;
  return name.toLowerCase().replace(/[\p{L}\p{M}]+/gu, (word, at: number, all: string) => {
    if (/^i{2,3}$/.test(word)) return word.toUpperCase();
    if (/['’]/.test(all[at - 1] ?? "") && word.length === 1) return word; // The s in "Tess's".
    return capital(word).replace(/^Mc(\p{L})(?=\p{L}{2})/u, (_, c) => `Mc${c.toUpperCase()}`);
  });
}

/** "corner cafe" becomes "Corner Cafe". */
export function tidyPlace(text: string): string {
  const place = clean(text);
  if (place !== place.toLowerCase()) return place;
  return place.split(" ").map((w, i) => (i > 0 && /^(of|the|and|for|in|at|on)$/.test(w) ? w : capital(w))).join(" ");
}

/** "junior developer" becomes "Junior developer". */
export const tidyRole = (text: string) => (/^\p{Ll}+(\s|$)/u.test(clean(text)) ? capital(clean(text)) : clean(text));
