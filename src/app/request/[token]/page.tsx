import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { longDate } from "@/components/mark";
import { DeleteButton, LinkBox } from "@/components/small-buttons";
import { studentView } from "@/server/references";

export const metadata: Metadata = { title: "Your reference", robots: { index: false } };

export default async function StudentPage({ params }: { params: Promise<{ token: string }> }) {
  const view = await studentView((await params).token);
  if (!view) notFound();
  const { refereeName } = view;
  const text = {
    invited: [`Waiting for ${refereeName}`, view.delivery === "email" ? `Commend emailed them at ${view.refereeEmail}. Reload this page to see changes.` : "Copy this link and send it to them in a text or an email. It's for them to fill in, so don't open it yourself. Come back to this page to see when they've signed."],
    drafted: [`${refereeName} is working on it`, "They've started. You'll see the letter here once they approve it."],
    approved: [`${refereeName} approved your letter`, "Send this link with your application. Anyone who has it can read the letter."],
    declined: [`${refereeName} declined`, "It happens, often because of time or company rules. Try asking someone else."],
    withdrawn: [`${refereeName} withdrew the letter`, "The link you shared has stopped working. Talk to them before you ask again."],
  }[view.status];
  return (
    <div className="page narrow"><div className="wrap">
      <div className="stack">
        <h1>{text[0]}</h1>
        <p>{text[1]}</p>
        {view.inviteUrl && <LinkBox label={`Link for ${refereeName}`} url={view.inviteUrl} />}
        {view.letterUrl && <><LinkBox label="Link for employers" url={view.letterUrl} /><a href={view.letterUrl}>Read the letter</a></>}
      </div>
      <div className="panel">
        <h2>Keep this page</h2>
        <p>Bookmark it or save the link. It&apos;s the only way back, and anyone who has it can delete the reference.</p>
        <p>Commend deletes everything on {longDate(view.deletedOn)}. You can delete it sooner.</p>
        <DeleteButton token={(await params).token} />
      </div>
    </div></div>
  );
}
