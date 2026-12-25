import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteButton, LinkBox } from "@/components/small-buttons";
import { studentView } from "@/server/references";

export const metadata: Metadata = { title: "Your reference", robots: { index: false } };

export default async function StudentPage({ params }: { params: Promise<{ token: string }> }) {
  const view = await studentView((await params).token);
  if (!view) notFound();
  const { refereeName } = view;
  const text = {
    invited: [`Waiting for ${refereeName}`, view.delivery === "email" ? `Commend emailed them at ${view.refereeEmail}. Reload this page to see changes.` : "Send them the link below. It lets them write the reference, so don't open it for them."],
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
        <p>Bookmark it: this address is the only way back, and anyone who has it can delete the reference.</p>
        <DeleteButton token={(await params).token} />
      </div>
    </div></div>
  );
}
