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
  work: "Front desk mostly, then the room booking form because nobody else wanted it.",
  moment: "People kept double booking the study rooms. She sat with six of them, watched where they got stuck and redid the form on paper first. Double bookings stopped.",
  growth: "She waits too long to ask for help. Got better by August.",
  again: "Yes, tomorrow. I'd give her anything the public has to use.",
};

const s = (paragraph: number, source: DraftSentence["source"], text: string): DraftSentence => ({ paragraph, source, text });
export const SAMPLE_DRAFT: DraftSentence[] = [
  s(0, "relationship", "I managed Amara from June to August, when she was our summer assistant."),
  s(0, "work", "She worked mostly on the front desk, then took on the room booking form that nobody else wanted."),
  s(1, "moment", "People kept double booking the study rooms, so she sat with six of them and watched where they got stuck."),
  s(1, "moment", "She redid the form on paper first, and the double bookings stopped."),
  s(2, "growth", "She can wait too long to ask for help, though she was better at it by August."),
  s(2, "again", "I would work with her again tomorrow, on anything the public has to use."),
];
