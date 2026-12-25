import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveRefereeDesk } from "@/components/live-referee-desk";
import { canTranscribe, canUseAi } from "@/lib/config";
import { refereeView } from "@/server/references";

export const metadata: Metadata = { title: "Write a reference", robots: { index: false } };
/** Drafting may try two AI models before falling back. */
export const maxDuration = 60;

export default async function RefereePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const view = await refereeView(token);
  if (!view) notFound();
  return <div className="page narrow"><div className="wrap" style={{ maxWidth: "54rem" }}><LiveRefereeDesk canChat={canUseAi()} canRecord={canTranscribe()} token={token} initial={view} /></div></div>;
}
