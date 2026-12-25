import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { longDate } from "@/components/mark";
import { firstName } from "@/lib/questions";
import { DeleteButton, InviteMessage, LinkBox } from "@/components/small-buttons";
import { studentView } from "@/server/references";

export const metadata: Metadata = { title: "Your reference", robots: { index: false } };

export default async function StudentPage({ params }: { params: Promise<{ token: string }> }) {
  const view = await studentView((await params).token);
  if (!view) notFound();
  const { refereeName } = view;
  const text = {
    invited: [`Waiting for ${refereeName}`, view.delivery === "email" ? `Commend emailed them at ${view.refereeEmail}. Reload this page to see changes.` : "Your message is ready. Copy it and send it in a text or an email. The link is for them to fill in, so don't open it yourself. Come back to this page to see when they've signed."],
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
        {view.inviteUrl && view.status === "invited" && <InviteMessage text={[
          `Hi ${firstName(refereeName)}, it's ${view.candidateName}. I'm applying for a job (${view.targetRole}), and I'd love to have you as a reference.`,
          view.highlight && `In case it helps you remember: ${view.highlight}`,
          `It only takes a few minutes. You answer a few questions, and it writes the letter for you to check:\n${view.inviteUrl}`,
          "If you're busy or would rather not, that's completely fine. Thank you!",
        ].filter(Boolean).join("\n\n")} />}
        {view.inviteUrl && view.status !== "invited" && <LinkBox label={`Link for ${refereeName}`} url={view.inviteUrl} />}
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
