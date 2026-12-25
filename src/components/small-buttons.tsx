"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteRequestAction } from "@/app/actions";

export function PrintButton() {
  return <button className="button quiet small" onClick={() => window.print()}>Print or save as PDF</button>;
}

export function LinkBox({ label, url }: { label: string; url: string }) {
  const [message, setMessage] = useState("");
  return (
    <div className="field" style={{ width: "100%" }}>
      <span className="label">{label}</span>
      <div className="link-box">
        <input className="input" readOnly value={url} aria-label={label} onFocus={(e) => e.target.select()} />
        <button className="button" onClick={() => navigator.clipboard.writeText(url).then(() => setMessage("Link copied."), () => setMessage("Select the link and copy it."))}>Copy link</button>
      </div>
      <span className="hint" role="status">{message}</span>
    </div>
  );
}

/** A finished message with the link in it, so all that's left is to paste it. */
export function InviteMessage({ text }: { text: string }) {
  const [status, setStatus] = useState("");
  return (
    <>
      <div className="message invite">{text}</div>
      <button className="button big" onClick={() => navigator.clipboard.writeText(text).then(() => setStatus("Copied. Now paste it into a text or an email."), () => setStatus("Your browser blocked copying. Select the message and copy it yourself."))}>Copy message</button>
      <p role="status">{status}</p>
    </>
  );
}

export function DeleteButton({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  return (
    <>
      <button className="text-button" disabled={busy} onClick={() => {
        if (!confirm("Delete this reference, including the answers, letter and recordings? You can't undo this.")) return;
        start(async () => {
          const result = await deleteRequestAction(token).catch(() => ({ ok: false as const, error: "The reference wasn't deleted. Try again." }));
          if (result.ok) router.push("/request");
          else setError(result.error);
        });
      }}>{busy ? "Deleting…" : "Delete this reference"}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}
