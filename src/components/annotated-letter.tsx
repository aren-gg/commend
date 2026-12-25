"use client";

import { Fragment, useState } from "react";
import { noteSources } from "@/lib/letter";
import { ask, QUESTIONS } from "@/lib/questions";
import type { Answers, DraftSentence } from "@/lib/types";

interface Props {
  letter: string;
  draft: DraftSentence[];
  answers: Answers;
  candidateName: string;
  children?: React.ReactNode;
}

/** A letter whose sentences each point back to the referee's answer. */
export function AnnotatedLetter({ letter, draft, answers, candidateName, children }: Props) {
  const paragraphs = noteSources(letter, draft);
  const [active, setActive] = useState("0-0");
  const [p, s] = active.split("-").map(Number);
  const source = paragraphs[p]?.[s]?.source;
  const question = QUESTIONS.find((q) => q.id === source);
  const note = (
    <>
      <span className="note-q">{question ? ask(question.label, candidateName) : "Changed by hand"}</span>
      {source && <span className="note-a">{answers[source]}</span>}
    </>
  );
  return (
    <div className="annotated">
      <div className="letter">
        {paragraphs.map((sentences, i) => (
          <p key={i}>
            {sentences.map((sentence, j) => (
              <Fragment key={j}>
                <button type="button" className="sentence" aria-pressed={active === `${i}-${j}`} onClick={() => setActive(`${i}-${j}`)}>
                  {sentence.text}
                </button>{" "}
                {/* On phones the note opens under its sentence. On wider screens it sits in the margin. */}
                {active === `${i}-${j}` && <span className="note inline" aria-live="polite">{note}</span>}
              </Fragment>
            ))}
          </p>
        ))}
        {children}
      </div>
      <aside className="note margin" aria-live="polite">{note}</aside>
    </div>
  );
}
