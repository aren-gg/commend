"use client";

import { useState } from "react";
import { draftToText, draftVerbatim } from "@/lib/letter";
import { ask, firstName, QUESTIONS, type QuestionId } from "@/lib/questions";
import { SAMPLE, SAMPLE_ANSWERS, SAMPLE_DRAFT } from "@/lib/sample";
import type { LetterView, RefereeView } from "@/lib/types";
import { LetterSheet } from "./letter-sheet";
import { RefereeDesk, type RefereeActions } from "./referee-desk";

const START: RefereeView = { ...SAMPLE, status: "invited", answers: SAMPLE_ANSWERS, draft: [], draftedBy: null, letter: "", recordings: {} };
const STEPS = ["Student", "Referee", "Employer"] as const;

/** The real screens running on sample data. Nothing leaves the browser. */
export function Demo() {
  const [step, setStep] = useState(0);
  const [round, setRound] = useState(0);
  const [saved, setSaved] = useState<RefereeView>(START);
  const [letter, setLetter] = useState<LetterView | null>(null);
  const student = firstName(SAMPLE.candidateName);
  const referee = firstName(SAMPLE.refereeName);

  const go = (next: number) => { setStep(next); window.scrollTo({ top: 0 }); };
  const update = (part: Partial<RefereeView>) => setSaved((s) => ({ ...s, ...part }));
  const recording = (id: QuestionId, url?: string) => setSaved((s) => {
    const old = s.recordings[id];
    if (old) URL.revokeObjectURL(old);
    return { ...s, recordings: { ...s.recordings, [id]: url } };
  });

  const actions: RefereeActions = {
    async save(input) {
      const untouched = QUESTIONS.every((q) => input.answers[q.id] === SAMPLE_ANSWERS[q.id]);
      const draft = untouched ? SAMPLE_DRAFT : draftVerbatim(input.answers);
      const result = { draft, draftedBy: untouched ? ("ai" as const) : ("verbatim" as const), letter: draftToText(draft) };
      update({ ...input, ...result, status: "drafted" });
      return { ok: true, ...result };
    },
    async approve(input) {
      if (!input.confirmed) return { ok: false, error: "Confirm that the letter is true and in your own view." };
      if (input.letter.trim().length < 80) return { ok: false, error: "The letter is too short to send." };
      setLetter({
        candidateName: saved.candidateName, targetRole: saved.targetRole, refereeName: saved.refereeName, refereeTitle: saved.refereeTitle, refereeOrg: saved.refereeOrg,
        letter: input.letter.trim(), approvedAt: new Date().toISOString(), draftedBy: saved.draftedBy, delivery: "email", refereeEmailDomain: "fernhill-library.example",
        refereeEmail: input.contactOk ? "ruth@fernhill-library.example" : null,
        recordings: input.includeRecordings ? QUESTIONS.flatMap((q) => (saved.recordings[q.id] ? [{ question: ask(q.label, saved.candidateName), url: saved.recordings[q.id]! }] : [])) : [],
      });
      update({ status: "approved", letter: input.letter });
      return { ok: true };
    },
    async decline() { update({ status: "declined" }); return { ok: true }; },
    async withdraw() { setLetter(null); update({ status: "withdrawn" }); return { ok: true }; },
    async saveRecording(id, audio) { const url = URL.createObjectURL(audio); recording(id, url); return { ok: true, url, transcript: null }; },
    async deleteRecording(id) { recording(id); return { ok: true }; },
  };

  const restart = () => { setSaved(START); setLetter(null); setRound(round + 1); go(0); };

  return (
    <>
      <div className="wrap no-print">
        <div className="row" style={{ justifyContent: "space-between", paddingTop: "2rem" }}>
          <p>Demo with made-up people. Nothing is sent or saved.</p>
          <button className="text-button" onClick={restart}>Start again</button>
        </div>
        <nav className="tabs" style={{ marginTop: "0.5rem" }} aria-label="Demo steps">
          {STEPS.map((label, i) => <button key={label} aria-current={step === i ? "step" : undefined} onClick={() => go(i)}>{label}</button>)}
        </nav>
      </div>
      <div className={`demo-stage${step === 2 && letter ? " letter-page" : ""}`}>
        <div className="wrap" style={step === 2 && letter ? undefined : { maxWidth: "54rem" }}>
          {step === 0 && (
            <div className="stack">
              <h1>{saved.status === "approved" ? `${SAMPLE.refereeName} approved ${student}'s letter` : `${student} needs a reference`}</h1>
              {saved.status === "approved" ? <><p>{student} gets a link to send with each application.</p><button className="button" onClick={() => go(2)}>Open it as an employer</button></> : <>
                <p>{student} worked at a library last summer and is applying for a job as a {SAMPLE.targetRole.toLowerCase()}. Next step: ask {SAMPLE.refereeName}, who managed the branch.</p>
                <p className="notice">Note to {referee}: {SAMPLE.highlight}</p>
                <button className="button" onClick={() => go(1)}>Open {referee}&apos;s invitation</button></>}
            </div>
          )}
          {step === 1 && <>
            <RefereeDesk key={round} initial={saved} actions={actions} />
            {letter && <div className="panel"><button className="button" onClick={() => go(2)}>Open it as an employer</button></div>}
          </>}
          {step === 2 && (letter ? <LetterSheet view={letter} /> : (
            <div className="stack"><h1>Nothing to read yet</h1><p>Employers can&apos;t see a letter until the referee approves it.</p><button className="button" onClick={() => go(1)}>Go to the referee&apos;s page</button></div>
          ))}
        </div>
      </div>
    </>
  );
}
