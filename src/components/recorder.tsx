"use client";

import { useEffect, useRef, useState } from "react";
import type { Result } from "@/lib/types";

const LIMIT_SECONDS = 120;
const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];

interface Props {
  question: string;
  url?: string;
  onSave: (audio: Blob) => Promise<Result<{ url: string; transcript: string | null }>>;
  onSaved: (url: string, transcript: string | null) => void;
  onDelete: () => Promise<Result>;
  onDeleted: () => void;
}

export function Recorder({ question, url, onSave, onSaved, onDelete, onDeleted }: Props) {
  const [state, setState] = useState<"idle" | "starting" | "recording" | "saving">("idle");
  const [seconds, setSeconds] = useState(0);
  const [message, setMessage] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (state !== "recording") return;
    const started = Date.now();
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - started) / 1000);
      setSeconds(elapsed);
      if (elapsed >= LIMIT_SECONDS && recorder.current?.state === "recording") recorder.current.stop();
    }, 250);
    return () => clearInterval(timer);
  }, [state]);

  async function start() {
    setMessage("");
    const mimeType = typeof MediaRecorder === "undefined" ? undefined : TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    if (!mimeType || !navigator.mediaDevices) return setMessage("This browser can't record. Type your answer instead.");
    setState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) return stream.getTracks().forEach((t) => t.stop());
      const chunks: Blob[] = [];
      const active = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 48_000 });
      active.ondataavailable = (e) => chunks.push(e.data);
      active.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (!mounted.current) return;
        setState("saving");
        const result = await onSave(new Blob(chunks, { type: mimeType })).catch(() => ({ ok: false as const, error: "The recording wasn't saved. Check your connection and try again." }));
        if (!mounted.current) return;
        setState("idle");
        if (!result.ok) return setMessage(result.error);
        onSaved(result.url, result.transcript);
        setMessage(result.transcript ? "Recording saved. Check the text we wrote from it." : "Recording saved. Type a short version above for the letter.");
      };
      recorder.current = active;
      setSeconds(0);
      active.start();
      setState("recording");
    } catch {
      setState("idle");
      setMessage("Commend can't use the microphone. Allow it in your browser settings, or type your answer.");
    }
  }

  async function remove() {
    const result = await onDelete().catch(() => ({ ok: false as const, error: "The recording wasn't deleted. Try again." }));
    if (!result.ok) return setMessage(result.error);
    onDeleted();
    setMessage("Recording deleted.");
  }

  return (
    <div className="recorder">
      {state === "recording" ? (
        <>
          <button type="button" className="button small" onClick={() => recorder.current?.stop()}>Stop recording</button>
          <span className="live-dot" aria-hidden="true" />
          <span>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} of 2:00</span>
        </>
      ) : (
        <button type="button" className="button quiet small" onClick={start} disabled={state !== "idle"}>
          {state === "saving" ? "Saving recording…" : state === "starting" ? "Opening microphone…" : url ? "Record again" : "Say it instead"}
          <span className="sr">: {question}</span>
        </button>
      )}
      {url && state === "idle" && (
        <>
          <audio controls src={url} aria-label={`Your recording: ${question}`} />
          <button type="button" className="text-button" onClick={remove}>Delete recording</button>
        </>
      )}
      <span className="hint" role="status">{message}</span>
    </div>
  );
}
