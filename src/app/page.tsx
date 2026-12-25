import Link from "next/link";
import { AnnotatedLetter } from "@/components/annotated-letter";
import { Postmark } from "@/components/mark";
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
            <Link className="button big" href="/demo">Try the demo</Link>
            <p className="muted">No sign-up. It takes about a minute.</p>
          </div>
          <figure className="hero-letter">
            <div className="sheet">
              <AnnotatedLetter letter={draftToText(SAMPLE_DRAFT)} draft={SAMPLE_DRAFT} answers={SAMPLE_ANSWERS} candidateName={SAMPLE.candidateName}>
                <p className="signature"><span className="hand">{SAMPLE.refereeName}</span>{SAMPLE.refereeTitle}, {SAMPLE.refereeOrg}</p>
                <Postmark date={SAMPLE_SIGNED} />
              </AnnotatedLetter>
            </div>
            <figcaption>Choose a sentence to see what Ruth said in her own words.</figcaption>
          </figure>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>What each person does</h2>
          <ol className="route">
            <li><h3>You ask</h3><p>Pick a manager, teacher or coach who has seen you work. Add a line about what you did together, so they remember.</p></li>
            <li><h3>They answer and sign</h3><p>They type or talk through a few questions, then change anything in the letter that sounds wrong. They can say no, or take it back later.</p></li>
            <li><h3>The employer reads it</h3><p>Your link opens the signed letter. They don&apos;t need an account, and they can see who signed it and when.</p></li>
          </ol>
        </div>
      </section>
    </>
  );
}
