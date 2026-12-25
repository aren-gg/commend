export const QUESTIONS = [
  { id: "relationship", required: true, label: "How do you know {name}?", hint: "Your role, their role, and roughly how long you worked together." },
  { id: "work", required: true, label: "What did {name} work on with you?", hint: "One or two things they were responsible for." },
  { id: "moment", required: true, label: "Tell us about a time {name} did something well.", hint: "What happened, what they did, and what changed because of it." },
  { id: "growth", required: false, label: "What is {name} still getting better at?", hint: "An honest answer makes the rest more believable." },
  { id: "again", required: false, label: "Would you work with {name} again?", hint: "And what kind of work would you give them?" },
] as const;

export type QuestionId = (typeof QUESTIONS)[number]["id"];

export const isQuestionId = (value: string): value is QuestionId => QUESTIONS.some((q) => q.id === value);
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;
export const ask = (label: string, name: string) => label.replace("{name}", firstName(name));
