import type { QuestionId } from "./questions";

// The chat that fills in the forms. Shared by the server and the browser.

export interface ChatMessage {
  from: "person" | "helper";
  text: string;
}

export const MAX_MESSAGE = 1000;
export const MAX_MESSAGES = 24;

export const STUDENT_FIELDS = ["candidateName", "targetRole", "refereeName", "refereeEmail", "highlight"] as const;
export const REFEREE_FIELDS = ["relationship", "work", "moment", "growth", "again", "refereeTitle", "refereeOrg"] as const satisfies readonly (QuestionId | "refereeTitle" | "refereeOrg")[];

export type StudentFields = Record<(typeof STUDENT_FIELDS)[number], string>;
export type RefereeFields = Record<(typeof REFEREE_FIELDS)[number], string>;

export const NO_STUDENT_FIELDS: StudentFields = { candidateName: "", targetRole: "", refereeName: "", refereeEmail: "", highlight: "" };
export const NO_REFEREE_FIELDS: RefereeFields = { relationship: "", work: "", moment: "", growth: "", again: "", refereeTitle: "", refereeOrg: "" };

const OPTIONAL = new Set(["highlight", "growth", "again"]);
export const missing = (fields: Record<string, string>) => Object.keys(fields).filter((key) => !OPTIONAL.has(key) && !fields[key]);

const plain = (text: string) => text.normalize("NFKC").toLowerCase().replace(/[’‘]/g, "'");
const wordsIn = (text: string) => plain(text).match(/[\p{L}\p{N}][\p{L}\p{N}']*/gu) ?? [];

/**
 * Keeps a value only if the person really said it, so the AI can't slip in its own facts.
 * Short details must match word for word. Longer answers can have their grammar fixed.
 */
export function wasSaid(key: string, value: string, said: string): boolean {
  if (key === "refereeEmail") return plain(said).includes(plain(value));
  const known = new Set(wordsIn(said));
  const used = wordsIn(value);
  if (!used.length) return false;
  const isLong = ["highlight", "relationship", "work", "moment", "growth", "again"].includes(key);
  if (!isLong) return used.every((w) => known.has(w));
  if (used.some((w) => /\d/.test(w) && !known.has(w))) return false;
  const content = used.filter((w) => w.length > 3);
  const near = (w: string) => known.has(w) || [...known].some((k) => k.length > 3 && k.slice(0, 4) === w.slice(0, 4));
  return content.filter(near).length >= content.length * 0.65;
}
