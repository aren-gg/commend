import type { LetterView } from "@/lib/types";
import { longDate, Postmark } from "./mark";
import { PrintButton } from "./small-buttons";

const PERSONAL = ["gmail.com", "outlook.com", "hotmail.com", "yahoo.com", "icloud.com", "proton.me", "protonmail.com", "live.com", "aol.com"];

export function LetterSheet({ view, demo = false }: { view: LetterView; demo?: boolean }) {
  const personal = PERSONAL.includes(view.refereeEmailDomain);
  return (
    <div className="letter-layout">
      <article className="sheet">
        <div className="letter-head">
          <h1>A reference for {view.candidateName}</h1>
          <Postmark date={view.approvedAt} lands={demo} />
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
        <section><h2>About this letter</h2>
          <p>{view.refereeName} signed it on {longDate(view.approvedAt)}. {view.draftedBy === "ai" ? "AI turned their answers into sentences for them to check." : "It was put together from their written answers."}</p>
          <p>{view.delivery === "email"
            ? `Commend emailed them directly, at an address ending in ${view.refereeEmailDomain}.`
            : `${view.candidateName} passed on the invitation, so Commend can't tell who opened it. The address they gave ends in ${view.refereeEmailDomain}.`}
            {personal && " That's a personal email service, not an organisation's."}</p>
          <p>Commend doesn&apos;t check who people are or where they worked.{view.refereeEmail && <> You can contact {view.refereeName} at <a href={`mailto:${view.refereeEmail}`}>{view.refereeEmail}</a>.</>}</p>
        </section>
        {!demo && <div className="no-print"><PrintButton /></div>}
      </aside>
    </div>
  );
}
