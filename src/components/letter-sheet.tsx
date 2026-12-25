import type { LetterView } from "@/lib/types";
import { longDate, Postmark } from "./mark";
import { PrintButton } from "./small-buttons";

const PERSONAL = ["gmail.com", "outlook.com", "hotmail.com", "yahoo.com", "icloud.com", "proton.me", "protonmail.com", "live.com", "aol.com"];

export function LetterSheet({ view }: { view: LetterView }) {
  const personal = PERSONAL.includes(view.refereeEmailDomain);
  return (
    <div className="letter-layout">
      <article className="sheet">
        <div className="letter-head">
          <h1>A reference for {view.candidateName}</h1>
          <Postmark date={view.approvedAt} />
        </div>
        <div className="letter">
          {view.letter.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
          <p className="signature"><span className="hand">{view.refereeName}</span>{view.refereeName}<br />{view.refereeTitle}, {view.refereeOrg}</p>
        </div>
      </article>
      <aside className="aside">
        {view.recordings.length > 0 && (
          <section className="no-print"><h2>In their own voice</h2>
            {view.recordings.map((r) => <figure key={r.url}><figcaption>{r.question}</figcaption><audio controls preload="none" src={r.url} aria-label={r.question} /></figure>)}
          </section>
        )}
        <section><h2>Where this came from</h2>
          <p>{view.refereeName} approved this letter on {longDate(view.approvedAt)}. {view.draftedBy === "ai" ? "AI arranged their answers into a letter for them to check." : "It was put together from their written answers."}</p>
        </section>
        <section><h2>How they were reached</h2>
          <p>{view.delivery === "email"
            ? `Commend emailed the invitation straight to an address at ${view.refereeEmailDomain}. The student never saw that link.`
            : `The student passed on the invitation, so Commend can't tell who opened it. The address they gave is at ${view.refereeEmailDomain}.`}
            {personal && " That's a personal email service, not an organisation's."}</p>
        </section>
        <section><h2>What we didn&apos;t check</h2><p>Commend doesn&apos;t confirm identity or employment.{view.refereeEmail && <> The referee is happy to be contacted at <a href={`mailto:${view.refereeEmail}`}>{view.refereeEmail}</a>.</>}</p></section>
        <div className="no-print"><PrintButton /></div>
      </aside>
    </div>
  );
}
