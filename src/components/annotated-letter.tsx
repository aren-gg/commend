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
  return (
    <div className="annotated">
      <div className="letter">
        {paragraphs.map((sentences, i) => (
          <p key={i}>
            {sentences.map((sentence, j) => (
              <Fragment key={j}>
                {/* A span, because buttons can't wrap mid-line like text. */}
                <span role="button" tabIndex={0} className="sentence" aria-pressed={active === `${i}-${j}`} onClick={() => setActive(`${i}-${j}`)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActive(`${i}-${j}`); } }}>
                  {sentence.text}
                </span>{" "}
              </Fragment>
            ))}
          </p>
        ))}
        {children}
      </div>
      <aside className="note" aria-live="polite">
        <p className="note-q">{question ? ask(question.label, candidateName) : "Edited by the referee"}</p>
        {source && <p className="note-a">{answers[source]}</p>}
      </aside>
    </div>
  );
}
