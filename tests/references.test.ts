import { beforeEach, describe, expect, it, vi } from "vitest";

const ai = vi.hoisted(() => ({ draftWithAi: vi.fn(), transcribe: vi.fn(), chatWithStudent: vi.fn(), chatWithReferee: vi.fn() }));
vi.mock("@/lib/ai", () => ai);
const dns = vi.hoisted(() => ({ domainExists: vi.fn() }));
vi.mock("@/lib/email-domain", () => dns);

import { eq } from "drizzle-orm";
import { NO_REFEREE_FIELDS, NO_STUDENT_FIELDS } from "@/lib/helper";
import { db } from "@/db";
import { requests } from "@/db/schema";
import * as refs from "@/server/references";
import { idFrom, sign } from "@/lib/tokens";

let n = 0;
const input = () => ({
  candidateName: "Priya Shah", candidateEmail: "priya@example.com", targetRole: "Junior developer", highlight: "",
  refereeName: "Morgan Lee", refereeEmail: `morgan${++n}@library.example`, delivery: "link",
});
const answers = {
  refereeTitle: "Systems librarian", refereeOrg: "Eastside Library",
  answers: { relationship: "I supervised Priya for a summer.", work: "She looked after our booking form.", moment: "She rebuilt it and complaints dropped by half." },
};
const approval = { letter: "I supervised Priya for a summer. She rebuilt our booking form and complaints dropped by half.", includeRecordings: false, contactOk: false, confirmed: true };

async function create() {
  const made = await refs.createRequest(input(), `client-${n}`);
  if (!made.ok) throw new Error(made.error);
  const id = idFrom(made.token)!;
  return { student: made.token, referee: sign("referee", id), letter: (v = 1) => sign("letter", id, v) };
}

beforeEach(() => {
  ai.draftWithAi.mockResolvedValue(null);
  ai.transcribe.mockResolvedValue(null);
  dns.domainExists.mockResolvedValue(true);
});

describe("reference requests", () => {
  it("shows an employer nothing until the referee approves", async () => {
    const t = await create();
    expect(await refs.approve(t.referee, approval)).toMatchObject({ ok: false });
    expect(await refs.saveAnswers(t.referee, answers)).toMatchObject({ ok: true, draftedBy: "verbatim" });
    expect(await refs.letterView(t.letter())).toBeNull();
    expect(await refs.approve(t.referee, { ...approval, confirmed: false })).toMatchObject({ ok: false });
    expect(await refs.approve(t.referee, approval)).toEqual({ ok: true });
    expect(await refs.letterView(t.letter())).toMatchObject({ letter: approval.letter, refereeEmail: null, refereeEmailDomain: "library.example" });
  });
  it("keeps each link to its own role", async () => {
    const t = await create();
    expect(await refs.refereeView(t.student)).toBeNull();
    expect(await refs.studentView(t.referee)).toBeNull();
    expect(await refs.refereeView(t.referee.slice(0, -1) + (t.referee.endsWith("A") ? "B" : "A"))).toBeNull();
    expect(await refs.saveAnswers(t.student, answers)).toMatchObject({ ok: false });
  });
  it("stops shared links when the referee withdraws, even after approving again", async () => {
    const t = await create();
    await refs.saveAnswers(t.referee, answers);
    await refs.approve(t.referee, approval);
    expect(await refs.withdraw(t.referee)).toEqual({ ok: true });
    expect(await refs.letterView(t.letter())).toBeNull();
    await refs.saveAnswers(t.referee, answers);
    await refs.approve(t.referee, approval);
    expect(await refs.letterView(t.letter())).toBeNull();
    expect(await refs.letterView(t.letter(2))).not.toBeNull();
  });
  it("never changes an approved letter", async () => {
    const t = await create();
    await refs.saveAnswers(t.referee, answers);
    await refs.approve(t.referee, approval);
    expect(await refs.saveAnswers(t.referee, answers)).toMatchObject({ ok: false });
    expect(await refs.approve(t.referee, { ...approval, letter: "x".repeat(100) })).toMatchObject({ ok: false });
    expect(await refs.saveRecording(t.referee, "work", "audio/webm", new Uint8Array([1]))).toMatchObject({ ok: false });
  });
  it("shares recordings only when the referee includes them", async () => {
    for (const includeRecordings of [false, true]) {
      const t = await create();
      expect(await refs.saveRecording(t.referee, "work", "audio/webm;codecs=opus", new Uint8Array([1, 2, 3]))).toEqual({ ok: true, transcript: null });
      await refs.saveAnswers(t.referee, answers);
      await refs.approve(t.referee, { ...approval, includeRecordings });
      expect((await refs.readRecording(t.letter(), "work")) !== null).toBe(includeRecordings);
      expect(await refs.readRecording(t.student, "work")).toBeNull();
      expect([...(await refs.readRecording(t.referee, "work"))!.audio]).toEqual([1, 2, 3]);
    }
  });
  it("deletes everything when the student asks", async () => {
    const t = await create();
    await refs.saveRecording(t.referee, "work", "audio/webm", new Uint8Array([1]));
    expect(await refs.deleteRequest(t.student)).toEqual({ ok: true });
    expect(await refs.refereeView(t.referee)).toBeNull();
    expect(await refs.readRecording(t.referee, "work")).toBeNull();
  });
  it("hides and deletes references after six months", async () => {
    const t = await create();
    const fresh = await create();
    const id = idFrom(t.student)!;
    await (await db()).update(requests).set({ createdAt: new Date(Date.now() - 184 * 86_400_000) }).where(eq(requests.id, id));
    expect(await refs.studentView(t.student)).toBeNull();
    await refs.deleteExpired();
    expect(await (await db()).select().from(requests).where(eq(requests.id, id))).toHaveLength(0);
    expect(await refs.studentView(fresh.student)).not.toBeNull();
  });
  it("needs the student's email only when Commend sends the emails", async () => {
    expect(await refs.createRequest({ ...input(), candidateEmail: undefined }, "no-email")).toMatchObject({ ok: true });
    expect(await refs.createRequest({ ...input(), candidateEmail: "", delivery: "email" }, "no-email")).toMatchObject({ ok: false });
  });
  it("rejects self-references, links in names and too many requests", async () => {
    expect(await refs.createRequest({ ...input(), refereeEmail: "PRIYA@example.com" }, "a")).toMatchObject({ ok: false });
    expect(await refs.createRequest({ ...input(), candidateName: "Win at https://bad.example" }, "a")).toMatchObject({ ok: false });
    for (let i = 0; i < 10; i++) expect(await refs.createRequest(input(), "busy")).toMatchObject({ ok: true });
    expect(await refs.createRequest(input(), "busy")).toMatchObject({ ok: false });
  });
  it("refuses gibberish and made-up email addresses, and tidies names", async () => {
    expect(await refs.createRequest({ ...input(), candidateName: "asdfgh" }, "mash")).toMatchObject({ ok: false });
    expect(await refs.createRequest({ ...input(), targetRole: "sdfghj kjhgf" }, "mash")).toMatchObject({ ok: false });
    dns.domainExists.mockResolvedValue(false);
    expect(await refs.createRequest(input(), "mash")).toMatchObject({ ok: false });
    dns.domainExists.mockResolvedValue(true);
    const made = await refs.createRequest({ ...input(), candidateName: "priya shah" }, "mash");
    expect(made.ok && (await refs.studentView(made.token))?.candidateName).toBe("Priya Shah");
  });
});

describe("the helper", () => {
  const said = (text: string) => ({ messages: [{ from: "person", text }], fields: { ...NO_STUDENT_FIELDS } });
  const reply = { ...NO_STUDENT_FIELDS, reply: "Thanks!" };
  it("keeps what the person said and drops what the AI made up", async () => {
    ai.chatWithStudent.mockResolvedValue({ ...reply, candidateName: "tess example", refereeName: "Omar Sample", refereeEmail: "omar@guess.com" });
    expect(await refs.studentChat(said("im tess example"), "one")).toEqual({ ok: true, reply: "Thanks! What job are you going for?", fields: { ...NO_STUDENT_FIELDS, candidateName: "Tess Example" } });
  });
  it("fails gently when the AI is down, and stops at the daily limit", async () => {
    ai.chatWithStudent.mockRejectedValueOnce(new Error("busy"));
    expect(await refs.studentChat(said("hi"), "two")).toMatchObject({ ok: false });
    ai.chatWithStudent.mockResolvedValue(reply);
    for (let i = 0; i < 39; i++) expect(await refs.studentChat(said("hi"), "two")).toMatchObject({ ok: true });
    expect(await refs.studentChat(said("hi"), "two")).toMatchObject({ ok: false });
  });
  it("only talks to the referee through their own link", async () => {
    const t = await create();
    const chat = { messages: [{ from: "person", text: "hi" }], fields: { ...NO_REFEREE_FIELDS } };
    ai.chatWithReferee.mockResolvedValue({ ...NO_REFEREE_FIELDS, reply: "Hello!" });
    expect(await refs.refereeChat(t.student, chat)).toMatchObject({ ok: false });
    expect(await refs.refereeChat(t.referee, chat)).toMatchObject({ ok: true });
  });
});
