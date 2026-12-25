import { QUESTIONS, type QuestionId } from "./questions";
import type { Answers, DraftSentence } from "./types";

/** Splits text into sentences without breaking decimals such as 3.5. */
export function sentences(text: string): string[] {
  return text.trim().split(/(?<=[.!?]["'”’)]?)\s+(?=["'“‘(]?[A-Z0-9])/).map((s) => s.trim()).filter(Boolean);
}

/** A letter made of the referee's own answers, with only capitals and full stops tidied. Used when AI is off or unavailable. */
export function draftVerbatim(answers: Answers): DraftSentence[] {
  return QUESTIONS.filter((q) => answers[q.id]?.trim()).flatMap((q, paragraph) => {
    const text = answers[q.id]!.replace(/\s+/g, " ").trim();
    const capitals = text.replace(/(^|[.!?]\s+)(\p{Ll})/gu, (_, before, letter) => before + letter.toUpperCase()).replace(/\bi\b(?!\.)/g, "I");
    const finished = /[.!?]["'”’)]?$/.test(capitals) ? capitals : `${capitals}.`;
    return sentences(finished).map((s) => ({ text: s, source: q.id, paragraph }));
  });
}

export function draftToText(draft: DraftSentence[]): string {
  const paragraphs: string[][] = [];
  for (const s of draft) (paragraphs[s.paragraph] ??= []).push(s.text);
  return paragraphs.filter(Boolean).map((p) => p.join(" ")).join("\n\n");
}

export interface NotedSentence {
  text: string;
  source: QuestionId | null;
}

/** Matches the letter's sentences to the draft. Sentences the referee changed have no source. */
export function noteSources(letter: string, draft: DraftSentence[]): NotedSentence[][] {
  const sources = new Map(draft.map((s) => [s.text, s.source]));
  return letter.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((paragraph) => {
    const out: NotedSentence[] = [];
    let rest = paragraph;
    // Prefer whole draft sentences: a model may count two sentences as one.
    while (rest) {
      const known = draft.find((s) => s.text && rest.startsWith(s.text));
      const text = known?.text ?? sentences(rest)[0] ?? rest;
      out.push({ text, source: sources.get(text) ?? null });
      rest = rest.slice(text.length).trimStart();
    }
    return out;
  });
}

const COMMON = new Set("I I'm I've I'd I'll".split(" "));

/** Numbers and names in the letter that the referee never mentioned. A prompt to check, not proof of an error. */
export function unsupportedDetails(letter: string, known: string[]): string[] {
  const words = (text: string) => text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,%+#-]*/gu)?.map((w) => w.replace(/['’]s$|[.,'’-]+$/g, "")) ?? [];
  const source = new Set(known.flatMap(words).map((w) => w.toLowerCase()));
  const found = new Set<string>();
  for (const sentence of letter.split(/\n+/).flatMap(sentences)) {
    words(sentence).forEach((word, i) => {
      const isDetail = /\d/.test(word) || (i > 0 && /^\p{Lu}/u.test(word) && !COMMON.has(word.replace("’", "'")));
      if (isDetail && !source.has(word.toLowerCase())) found.add(word);
    });
  }
  return [...found];
}
