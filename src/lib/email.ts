import { Resend } from "resend";
import { canEmail, config } from "./config";

async function send(to: string, subject: string, text: string): Promise<boolean> {
  if (!canEmail()) return false;
  try {
    const { error } = await new Resend(config.resendKey).emails.send({ from: config.emailFrom, to, subject, text });
    if (error) console.error("Email failed", error.name, error.message);
    return !error;
  } catch (error) {
    console.error("Email failed", error instanceof Error ? error.message : "");
    return false;
  }
}

export const sendInvite = (r: { refereeName: string; refereeEmail: string; candidateName: string; targetRole: string }, url: string) =>
  send(
    r.refereeEmail,
    `${r.candidateName} asked you for a reference`,
    `Hi ${r.refereeName},

${r.candidateName} is applying for a role (${r.targetRole}) and named you as someone who knows their work.

You answer up to five short questions by typing or talking. Commend turns your answers into a letter, and nobody sees it until you approve it.

Write or decline the reference:
${url}

This link is only for you. If you don't know ${r.candidateName}, you can decline or ignore this email.

Commend`,
  );

export const sendApproved = (r: { candidateEmail: string; refereeName: string }, url: string) =>
  send(
    r.candidateEmail,
    `${r.refereeName} approved your reference`,
    `${r.refereeName} approved your reference. You can read it and copy the link for employers here:
${url}

Keep this link private. Anyone who has it can delete the reference.

Commend`,
  );
