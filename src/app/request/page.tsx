import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { RequestDesk } from "@/components/request-desk";
import { RequestForm } from "@/components/request-form";
import { canEmail, canUseAi, config } from "@/lib/config";

export const metadata: Metadata = { title: "Ask for a reference" };

export default async function RequestPage() {
  await connection(); // Settings are read when the page is opened, not when it is built.
  return (
    <div className="page narrow"><div className="wrap">
      <div className="stack">
        <h1>Ask for a reference</h1>
        {config.isLive
          ? <p>{canUseAi() ? "Tell the helper what you need" : "Fill this in"} and you&apos;ll get a link to send to someone who has seen you work. It helps to tell them first.</p>
          : <><p>This site only runs the demo, so you can&apos;t send a real request from here. The demo shows you every step.</p><Link className="button" href="/demo">Try the demo</Link></>}
      </div>
      {config.isLive && (canUseAi() ? <RequestDesk emailReady={canEmail()} /> : <RequestForm emailReady={canEmail()} />)}
    </div></div>
  );
}
