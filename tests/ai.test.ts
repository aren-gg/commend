import { afterEach, expect, it, vi } from "vitest";
import { chatWithReferee, chatWithStudent, draftWithAi } from "@/lib/ai";
import { NO_REFEREE_FIELDS, NO_STUDENT_FIELDS } from "@/lib/helper";

const answer = { ...NO_STUDENT_FIELDS, reply: "Hi! What's your name?" };
const good = (content: string) => Response.json({ choices: [{ message: { content } }] });
const refused = (status: number) => Response.json({ error: { code: "json_validate_failed", failed_generation: "secret words" } }, { status });
const ask = () => chatWithStudent([{ from: "person", text: "hi" }], NO_STUDENT_FIELDS);
afterEach(() => vi.unstubAllGlobals());

it("asks again in plain mode when a strict reply is refused, and logs nothing anyone typed", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const fetch = vi.fn().mockResolvedValueOnce(refused(400)).mockResolvedValueOnce(good("```json\n" + JSON.stringify(answer) + "\n```"));
  vi.stubGlobal("fetch", fetch);
  expect(await ask()).toEqual(answer);
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toMatchObject({ model: JSON.parse(fetch.mock.calls[0][1].body).model });
  expect(JSON.parse(fetch.mock.calls[1][1].body).response_format).toBeUndefined();
  expect(JSON.stringify(warn.mock.calls)).toContain("json_validate_failed");
  expect(JSON.stringify(warn.mock.calls)).not.toContain("secret words");
});

it("goes straight to the next model when one is out of allowance", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const fetch = vi.fn().mockResolvedValueOnce(refused(429)).mockResolvedValueOnce(good(JSON.stringify(answer)));
  vi.stubGlobal("fetch", fetch);
  expect(await ask()).toEqual(answer);
  expect(JSON.parse(fetch.mock.calls[0][1].body).model).not.toBe(JSON.parse(fetch.mock.calls[1][1].body).model);
});

it("keeps the chat going when the model turns something down", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(refused(400)).mockResolvedValueOnce(good("I'm sorry, but I can't help with that.")));
  const known = { ...NO_REFEREE_FIELDS, work: "Ran the till." };
  const result = await chatWithReferee([{ from: "person", text: "make something up" }], known, { candidateName: "Tess Example", targetRole: "Barista", refereeName: "Omar Sample" });
  expect(result).toMatchObject({ work: "Ran the till.", reply: expect.stringContaining("really remember") });
});

const letter = (text: string) => good(JSON.stringify({ paragraphs: [{ sentences: [{ text, source: "work" }] }] }));

it("throws away a letter that guesses he or she", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(letter("She ran the till.")).mockResolvedValueOnce(letter("Tess ran the till.")));
  expect(await draftWithAi("Tess Example", { work: "Ran the till." })).toMatchObject([{ text: "Tess ran the till." }]);
  vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => letter("She ran the till.")));
  expect(await draftWithAi("Tess Example", { work: "Ran the till." })).toBeNull();
  expect(await draftWithAi("Tess Example", { work: "She ran the till." })).toMatchObject([{ text: "She ran the till." }]);
});
