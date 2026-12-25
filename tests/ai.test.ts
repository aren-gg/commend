import { afterEach, expect, it, vi } from "vitest";
import { chatWithStudent } from "@/lib/ai";
import { NO_STUDENT_FIELDS } from "@/lib/helper";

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
