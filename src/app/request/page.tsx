import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { RequestForm } from "@/components/request-form";
import { canEmail, config } from "@/lib/config";

export const metadata: Metadata = { title: "Ask for a reference" };

export default async function RequestPage() {
  await connection(); // Settings are read when the page is opened, not when it is built.
  return (
    <div className="page narrow"><div className="wrap">
      <div className="stack">
        <h1>Ask for a reference</h1>
        {config.isLive
          ? <p>Choose someone who has seen you work and would say yes. It helps to tell them first.</p>
          : <><p>This copy of Commend is a showcase, so it doesn&apos;t send real requests. The demo has every step.</p><Link className="button" href="/demo">Try the demo</Link></>}
      </div>
      {config.isLive && <RequestForm emailReady={canEmail()} />}
    </div></div>
  );
}
