"use client";

import { useRef, useState, useTransition } from "react";
import { unsupportedDetails } from "@/lib/letter";
import { ask, firstName, QUESTIONS, type QuestionId } from "@/lib/questions";
import type { AnswerInput, ApproveInput, DraftSentence, RefereeView, Result } from "@/lib/types";
import { AnnotatedLetter } from "./annotated-letter";
import { Postmark } from "./mark";
import { Recorder } from "./recorder";

export interface RefereeActions {
  save: (input: AnswerInput) => Promise<Result<{ draft: DraftSentence[]; draftedBy: "ai" | "verbatim"; letter: string }>>;
  approve: (input: ApproveInput) => Promise<Result>;
  decline: () => Promise<Result>;
  withdraw: () => Promise<Result>;
  saveRecording: (question: QuestionId, audio: Blob) => Promise<Result<{ url: string; transcript: string | null }>>;
  deleteRecording: (question: QuestionId) => Promise<Result>;
}

const OFFLINE = "That didn't go through. Check your connection and try again.";

export function RefereeDesk({ initial, actions }: { initial: RefereeView; actions: RefereeActions }) {
  const [view, setView] = useState(initial);
  const [step, setStep] = useState<"answer" | "review">(initial.status === "drafted" ? "review" : "answer");
  const [editing, setEditing] = useState(false);
  const [approval, setApproval] = useState({ includeRecordings: false, contactOk: false, confirmed: false });
  const [error, setError] = useState("");
  const [justApproved, setJustApproved] = useState(false);
  const [busy, startTransition] = useTransition();
  const top = useRef<HTMLHeadingElement>(null);
  const name = firstName(view.candidateName);
  const change = (part: Partial<RefereeView>) => setView((v) => ({ ...v, ...part }));

  function run<T extends object>(action: () => Promise<Result<T>>, done: (result: { ok: true } & T) => void) {
    setError("");
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false as const, error: OFFLINE }));
      if (!result.ok) return setError(result.error);
      done(result);
      requestAnimationFrame(() => {
        top.current?.focus({ preventScroll: true });
        top.current?.scrollIntoView({ block: "center" });
      });
    });
  }

  if (view.status === "declined") {
    return <div className="stack"><h1 ref={top} tabIndex={-1}>You declined this reference</h1><p>{name} can see that you declined. Nothing you wrote will be shared.</p></div>;
  }
  if (view.status === "approved") {
    return (
      <div className="stack">
        {justApproved && <Postmark date={new Date().toISOString()} lands />}
        <h1 ref={top} tabIndex={-1}>You approved this letter</h1>
        <p>{name} can now share it with employers. Keep this page&apos;s link in case you change your mind.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button quiet" disabled={busy} onClick={() => {
          if (confirm("Withdraw this letter? Every link to it will stop working.")) run(actions.withdraw, () => { change({ status: "withdrawn" }); setStep("answer"); setJustApproved(false); });
        }}>Withdraw letter</button>
      </div>
    );
  }

  const hasRecordings = Object.values(view.recordings).some(Boolean);

  if (step === "review") {
    const details = unsupportedDetails(view.letter, [...Object.values(view.answers), view.candidateName, view.refereeName, view.refereeTitle, view.refereeOrg]);
    return (
      <>
        <div className="stack">
          <h1 ref={top} tabIndex={-1}>Read it before anyone else does</h1>
          <p>{view.draftedBy === "ai" ? "AI arranged your answers into this letter." : "This letter is your answers as you wrote them."} {editing ? "Change anything you like." : "Select a sentence to see the answer it came from."}</p>
        </div>
        <div className="form">
          {editing ? (
            <div className="field"><label htmlFor="letter">Letter</label>
              <textarea id="letter" className="input letter" value={view.letter} maxLength={6000} onChange={(e) => change({ letter: e.target.value })} /></div>
          ) : (
            <div className="sheet">
              <AnnotatedLetter letter={view.letter} draft={view.draft} answers={view.answers} candidateName={view.candidateName}>
                <p className="signature"><span className="hand">{view.refereeName}</span>{view.refereeTitle}, {view.refereeOrg}</p>
              </AnnotatedLetter>
            </div>
          )}
          {details.length > 0 && <p className="notice">These details aren&apos;t in your answers, so check that they&apos;re right: {details.join(", ")}</p>}
          <div className="row">
            <button type="button" className="button quiet" onClick={() => setEditing(!editing)}>{editing ? "Preview letter" : "Edit letter"}</button>
            <button type="button" className="text-button" onClick={() => setStep("answer")}>Back to your answers</button>
          </div>
          <fieldset>
            <legend>Before you approve</legend>
            {hasRecordings && <Check checked={approval.includeRecordings} onChange={(v) => setApproval({ ...approval, includeRecordings: v })}>Let employers play my recordings</Check>}
            <Check checked={approval.contactOk} onChange={(v) => setApproval({ ...approval, contactOk: v })}>Show employers my email address so they can contact me</Check>
            <Check checked={approval.confirmed} onChange={(v) => setApproval({ ...approval, confirmed: v })}>This letter is true and it&apos;s my own view of {name}</Check>
          </fieldset>
          {error && <p className="error" role="alert">{error}</p>}
          <div><button className="button" disabled={busy} onClick={() => run(() => actions.approve({ ...approval, letter: view.letter }), () => { setJustApproved(true); change({ status: "approved" }); })}>{busy ? "Approving…" : "Approve letter"}</button></div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="stack">
        <h1 ref={top} tabIndex={-1}>{view.status === "withdrawn" ? "You withdrew this letter" : `${view.candidateName} asked you for a reference`}</h1>
        {view.status === "withdrawn" && <p>The old links no longer work. You can stop here, or change your answers and approve a new letter.</p>}
        <p>They&apos;re applying for: {view.targetRole}. Answer in your own words, and you&apos;ll see the letter before you approve it. {name} will be able to read the approved letter.</p>
        {view.highlight && <p className="notice">{name}&apos;s note: {view.highlight}</p>}
      </div>
      <form className="form" onSubmit={(e) => {
        e.preventDefault();
        const { refereeTitle, refereeOrg, answers } = view;
        run(() => actions.save({ refereeTitle, refereeOrg, answers }), ({ draft, draftedBy, letter }) => {
          change({ draft, draftedBy, letter, status: "drafted" });
          setApproval({ includeRecordings: false, contactOk: false, confirmed: false });
          setEditing(false);
          setStep("review");
        });
      }}>
        <fieldset>
          <legend>You, {view.refereeName}</legend>
          <div className="pair">
            <div className="field"><label htmlFor="title">Your job title</label><input id="title" className="input" required maxLength={80} autoComplete="organization-title" value={view.refereeTitle} onChange={(e) => change({ refereeTitle: e.target.value })} /></div>
            <div className="field"><label htmlFor="org">Where you worked with {name}</label><input id="org" className="input" required maxLength={80} autoComplete="organization" value={view.refereeOrg} onChange={(e) => change({ refereeOrg: e.target.value })} /></div>
          </div>
        </fieldset>
        {QUESTIONS.map((q) => {
          const label = ask(q.label, view.candidateName);
          return (
            <div className="field" key={q.id}>
              <label htmlFor={q.id}>{label}{!q.required && " (optional)"}</label>
              <p className="hint" id={`${q.id}-hint`}>{q.hint}</p>
              <textarea id={q.id} aria-describedby={`${q.id}-hint`} className="input" required={q.required} maxLength={2000} value={view.answers[q.id] ?? ""}
                onChange={(e) => { const value = e.target.value; setView((v) => ({ ...v, answers: { ...v.answers, [q.id]: value } })); }} />
              <Recorder
                question={label}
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
            </div>
          );
        })}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="button" disabled={busy}>{busy ? "Writing your letter…" : "See the letter"}</button>
          {view.status !== "withdrawn" && <button type="button" className="text-button" disabled={busy} onClick={() => {
            if (confirm(`Decline this reference? ${name} will see that you declined.`)) run(actions.decline, () => change({ status: "declined" }));
          }}>Decline this reference</button>}
        </div>
      </form>
    </>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (value: boolean) => void; children: React.ReactNode }) {
  return <label className="choice"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>;
}
