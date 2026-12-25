import type { Answers, DraftSentence } from "./types";

// Fictional people used in the home page example and the demo.
export const SAMPLE = {
  candidateName: "Amara Osei",
  targetRole: "Junior product designer",
  highlight: "The booking form project from last summer.",
  refereeName: "Ruth Calloway",
  refereeTitle: "Branch manager",
  refereeOrg: "Fernhill Library",
};

export const SAMPLE_ANSWERS: Answers = {
  relationship: "I ran the branch and Amara was our summer assistant, June to August. She reported to me.",
  moment: "People kept double booking the study rooms. She sat with six of them, watched where they got stuck and redid the booking form on paper first. Double bookings stopped.",
  again: "Yes, tomorrow. I'd give her anything the public has to use.",
};

/** When the home page example was signed. */
export const SAMPLE_SIGNED = "2026-09-04T12:00:00Z";

const s = (paragraph: number, source: DraftSentence["source"], text: string): DraftSentence => ({ paragraph, source, text });
export const SAMPLE_DRAFT: DraftSentence[] = [
  s(0, "relationship", "I managed Amara from June to August, when she was our summer assistant."),
  s(1, "moment", "People kept double booking the study rooms, so she sat with six of them and watched where they got stuck."),
  s(1, "moment", "She redid the booking form on paper first, and the double bookings stopped."),
  s(2, "again", "I would work with her again tomorrow, on anything the public has to use."),
];
