"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { draftToText, draftVerbatim } from "@/lib/letter";
import { firstName, QUESTIONS } from "@/lib/questions";
import { SAMPLE, SAMPLE_ANSWERS, SAMPLE_DRAFT } from "@/lib/sample";
import type { LetterView, RefereeView } from "@/lib/types";
import { LetterSheet } from "./letter-sheet";
import { RefereeDesk, type RefereeActions } from "./referee-desk";

const START: RefereeView = { ...SAMPLE, status: "invited", answers: SAMPLE_ANSWERS, draft: [], draftedBy: null, letter: "", recordings: {} };
const student = firstName(SAMPLE.candidateName);
const referee = firstName(SAMPLE.refereeName);
const STEPS = [
  `You're ${student}, and you need a reference`,
  `Now you're ${referee}, ${student}'s old manager`,
  `You're still ${referee}. Check the letter`,
  "Now you're the employer",
];
const unavailable = async () => ({ ok: false as const, error: "This isn't part of the demo." });

/** The real screens running on sample data, one step at a time. Nothing leaves the browser. */
export function Demo() {
  const [step, setStep] = useState(0);
  const [letter, setLetter] = useState<LetterView | null>(null);
  const who = useRef<HTMLParagraphElement>(null);
  const moved = useRef(false);

  // Start each step at the top, and tell screen readers who they are now.
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    who.current?.focus({ preventScroll: true });
  }, [step]);

  const go = (next: number) => { moved.current = true; setStep(next); };

  const actions: RefereeActions = {
    async save({ answers }) {
      const untouched = QUESTIONS.every((q) => answers[q.id] === SAMPLE_ANSWERS[q.id]);
      const draft = untouched ? SAMPLE_DRAFT : draftVerbatim(answers);
      return { ok: true, draft, draftedBy: untouched ? "ai" : "verbatim", letter: draftToText(draft) };
    },
    async approve(input) {
      if (!input.letter.trim()) return { ok: false, error: "The letter is empty. Write something, or go back to your answers." };
      setLetter({
        ...SAMPLE, letter: input.letter.trim(), approvedAt: new Date().toISOString(), draftedBy: input.draftedBy,
        delivery: "email", refereeEmailDomain: "fernhill-library.example", refereeEmail: null, recordings: [],
      });
      go(3);
      return { ok: true };
    },
    decline: unavailable, withdraw: unavailable, saveRecording: unavailable, deleteRecording: unavailable,
  };

  return (
    <div className={`demo${step === 3 ? " letter-page" : ""}`}>
      <div className="wrap" style={step === 3 ? undefined : { maxWidth: "46rem" }}>
        <div className="demo-top">
          <ol className="progress" aria-hidden="true">{STEPS.map((s, i) => <li key={s} className={i <= step ? "done" : undefined} />)}</ol>
          <p ref={who} tabIndex={-1}><span className="muted">Step {step + 1} of 4</span><br /><strong>{STEPS[step]}</strong></p>
        </div>
        {step === 0 && (
          <div className="stack">
            <h1>Ask {referee} for a reference</h1>
            <p>You worked for {referee} at a library last summer. Now you&apos;re applying for a job, and you&apos;d like {referee} to say a few words about you.</p>
            <div className="message"><p>Hi {referee}, I&apos;m applying for a design job. Could you write me a reference about the booking form I fixed last summer?</p><p className="hand">{student}</p></div>
            <button className="button big" onClick={() => go(1)}>Send it to {referee}</button>
            <p className="muted">This is only practice. Nothing gets sent, and the people are made up.</p>
          </div>
        )}
        {(step === 1 || step === 2) && <RefereeDesk demo initial={START} actions={actions} onStage={(stage) => go(stage === "review" ? 2 : 1)} onLeave={() => go(0)} />}
        {step === 3 && letter && (
          <>
            <LetterSheet demo view={letter} />
            <div className="stack demo-end">
              <h2>That&apos;s everything</h2>
              <p>{student} sent this letter with a job application, and {referee} only had to answer three questions.</p>
              <div className="row"><button className="button big" onClick={() => { setLetter(null); go(0); }}>Start again</button><Link href="/">Back to the home page</Link></div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
