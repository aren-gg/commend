"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page narrow"><div className="wrap stack">
      <h1>This page didn&apos;t load</h1>
      <p>Anything you already saved is safe. Try again in a moment.</p>
      <button className="button" onClick={reset}>Try again</button>
    </div></div>
  );
}
