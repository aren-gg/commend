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

const LONG = new Set(["highlight", "relationship", "work", "moment", "growth", "again"]);

/** How much of the value's wording the person used, from 0 to 1. */
function overlap(value: string, said: string): number {
  const known = wordsIn(said);
  const content = wordsIn(value).filter((w) => w.length > 3);
  const near = (w: string) => known.some((k) => k === w || (k.length > 3 && k.slice(0, 4) === w.slice(0, 4)));
  return content.length ? content.filter(near).length / content.length : 1;
}

/**
 * True only if the person really said it, so the AI can't slip in its own facts.
 * Short details must match word for word. Longer answers can have their grammar fixed.
 */
export function wasSaid(key: string, value: string, said: string): boolean {
  if (key === "refereeEmail") return plain(said).includes(plain(value));
  const known = new Set(wordsIn(said));
  const used = wordsIn(value);
  if (!used.length) return false;
  if (!LONG.has(key)) return used.every((w) => known.has(w));
  return !used.some((w) => /\d/.test(w) && !known.has(w)) && overlap(value, said) >= 0.65;
}

/** The AI's value if the person said it. If it strayed too far, the message it came from. Otherwise nothing. */
export function ownWords(key: string, value: string, messages: string[]): string {
  if (!value || wasSaid(key, value, messages.join("\n"))) return value;
  if (!LONG.has(key)) return "";
  const [best] = messages.map((text) => ({ text, score: overlap(value, text) })).sort((a, b) => b.score - a.score);
  return best && best.score >= 0.35 ? best.text : "";
}

const QUESTIONS: Record<string, string> = {
  candidateName: "What's your name?",
  targetRole: "What job are you going for?",
  refereeName: "Who do you want to ask?",
  refereeEmail: "What's their email address?",
  relationship: "How do you know {name}, and for how long?",
  work: "What did {name} do there?",
  moment: "Can you remember a time {name} did something well?",
  refereeTitle: "What was your job title?",
  refereeOrg: "Where did you work together?",
};

/** Makes sure the reply asks for something while anything is missing, even if the AI thinks it's finished. */
export function keepAsking(reply: string, fields: Record<string, string>, name = ""): string {
  const text = reply.trim().replace(/\s+[–—]\s+/g, ", ");
  const [next] = missing(fields);
  if (!next || text.includes("?")) return text;
  const question = QUESTIONS[next].replace("{name}", name);
  return /\b(enough|everything|all set|all i need|button|below|draft|ready)\b/i.test(text) ? `Nearly there. ${question}` : `${text} ${question}`;
}
