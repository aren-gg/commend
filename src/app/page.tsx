import Link from "next/link";
import { AnnotatedLetter } from "@/components/annotated-letter";
import { AskMessage } from "@/components/ask-message";
import { Postmark } from "@/components/mark";
import { config } from "@/lib/config";
import { draftToText } from "@/lib/letter";
import { SAMPLE, SAMPLE_ANSWERS, SAMPLE_DRAFT, SAMPLE_SIGNED } from "@/lib/sample";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="hero-copy stack">
            <h1>Make it easy for your old boss to vouch for you</h1>
            <p className="lead">Writing a reference from scratch is a chore, so it gets put off. With Commend, they answer a few short questions and sign the letter. You get a link to send with your job applications.</p>
            <div className="row">
              <Link className="button big" href="/demo">Try the demo</Link>
              {config.isLive && <Link className="button big quiet" href="/request">Ask for a real reference</Link>}
            </div>
          </div>
          <figure className="hero-letter">
            <div className="sheet">
              <AnnotatedLetter letter={draftToText(SAMPLE_DRAFT)} draft={SAMPLE_DRAFT} answers={SAMPLE_ANSWERS} candidateName={SAMPLE.candidateName}>
                <p className="signature"><span className="hand">{SAMPLE.refereeName}</span>{SAMPLE.refereeTitle}, {SAMPLE.refereeOrg}</p>
                <Postmark date={SAMPLE_SIGNED} />
              </AnnotatedLetter>
            </div>
          </figure>
        </div>
      </section>

      <section className="section">
        <div className="wrap"><AskMessage /></div>
      </section>
    </>
  );
}
