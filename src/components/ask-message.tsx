"use client";

import { useRef, useState } from "react";
import { looksLikeName, looksLikeText, tidyName } from "@/lib/tidy";

const FIELDS = [
  { id: "boss", label: "Their name", example: "Ruth", max: 40 },
  { id: "work", label: "Something you did together", example: "the booking form", max: 120 },
  { id: "you", label: "Your name", example: "Amara", max: 40 },
] as const;
type Field = (typeof FIELDS)[number]["id"];

/** A message for asking someone to be a reference. It stays in the browser. */
export function AskMessage() {
  const [values, setValues] = useState<Record<Field, string>>({ boss: "", work: "", you: "" });
  const [status, setStatus] = useState("");
  const message = useRef<HTMLDivElement>(null);
  const blank = (id: Field) => values[id].trim() || <mark>{FIELDS.find((f) => f.id === id)!.label.toLowerCase()}</mark>;

  async function copy() {
    const empty = FIELDS.find((f) => !values[f.id].trim());
    if (empty) {
      document.getElementById(`ask-${empty.id}`)?.focus();
      return setStatus(`Fill in "${empty.label}" first.`);
    }
    const odd = FIELDS.find((f) => !(f.id === "work" ? looksLikeText : looksLikeName)(values[f.id].trim()));
    if (odd) {
      document.getElementById(`ask-${odd.id}`)?.focus();
      return setStatus(`Check "${odd.label}". It doesn't look like ${odd.id === "work" ? "real words" : "a real name"}.`);
    }
    const text = [...message.current!.children].map((p) => p.textContent).join("\n\n");
    await navigator.clipboard.writeText(text).then(
      () => setStatus("Copied. Now paste it into a text or an email."),
      () => setStatus("Your browser blocked copying. Select the message and copy it yourself."),
    );
  }

  return (
    <div className="ask">
      <div className="stack wide">
        <h2>Not sure how to ask? Send them this</h2>
        {FIELDS.map((f) => (
          <div className="field" key={f.id}>
            <label htmlFor={`ask-${f.id}`}>{f.label}</label>
            <input id={`ask-${f.id}`} className="input" autoComplete="off" maxLength={f.max} placeholder={`For example, ${f.example}`} value={values[f.id]}
              onChange={(e) => { setValues({ ...values, [f.id]: e.target.value }); setStatus(""); }}
              onBlur={f.id === "work" ? undefined : () => setValues((v) => ({ ...v, [f.id]: tidyName(v[f.id]) }))} />
          </div>
        ))}
      </div>
      <div className="stack wide">
        <div className="message" ref={message}>
          <p>Hi {blank("boss")},</p>
          <p>It&apos;s {blank("you")}. I&apos;m applying for jobs, and I&apos;d love to have you as a reference. You might remember {blank("work")}.</p>
          <p>A few sentences about what I was like to work with would really help. If you&apos;re busy or would rather not, that&apos;s completely fine.</p>
          <p>Thank you, {blank("you")}</p>
        </div>
        <button type="button" className="button big" onClick={copy}>Copy message</button>
        <p role="status">{status}</p>
      </div>
    </div>
  );
}
