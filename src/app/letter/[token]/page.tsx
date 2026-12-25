import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LetterSheet } from "@/components/letter-sheet";
import { letterView } from "@/server/references";

export const metadata: Metadata = { title: "Reference letter", robots: { index: false } };

export default async function LetterPage({ params }: { params: Promise<{ token: string }> }) {
  const view = await letterView((await params).token);
  if (!view) notFound();
  return <div className="page letter-page"><div className="wrap"><LetterSheet view={view} /></div></div>;
}
