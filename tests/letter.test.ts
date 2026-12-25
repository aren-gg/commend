import { describe, expect, it } from "vitest";
import { draftToText, draftVerbatim, noteSources, sentences, unsupportedDetails } from "@/lib/letter";

const answers = { relationship: "I supervised Priya for 3.5 months at the library", moment: "She rebuilt our booking form. Complaints dropped by half." };

describe("letter", () => {
  it("keeps decimals in one sentence", () => {
    expect(sentences("It took 3.5 days. Then it shipped.")).toEqual(["It took 3.5 days.", "Then it shipped."]);
  });
  it("uses the referee's exact words when AI is unavailable", () => {
    expect(draftToText(draftVerbatim(answers))).toBe(`${answers.relationship}.\n\n${answers.moment}`);
  });
  it("tidies capitals in hurried answers", () => {
    expect(draftToText(draftVerbatim({ work: "i ran it. she helped" }))).toBe("I ran it. She helped.");
  });
  it("traces untouched sentences and not edited ones", () => {
    const draft = draftVerbatim(answers);
    const letter = draftToText(draft).replace("dropped by half", "stopped");
    expect(noteSources(letter, draft).flat().map((s) => s.source)).toEqual(["relationship", "moment", null]);
  });
  it("traces a draft item that contains two sentences", () => {
    const draft = [{ text: "She was careful. She was quick.", source: "work" as const, paragraph: 0 }];
    expect(noteSources("She was careful. She was quick.", draft)[0]).toEqual([{ text: "She was careful. She was quick.", source: "work" }]);
  });
  it("flags names and numbers the referee never gave", () => {
    const known = [...Object.values(answers), "Priya Shah"];
    expect(unsupportedDetails("Priya's form cut complaints by 40% at Google.", known)).toEqual(["40%", "Google"]);
    expect(unsupportedDetails(draftToText(draftVerbatim(answers)), known)).toEqual([]);
  });
});
