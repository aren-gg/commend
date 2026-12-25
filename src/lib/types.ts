import type { QuestionId } from "./questions";

export type Status = "invited" | "drafted" | "approved" | "declined" | "withdrawn";
export type Answers = Partial<Record<QuestionId, string>>;

/** One sentence of the drafted letter and the referee's answer it came from. */
export interface DraftSentence {
  text: string;
  source: QuestionId;
  /** Zero-based paragraph number. */
  paragraph: number;
}

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export interface AnswerInput {
  refereeTitle: string;
  refereeOrg: string;
  answers: Answers;
}

export interface ApproveInput {
  letter: string;
  includeRecordings: boolean;
  contactOk: boolean;
  confirmed: boolean;
}

/** What the referee's page needs. */
export interface RefereeView {
  status: Status;
  candidateName: string;
  targetRole: string;
  highlight: string;
  refereeName: string;
  refereeTitle: string;
  refereeOrg: string;
  answers: Answers;
  draft: DraftSentence[];
  draftedBy: "ai" | "verbatim" | null;
  letter: string;
  recordings: Partial<Record<QuestionId, string>>;
}

/** What an employer sees. */
export interface LetterView {
  candidateName: string;
  targetRole: string;
  refereeName: string;
  refereeTitle: string;
  refereeOrg: string;
  letter: string;
  approvedAt: string;
  draftedBy: "ai" | "verbatim" | null;
  delivery: "email" | "link";
  refereeEmailDomain: string;
  refereeEmail: string | null;
  recordings: { question: string; url: string }[];
}
