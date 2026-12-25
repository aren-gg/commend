import Link from "next/link";
import { AnnotatedLetter } from "@/components/annotated-letter";
import { draftToText } from "@/lib/letter";
import { SAMPLE, SAMPLE_ANSWERS, SAMPLE_DRAFT } from "@/lib/sample";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="hero-copy stack">
            <h1>Someone out there knows you do good work</h1>
            <p className="lead">Ask them for a reference. They answer a few questions, approve the letter, and you send employers one private link.</p>
            <div className="row">
              <Link className="button" href="/request">Ask for a reference</Link>
              <Link href="/demo">Try the demo</Link>
            </div>
          </div>
          <figure className="hero-letter">
            <div className="sheet">
              <AnnotatedLetter letter={draftToText(SAMPLE_DRAFT)} draft={SAMPLE_DRAFT} answers={SAMPLE_ANSWERS} candidateName={SAMPLE.candidateName}>
                <p className="signature"><span className="hand">{SAMPLE.refereeName}</span>{SAMPLE.refereeTitle}, {SAMPLE.refereeOrg}</p>
              </AnnotatedLetter>
            </div>
            <figcaption>An example with made-up people. Select a sentence to see what the referee actually said.</figcaption>
          </figure>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>How a reference travels</h2>
          <ol className="route">
            <li><h3>You ask</h3><p>Name a manager, teacher or teammate who has seen your work. Commend emails them, or you send the link yourself.</p></li>
            <li><h3>They answer</h3><p>Up to five questions, typed or spoken. Commend arranges the answers into a letter, which they can edit.</p></li>
            <li><h3>They approve it</h3><p>Only then does it get its postmark and a link you can share. Employers can read it without an account.</p></li>
          </ol>
        </div>
      </section>

      <section className="section air">
        <div className="wrap split">
          <h2>If you were asked for a reference</h2>
          <dl className="facts">
            <div><dt>You have the last word</dt><dd>Nothing is shared until you approve it. You can rewrite any line first, or decline.</dd></div>
            <div><dt>You can take it back</dt><dd>Withdraw your letter whenever you like, and every link to it stops working.</dd></div>
            <div><dt>The student can read it</dt><dd>They share the letter, so they see it too. We tell you this before you write.</dd></div>
          </dl>
        </div>
      </section>

      <section className="section">
        <div className="wrap split">
          <h2>If you were sent a letter</h2>
          <dl className="facts">
            <div><dt>A person wrote the answers</dt><dd>AI can help arrange them into a letter. The letter says when it did.</dd></div>
            <div><dt>You can see how the referee was reached</dt><dd>Each letter says whether Commend emailed the referee directly or the student passed on the link, and shows the referee&apos;s email domain.</dd></div>
            <div><dt>It isn&apos;t a background check</dt><dd>Commend doesn&apos;t confirm employment or identity. Contact the organisation if you need that.</dd></div>
          </dl>
        </div>
      </section>
    </>
  );
}
