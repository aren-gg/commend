"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { missing, NO_REFEREE_FIELDS, type ChatMessage, type RefereeFields } from "@/lib/helper";
import { draftToText, unsupportedDetails } from "@/lib/letter";
import { ask, firstName, QUESTIONS, type QuestionId } from "@/lib/questions";
import type { AnswerInput, ApproveInput, DraftSentence, RefereeView, Result } from "@/lib/types";
import { AnnotatedLetter } from "./annotated-letter";
import { HelperChat } from "./helper-chat";
import { Postmark } from "./mark";
import { Recorder } from "./recorder";

type Stage = "answer" | "review";

export interface RefereeActions {
  save: (input: AnswerInput) => Promise<Result<{ draft: DraftSentence[]; draftedBy: "ai" | "verbatim"; letter: string }>>;
  approve: (input: ApproveInput & Pick<RefereeView, "draftedBy">) => Promise<Result>;
  decline: () => Promise<Result>;
  withdraw: () => Promise<Result>;
  saveRecording: (question: QuestionId, audio: Blob) => Promise<Result<{ url: string; transcript: string | null }>>;
  deleteRecording: (question: QuestionId) => Promise<Result>;
}

interface Props {
  initial: RefereeView;
  actions: RefereeActions;
  /** Asks only the questions that are already filled in, and leaves out everything optional. */
  demo?: boolean;
  /** Recording needs AI to turn speech into text. */
  canRecord?: boolean;
  /** Lets them talk to the helper instead of answering one question at a time. */
  chat?: (input: { messages: ChatMessage[]; fields: RefereeFields }) => Promise<Result<{ reply: string; fields: RefereeFields }>>;
  onStage?: (stage: Stage) => void;
  /** Called when someone goes back from the first question. */
  onLeave?: () => void;
}

const OFFLINE = "That didn't go through. Check your connection and try again.";

/** One question at a time, then the letter to check and sign. */
export function RefereeDesk({ initial, actions, demo = false, canRecord = false, chat, onStage, onLeave }: Props) {
  const [view, setView] = useState(initial);
  const [stage, setStage] = useState<Stage>(initial.status === "drafted" ? "review" : "answer");
  const [talking, setTalking] = useState(Boolean(chat) && !Object.values(initial.answers).some(Boolean));
  const [at, setAt] = useState(0);
  const [editing, setEditing] = useState(false);
  const [options, setOptions] = useState({ includeRecordings: false, contactOk: false });
  const [error, setError] = useState("");
  const [justApproved, setJustApproved] = useState(false);
  const [busy, startTransition] = useTransition();
  const top = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const name = firstName(view.candidateName);
  const questions = demo ? QUESTIONS.filter((q) => initial.answers[q.id]) : QUESTIONS;
  const screens = questions.length + (demo ? 0 : 1); // Real letters also ask for a job title.
  const change = (part: Partial<RefereeView>) => setView((v) => ({ ...v, ...part }));

  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    top.current?.focus({ preventScroll: true });
  }, [at, stage, talking, view.status]);

  const move = (nextStage: Stage, nextAt: number) => {
    moved.current = true;
    setError("");
    setAt(nextAt);
    if (nextStage !== stage) { setStage(nextStage); onStage?.(nextStage); }
  };

  function run<T extends object>(action: () => Promise<Result<T>>, done: (result: { ok: true } & T) => void) {
    setError("");
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false as const, error: OFFLINE }));
      if (!result.ok) return setError(result.error);
      moved.current = true;
      done(result);
    });
  }

  if (view.status === "declined") {
    return <div className="stack"><h1 ref={top} tabIndex={-1}>You said no to this one</h1><p>{name} can see that you declined. Nothing you wrote will be shared.</p></div>;
  }
  if (view.status === "approved") {
    return (
      <div className="stack">
        {justApproved && <Postmark date={new Date().toISOString()} lands />}
        <h1 ref={top} tabIndex={-1}>Signed. Thank you</h1>
        <p>{name} can now send your letter to employers. Keep the link to this page in case you change your mind.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button quiet" disabled={busy} onClick={() => {
          if (confirm("Take this letter back? Every link to it will stop working.")) run(actions.withdraw, () => { change({ status: "withdrawn" }); setStage("answer"); setAt(0); setTalking(false); setJustApproved(false); });
        }}>Take the letter back</button>
      </div>
    );
  }

  if (stage === "review") {
    const hasRecordings = Object.values(view.recordings).some(Boolean);
    const details = unsupportedDetails(view.letter, [...Object.values(view.answers), view.candidateName, view.refereeName, view.refereeTitle, view.refereeOrg]);
    return (
      <div className="stack wide">
        <h1 ref={top} tabIndex={-1}>{editing ? "Change anything you like" : "Does this sound right?"}</h1>
        {!editing && <p>{view.letter !== draftToText(view.draft) ? "This is the letter with your changes." : view.draftedBy === "ai" ? "AI turned your answers into this letter." : "This letter uses your answers as you wrote them."} Choose a sentence to see the answer it came from.</p>}
        {editing ? (
          <textarea aria-label="Letter" className="input letter" value={view.letter} maxLength={6000} onChange={(e) => change({ letter: e.target.value })} />
        ) : (
          <div className="sheet">
            <AnnotatedLetter letter={view.letter} draft={view.draft} answers={view.answers} candidateName={view.candidateName}>
              <p className="signature">{view.refereeName}<br />{view.refereeTitle}, {view.refereeOrg}</p>
            </AnnotatedLetter>
          </div>
        )}
        {details.length > 0 && <p className="notice">These weren&apos;t in your answers, so check that they&apos;re right: {details.join(", ")}</p>}
        {!demo && !editing && (
          <fieldset>
            {hasRecordings && <Check checked={options.includeRecordings} onChange={(v) => setOptions({ ...options, includeRecordings: v })}>Let employers play my recordings (optional)</Check>}
            <Check checked={options.contactOk} onChange={(v) => setOptions({ ...options, contactOk: v })}>Show employers my email address (optional)</Check>
          </fieldset>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {editing ? <button type="button" className="button big" onClick={() => setEditing(false)}>Done</button> : (
          <>
            <div className="row">
              <button type="button" className="button big" disabled={busy} onClick={() => run(() => actions.approve({ ...options, confirmed: true, letter: view.letter, draftedBy: view.draftedBy }), () => { setJustApproved(true); change({ status: "approved" }); })}>{busy ? "Signing…" : "Yes, sign it"}</button>
              <button type="button" className="button big quiet" onClick={() => setEditing(true)}>Change the words</button>
            </div>
            <p className="muted">By signing, you&apos;re saying this letter is true and it&apos;s your own view of {name}.</p>
            <button type="button" className="text-button" onClick={() => move("answer", screens - 1)}>Back to your answers</button>
          </>
        )}
      </div>
    );
  }

  const q = questions[at];
  const last = at === screens - 1;
  const write = () => {
    const { refereeTitle, refereeOrg, answers } = view;
    run(() => actions.save({ refereeTitle, refereeOrg, answers }), ({ draft, draftedBy, letter }) => {
      change({ draft, draftedBy, letter, status: "drafted" });
      setOptions({ includeRecordings: false, contactOk: false });
      setEditing(false);
      setTalking(false);
      move("review", at);
    });
  };
  const next = () => (last ? write() : move("answer", at + 1));
  const intro = at === 0 && !demo && (
    <div className="notice stack">
      {view.status === "withdrawn"
        ? <p>You took this letter back, and the old links no longer work. You can stop here, or answer again and sign a new one.</p>
        : <p><strong>{view.candidateName} asked you for a reference.</strong> The role is {view.targetRole}. You&apos;ll see the letter before anyone else does, and {name} will be able to read it once you sign. Commend deletes it after six months.</p>}
      {view.highlight && <p>{name}&apos;s note: {view.highlight}</p>}
    </div>
  );
  const sayNo = at === 0 && !demo && view.status !== "withdrawn" && <button type="button" className="text-button" disabled={busy} onClick={() => {
    if (confirm(`Say no to this reference? ${name} will see that you declined.`)) run(actions.decline, () => change({ status: "declined" }));
  }}>I&apos;d rather not write this</button>;

  if (talking && chat) {
    const fields: RefereeFields = { ...NO_REFEREE_FIELDS, ...view.answers, refereeTitle: view.refereeTitle, refereeOrg: view.refereeOrg };
    return (
      <div className="stack wide">
        {intro}
        <h1 ref={top} tabIndex={-1} className="question">What was {name} like to work with?</h1>
        <HelperChat
          greeting={`Tell me what you remember about ${name}. Quick and messy is fine. I'll ask about anything that's missing, then turn it into a letter for you to check.`}
          placeholder={`For example: I ran the shop and ${name} worked Saturdays for a year`}
          fields={fields} send={chat} fallback="answer the questions one at a time"
          onFields={({ refereeTitle, refereeOrg, ...answers }) => change({ refereeTitle, refereeOrg, answers })}
        />
        {error && <p className="error" role="alert">{error}</p>}
        {missing(fields).length === 0 && <div className="row"><button type="button" className="button big" disabled={busy} onClick={write}>{busy ? "Writing your letter…" : "See the letter"}</button></div>}
        <button type="button" className="text-button" disabled={busy} onClick={() => { moved.current = true; setTalking(false); }}>I&apos;d rather answer questions one at a time</button>
        {sayNo}
      </div>
    );
  }

  return (
    <form className="stack wide" onSubmit={(e) => { e.preventDefault(); next(); }}>
      {intro}
      <p className="muted">Question {at + 1} of {screens}</p>
      {q ? (
        <>
          <h1 ref={top} tabIndex={-1} className="question"><label htmlFor={q.id}>{ask(q.label, view.candidateName)}</label></h1>
          <p id={`${q.id}-hint`}>{demo ? "We've filled this in for you. Change it if you like, or press Next." : `${q.hint}${q.required ? "" : " You can skip this one."}`}</p>
          <textarea key={q.id} id={q.id} aria-describedby={`${q.id}-hint`} className="input" required={q.required || demo} maxLength={2000} value={view.answers[q.id] ?? ""}
            onChange={(e) => { const value = e.target.value; setView((v) => ({ ...v, answers: { ...v.answers, [q.id]: value } })); }} />
          {canRecord && (
            <Recorder
              key={`${q.id}-recorder`}
              question={ask(q.label, view.candidateName)}
              url={view.recordings[q.id]}
              onSave={(audio) => actions.saveRecording(q.id, audio)}
              onSaved={(url, transcript) => setView((v) => {
                const typed = v.answers[q.id]?.trim();
                const text = [typed, transcript].filter(Boolean).join(" ").slice(0, 2000);
                return { ...v, recordings: { ...v.recordings, [q.id]: url }, answers: { ...v.answers, [q.id]: text } };
              })}
              onDelete={() => actions.deleteRecording(q.id)}
              onDeleted={() => setView((v) => ({ ...v, recordings: { ...v.recordings, [q.id]: undefined } }))}
            />
          )}
        </>
      ) : (
        <>
          <h1 ref={top} tabIndex={-1} className="question">How should we sign the letter?</h1>
          <p>Your name and these details go at the bottom.</p>
          <div className="field"><label htmlFor="title">Your job title</label><input id="title" className="input" required maxLength={80} autoComplete="organization-title" value={view.refereeTitle} onChange={(e) => change({ refereeTitle: e.target.value })} /></div>
          <div className="field"><label htmlFor="org">Where you worked with {name}</label><input id="org" className="input" required maxLength={80} autoComplete="organization" value={view.refereeOrg} onChange={(e) => change({ refereeOrg: e.target.value })} /></div>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button className="button big" disabled={busy}>{busy ? "Writing your letter…" : last ? "See the letter" : "Next"}</button>
        {(at > 0 || onLeave) && <button type="button" className="button big quiet" disabled={busy} onClick={() => (at > 0 ? move("answer", at - 1) : onLeave?.())}>Back</button>}
      </div>
      {sayNo}
    </form>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (value: boolean) => void; children: React.ReactNode }) {
  return <label className="choice"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>;
}
