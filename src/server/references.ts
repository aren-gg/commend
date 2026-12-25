import { and, count, eq, gt, inArray, lt, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { aiUses, recordings, requests, type RequestRow } from "@/db/schema";
import { chatWithReferee, chatWithStudent, draftWithAi, transcribe } from "@/lib/ai";
import { canEmail, canUseAi, config } from "@/lib/config";
import { sendApproved, sendInvite } from "@/lib/email";
import { domainExists } from "@/lib/email-domain";
import { MAX_MESSAGE, MAX_MESSAGES, REFEREE_FIELDS, STUDENT_FIELDS, keepAsking, ownWords, type RefereeFields, type StudentFields } from "@/lib/helper";
import { draftToText, draftVerbatim } from "@/lib/letter";
import { ask, firstName, isQuestionId, QUESTIONS, type QuestionId } from "@/lib/questions";
import { looksLikeName, looksLikeText, tidyName, tidyPlace, tidyRole } from "@/lib/tidy";
import { anonymise, idFrom, newId, sign, verify, type TokenRole } from "@/lib/tokens";
import type { DraftSentence, LetterView, RefereeView, Result, Status } from "@/lib/types";

const OPEN: Status[] = ["invited", "drafted", "withdrawn"];
export const MAX_AUDIO_BYTES = 3 * 1024 * 1024;
/** How long a reference is kept. The pages promise "six months". */
const KEEP_DAYS = 183;
const expiry = () => new Date(Date.now() - KEEP_DAYS * 86_400_000);
const AUDIO_TYPES = ["audio/webm", "audio/mp4", "audio/ogg"];

const fail = (error: string) => ({ ok: false as const, error });

/** One line of text. These go into emails, so no links or line breaks. */
const line = (label: string) =>
  z.string().trim().min(2, `Enter ${label}.`).max(80, `Keep ${label} under 80 characters.`)
    .regex(/^[^\r\n<>]*$/, `Remove the line breaks or symbols from ${label}.`)
    .refine((v) => !/:\/\/|www\.|\.[a-z]{2,}\//i.test(v), `Remove the link from ${label}.`);

const name = (label: string) => line(label).refine(looksLikeName, `Check ${label}. It should be a real name, without numbers or symbols.`).transform(tidyName);
const role = (label: string) => line(label).refine(looksLikeText, `Check ${label}. It doesn't look like real words.`).transform(tidyRole);
const place = (label: string) => line(label).refine(looksLikeText, `Check ${label}. It doesn't look like real words.`).transform(tidyPlace);

const CreateSchema = z
  .object({
    candidateName: name("your name"),
    /** Only needed when Commend sends the emails. */
    candidateEmail: z.union([z.literal(""), z.email("Enter your email address.").max(200).toLowerCase()]).default(""),
    targetRole: role("the role you're applying for"),
    highlight: z.string().trim().max(400, "Keep your note under 400 characters.").refine((v) => !v || looksLikeText(v), "Check what you did together. It doesn't look like real words."),
    refereeName: name("their name"),
    refereeEmail: z.email("Enter their email address.").max(200).toLowerCase(),
    delivery: z.enum(["email", "link"]),
  })
  .refine((v) => v.candidateEmail !== v.refereeEmail, "Their email address needs to be different from yours.")
  .refine((v) => v.delivery === "link" || v.candidateEmail !== "", "Enter your email address.");

const answer = z.string().trim().max(2000, "Keep each answer under 2,000 characters.").refine((v) => !v || looksLikeText(v), "One of your answers doesn't look like real words. Go back and check it.");
const AnswerSchema = z.object({
  refereeTitle: role("your job title"),
  refereeOrg: place("your organisation"),
  answers: z.object(Object.fromEntries(QUESTIONS.map((q) => [q.id, answer.optional()])) as Record<QuestionId, z.ZodOptional<typeof answer>>),
});

const ApproveSchema = z.object({
  letter: z.string().trim().min(80, "The letter is a bit short. Add a sentence or two.").max(6000, "Keep the letter under 6,000 characters."),
  includeRecordings: z.boolean(),
  contactOk: z.boolean(),
  confirmed: z.literal(true, "Confirm that the letter is true and in your own view."),
});

const firstIssue = (error: z.ZodError) => fail(error.issues[0]?.message ?? "Check the form and try again.");

async function find(role: TokenRole, token: string): Promise<RequestRow | null> {
  const id = idFrom(token);
  if (!id || !config.isLive) return null;
  // Student and referee links have a fixed version, so check those before using the database.
  if (role !== "letter" && !verify(role, token)) return null;
  const [row] = await (await db()).select().from(requests).where(and(eq(requests.id, id), gt(requests.createdAt, expiry()))).limit(1);
  if (!row || (role === "letter" && !verify("letter", token, row.shareVersion))) return null;
  return row;
}

export async function createRequest(input: unknown, client: string): Promise<Result<{ token: string }>> {
  if (!config.isLive) return fail("Requests are switched off on this copy of Commend. Try the demo instead.");
  const parsed = CreateSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const data = parsed.data;
  if (data.delivery === "email" && !canEmail()) return fail("Email isn't set up here. Choose to share the link yourself.");
  if (!(await domainExists(data.refereeEmail))) return fail(`Check their email address. We can't find "${data.refereeEmail.split("@")[1]}".`);

  const database = await db();
  const creatorHash = anonymise(client);
  // Commend can email strangers, so limit how often one person can ask and be asked.
  const [recent] = await database
    .select({ mine: count(sql`case when ${requests.creatorHash} = ${creatorHash} then 1 end`), theirs: count(sql`case when ${requests.refereeEmail} = ${data.refereeEmail} then 1 end`) })
    .from(requests)
    .where(and(gt(requests.createdAt, sql`now() - interval '1 day'`), or(eq(requests.creatorHash, creatorHash), eq(requests.refereeEmail, data.refereeEmail))));
  if (recent.mine >= 10 || recent.theirs >= 3) return fail("Too many requests today. Try again tomorrow.");

  const id = newId();
  await database.insert(requests).values({ id, creatorHash, ...data });
  if (data.delivery === "email" && !(await sendInvite(data, `${config.baseUrl}/refer/${sign("referee", id)}`))) {
    await database.delete(requests).where(eq(requests.id, id));
    return fail("The invitation couldn't be sent. Check the address, or share the link yourself.");
  }
  return { ok: true, token: sign("student", id) };
}

const today = () => new Date().toISOString().slice(0, 10);
const AI_USES_A_DAY = 250; // The whole site, a little over what the free models allow.

/** Counts this use, and says whether there is any allowance left today. */
async function mayUseAi(who: string, limit: number): Promise<boolean> {
  const database = await db();
  const add = (key: string) => database.insert(aiUses).values({ day: today(), who: key, uses: 1 })
    .onConflictDoUpdate({ target: [aiUses.day, aiUses.who], set: { uses: sql`${aiUses.uses} + 1` } }).returning({ uses: aiUses.uses });
  const [mine] = await add(anonymise(who));
  if (mine.uses > limit) return false;
  const [all] = await add("everyone");
  return all.uses <= AI_USES_A_DAY;
}

const fieldsOf = <K extends string>(keys: readonly K[]) => z.object(Object.fromEntries(keys.map((k) => [k, z.string().max(2000)])) as Record<K, z.ZodString>);
const ChatSchema = z.array(z.object({ from: z.enum(["person", "helper"]), text: z.string().trim().min(1).max(MAX_MESSAGE) })).min(1).max(MAX_MESSAGES)
  .refine((m) => m[m.length - 1].from === "person");
const StudentChat = z.object({ messages: ChatSchema, fields: fieldsOf(STUDENT_FIELDS) });
const RefereeChat = z.object({ messages: ChatSchema, fields: fieldsOf(REFEREE_FIELDS) });
const NO_HELPER = "The helper can't answer right now.";

type Reply<F> = Result<{ reply: string; fields: F }>;

/** Takes the AI's fields, except any the person never said. */
function accept<F extends Record<string, string>>(before: F, answer: F & { reply: string }, messages: z.infer<typeof ChatSchema>): Reply<F> {
  const said = messages.filter((m) => m.from === "person").map((m) => m.text);
  const fields = Object.fromEntries(Object.keys(before).map((key) => {
    return [key, ownWords(key, answer[key].trim(), said) || before[key]];
  })) as F;
  return answer.reply.trim() ? { ok: true, reply: answer.reply.trim(), fields } : fail(NO_HELPER);
}

export async function studentChat(input: unknown, client: string): Promise<Reply<StudentFields>> {
  const parsed = StudentChat.safeParse(input);
  if (!parsed.success || !config.isLive || !canUseAi() || !(await mayUseAi(client, 40))) return fail(NO_HELPER);
  const { messages, fields } = parsed.data;
  try {
    const result = accept(fields, await chatWithStudent(messages, fields), messages);
    if (!result.ok) return result;
    const f = result.fields;
    // Drop anything the form would refuse, so the helper asks for it again.
    if (!looksLikeName(f.candidateName)) f.candidateName = "";
    if (!looksLikeName(f.refereeName)) f.refereeName = "";
    if (!looksLikeText(f.targetRole)) f.targetRole = "";
    if (!z.email().safeParse(f.refereeEmail).success) f.refereeEmail = "";
    return { ...result, reply: keepAsking(result.reply, f), fields: { ...f, candidateName: tidyName(f.candidateName), refereeName: tidyName(f.refereeName), targetRole: tidyRole(f.targetRole) } };
  } catch {
    return fail(NO_HELPER);
  }
}

export async function refereeChat(token: string, input: unknown): Promise<Reply<RefereeFields>> {
  const r = await find("referee", token);
  if (!r || !OPEN.includes(r.status)) return fail("This link no longer works.");
  const parsed = RefereeChat.safeParse(input);
  if (!parsed.success || !canUseAi() || !(await mayUseAi(`chat ${r.id}`, 40))) return fail(NO_HELPER);
  const { messages, fields } = parsed.data;
  try {
    const result = accept(fields, await chatWithReferee(messages, fields, r), messages);
    return result.ok ? { ...result, reply: keepAsking(result.reply, result.fields, firstName(r.candidateName)), fields: { ...result.fields, refereeTitle: tidyRole(result.fields.refereeTitle), refereeOrg: tidyPlace(result.fields.refereeOrg) } } : result;
  } catch {
    return fail(NO_HELPER);
  }
}

/** Recordings go with their request. */
export async function deleteExpired(): Promise<void> {
  const database = await db();
  await database.delete(requests).where(lt(requests.createdAt, expiry()));
  await database.delete(aiUses).where(lt(aiUses.day, today()));
}

export async function studentView(token: string) {
  const r = await find("student", token);
  if (!r) return null;
  return {
    status: r.status,
    deletedOn: new Date(r.createdAt.getTime() + KEEP_DAYS * 86_400_000).toISOString(),
    candidateName: r.candidateName,
    refereeName: r.refereeName,
    refereeEmail: r.refereeEmail,
    targetRole: r.targetRole,
    highlight: r.highlight,
    delivery: r.delivery,
    // An emailed invitation is never shown to the student: that is what makes it worth something to employers.
    inviteUrl: r.delivery === "link" && OPEN.includes(r.status) ? `${config.baseUrl}/refer/${sign("referee", r.id)}` : null,
    letterUrl: r.status === "approved" ? `${config.baseUrl}/letter/${sign("letter", r.id, r.shareVersion)}` : null,
  };
}

export async function deleteRequest(token: string): Promise<Result> {
  const r = await find("student", token);
  if (!r) return fail("This reference no longer exists.");
  await (await db()).delete(requests).where(eq(requests.id, r.id));
  return { ok: true };
}

export async function refereeView(token: string): Promise<RefereeView | null> {
  const r = await find("referee", token);
  if (!r) return null;
  const saved = await (await db()).select({ q: recordings.questionId, at: recordings.createdAt }).from(recordings).where(eq(recordings.requestId, r.id));
  return {
    status: r.status, candidateName: r.candidateName, targetRole: r.targetRole, highlight: r.highlight,
    refereeName: r.refereeName, refereeTitle: r.refereeTitle, refereeOrg: r.refereeOrg,
    answers: r.answers, draft: r.draft, draftedBy: r.draftedBy, letter: r.letter,
    recordings: Object.fromEntries(saved.map((s) => [s.q, `/api/recordings/${token}/${s.q}?v=${s.at.getTime()}`])),
  };
}

export async function saveAnswers(token: string, input: unknown): Promise<Result<{ draft: DraftSentence[]; draftedBy: "ai" | "verbatim"; letter: string }>> {
  const r = await find("referee", token);
  if (!r) return fail("This link no longer works.");
  if (!OPEN.includes(r.status)) return fail("This reference is closed. Reload the page to see its status.");
  const parsed = AnswerSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const { answers, ...referee } = parsed.data;
  const missing = QUESTIONS.find((q) => q.required && !answers[q.id]);
  if (missing) return fail(`Answer "${ask(missing.label, r.candidateName)}" to continue.`);

  // Save first, so a slow draft never loses what the referee wrote.
  const database = await db();
  const open = and(eq(requests.id, r.id), inArray(requests.status, OPEN));
  await database.update(requests).set({ ...referee, answers }).where(open);
  const written = canUseAi() && (await mayUseAi(`letter ${r.id}`, 10)) ? await draftWithAi(r.candidateName, answers) : null;
  const draft = written ?? draftVerbatim(answers);
  const draftedBy = written ? ("ai" as const) : ("verbatim" as const);
  const letter = draftToText(draft);
  const saved = await database.update(requests).set({ draft, draftedBy, letter, status: "drafted" }).where(open).returning({ id: requests.id });
  return saved.length ? { ok: true, draft, draftedBy, letter } : fail("This reference was closed while the letter was being written.");
}

export async function approve(token: string, input: unknown): Promise<Result> {
  const r = await find("referee", token);
  if (!r) return fail("This link no longer works.");
  const parsed = ApproveSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const { letter, includeRecordings, contactOk } = parsed.data;
  const saved = await (await db())
    .update(requests)
    .set({ letter, includeRecordings, contactOk, status: "approved", approvedAt: new Date() })
    .where(and(eq(requests.id, r.id), eq(requests.status, "drafted")))
    .returning({ id: requests.id });
  if (!saved.length) return fail("This letter can't be signed now. Reload the page to see its status.");
  if (r.candidateEmail) await sendApproved(r, `${config.baseUrl}/request/${sign("student", r.id)}`);
  return { ok: true };
}

export async function decline(token: string): Promise<Result> {
  return close(token, ["invited", "drafted"], "declined");
}

/** Bumping the version stops every employer link that was already shared. */
export async function withdraw(token: string): Promise<Result> {
  return close(token, ["approved"], "withdrawn");
}

async function close(token: string, from: Status[], to: Status): Promise<Result> {
  const r = await find("referee", token);
  if (!r) return fail("This link no longer works.");
  const saved = await (await db())
    .update(requests)
    .set({ status: to, shareVersion: sql`${requests.shareVersion} + 1`, approvedAt: null })
    .where(and(eq(requests.id, r.id), inArray(requests.status, from)))
    .returning({ id: requests.id });
  return saved.length ? { ok: true } : fail("The status has changed. Reload the page.");
}

export async function letterView(token: string): Promise<LetterView | null> {
  const r = await find("letter", token);
  if (!r || r.status !== "approved" || !r.approvedAt) return null;
  const saved = r.includeRecordings
    ? await (await db()).select({ q: recordings.questionId }).from(recordings).where(eq(recordings.requestId, r.id))
    : [];
  return {
    candidateName: r.candidateName, targetRole: r.targetRole,
    refereeName: r.refereeName, refereeTitle: r.refereeTitle, refereeOrg: r.refereeOrg,
    letter: r.letter, approvedAt: r.approvedAt.toISOString(), draftedBy: r.draftedBy, delivery: r.delivery,
    refereeEmailDomain: r.refereeEmail.split("@")[1],
    refereeEmail: r.contactOk ? r.refereeEmail : null,
    recordings: QUESTIONS.filter((q) => saved.some((s) => s.q === q.id)).map((q) => ({
      question: ask(q.label, r.candidateName),
      url: `/api/recordings/${token}/${q.id}`,
    })),
  };
}

export async function saveRecording(token: string, questionId: string, mime: string, audio: Uint8Array): Promise<Result<{ transcript: string | null }>> {
  const r = await find("referee", token);
  if (!r || !isQuestionId(questionId)) return fail("This link no longer works.");
  if (!OPEN.includes(r.status)) return fail("This reference is closed.");
  const type = mime.split(";")[0].trim().toLowerCase();
  if (!AUDIO_TYPES.includes(type)) return fail("This browser records in a format Commend can't use. Type your answer instead.");
  if (audio.byteLength === 0) return fail("The recording was empty. Try again.");
  if (audio.byteLength > MAX_AUDIO_BYTES) return fail("The recording is too long. Keep it under two minutes.");
  const value = { mime: type, audio, createdAt: new Date() };
  await (await db()).insert(recordings).values({ requestId: r.id, questionId, ...value })
    .onConflictDoUpdate({ target: [recordings.requestId, recordings.questionId], set: value });
  return { ok: true, transcript: await transcribe(audio, type, [r.candidateName, r.refereeName]) };
}

export async function deleteRecording(token: string, questionId: string): Promise<Result> {
  const r = await find("referee", token);
  if (!r) return fail("This link no longer works.");
  if (!OPEN.includes(r.status)) return fail("This reference is closed.");
  await (await db()).delete(recordings).where(and(eq(recordings.requestId, r.id), eq(recordings.questionId, questionId)));
  return { ok: true };
}

/** The referee can always play their recordings. Employers can only if the referee included them. */
export async function readRecording(token: string, questionId: string) {
  let r = await find("referee", token);
  if (!r) {
    r = await find("letter", token);
    if (!r || r.status !== "approved" || !r.includeRecordings) return null;
  }
  const [row] = await (await db()).select().from(recordings)
    .where(and(eq(recordings.requestId, r.id), eq(recordings.questionId, questionId))).limit(1);
  return row ?? null;
}
