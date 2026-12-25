"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createRequestAction } from "@/app/actions";
import { NO_STUDENT_FIELDS } from "@/lib/helper";
import { tidyName, tidyRole } from "@/lib/tidy";

export function RequestForm({ emailReady, initial = NO_STUDENT_FIELDS }: { emailReady: boolean; initial?: typeof NO_STUDENT_FIELDS }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  return (
    <form className="form" onSubmit={(e) => {
      e.preventDefault();
      const input = Object.fromEntries(new FormData(e.currentTarget));
      setError("");
      start(async () => {
        const result = await createRequestAction(input).catch(() => ({ ok: false as const, error: "The request wasn't sent. Check your connection and try again." }));
        if (result.ok) router.push(`/request/${result.token}`);
        else setError(result.error);
      });
    }}>
      <fieldset><legend>About you</legend>
        <Field name="candidateName" label="Your name" autoComplete="name" autoCapitalize="words" maxLength={80} defaultValue={initial.candidateName} tidy={tidyName} />
        {emailReady && <Field name="candidateEmail" label="Your email" type="email" autoComplete="email" maxLength={200} />}
        <Field name="targetRole" label="Role you're applying for" maxLength={80} defaultValue={initial.targetRole} tidy={tidyRole} />
      </fieldset>
      <fieldset><legend>Who knows your work?</legend>
        <div className="pair">
          <Field name="refereeName" label="Their name" autoComplete="off" autoCapitalize="words" maxLength={80} defaultValue={initial.refereeName} tidy={tidyName} />
          <Field name="refereeEmail" label="Their email" type="email" autoComplete="off" maxLength={200} defaultValue={initial.refereeEmail} hint="Employers see only the part after the @, unless they agree to share it. A work address looks better." />
        </div>
        <div className="field"><label htmlFor="highlight">What did you do together? (optional)</label>
          <textarea id="highlight" name="highlight" className="input" maxLength={400} defaultValue={initial.highlight} placeholder="The project we did together last spring" /></div>
      </fieldset>
      {emailReady ? <fieldset><legend>How should they get it?</legend>
        <label className="choice"><input type="radio" name="delivery" value="email" defaultChecked /><span><span className="label">Commend emails them</span><br />Employers can see that it went straight to them.</span></label>
        <label className="choice"><input type="radio" name="delivery" value="link" /><span><span className="label">I&apos;ll send the link myself</span><br />Employers will see that you passed the link on.</span></label>
      </fieldset> : <input type="hidden" name="delivery" value="link" />}
      {error && <p className="error" role="alert">{error}</p>}
      <div><button className="button big" disabled={busy}>{busy ? "Making your link…" : emailReady ? "Create request" : "Get my link"}</button></div>
      <p className="muted">Commend saves what you both write so the links work, and deletes it after six months. You can delete it sooner. Anyone who has a link can open it, so only share it with people you trust.</p>
    </form>
  );
}

/** Tidies what was typed when they leave the box, so they can see it and change it back. */
function Field({ name, label, hint, tidy, ...input }: { name: string; label: string; hint?: string; tidy?: (text: string) => string } & React.ComponentProps<"input">) {
  return <div className="field"><label htmlFor={name}>{label}</label><input id={name} name={name} className="input" required aria-describedby={hint ? `${name}-hint` : undefined} onBlur={tidy && ((e) => { e.target.value = tidy(e.target.value); })} {...input} />{hint && <span className="hint" id={`${name}-hint`}>{hint}</span>}</div>;
}
