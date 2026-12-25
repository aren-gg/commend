"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_MESSAGE, MAX_MESSAGES, type ChatMessage } from "@/lib/helper";
import type { Result } from "@/lib/types";

interface Props<F> {
  greeting: string;
  placeholder: string;
  fields: F;
  send: (input: { messages: ChatMessage[]; fields: F }) => Promise<Result<{ reply: string; fields: F }>>;
  onFields: (fields: F) => void;
  /** What to do instead when the helper isn't working. */
  fallback: string;
}

/** Say it in your own words, and the helper fills in the form. */
export function HelperChat<F>({ greeting, placeholder, fields, send, onFields, fallback }: Props<F>) {
  const [messages, setMessages] = useState<ChatMessage[]>([{ from: "helper", text: greeting }]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages, busy]);

  async function submit() {
    const text = draft.trim();
    if (!text || busy) return;
    const next: ChatMessage[] = [...messages, { from: "person", text }];
    setMessages(next);
    setDraft("");
    setError("");
    setBusy(true);
    const result = await send({ messages: next.slice(-MAX_MESSAGES), fields }).catch(() => ({ ok: false as const, error: "That didn't send. Check your connection." }));
    setBusy(false);
    if (result.ok) {
      setMessages([...next, { from: "helper", text: result.reply.slice(0, MAX_MESSAGE) }]);
      onFields(result.fields);
    } else {
      // Give them their words back, so nothing has to be typed twice.
      setMessages(messages);
      setDraft(text);
      setError(`${result.error} Try again, or ${fallback}.`);
    }
    input.current?.focus({ preventScroll: true });
  }

  return (
    <div className="chat">
      <div className="chat-log" ref={log} role="log" aria-label="Conversation with the helper" tabIndex={0}>
        {messages.map((m, i) => <p key={i} className={m.from}><span className="sr">{m.from === "person" ? "You: " : "Helper: "}</span>{m.text}</p>)}
        {busy && <p className="helper">Reading that…</p>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="chat-box" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <label className="sr" htmlFor="chat-input">Your message</label>
        <textarea id="chat-input" ref={input} className="input" rows={2} maxLength={MAX_MESSAGE} placeholder={placeholder} value={draft} onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void submit(); } }} />
        <button className="button" disabled={busy || !draft.trim()}>Send</button>
      </form>
      <p className="hint">The helper is AI. An AI service reads what you type here so it can reply.</p>
    </div>
  );
}
