"use client";

import { approveAction, declineAction, saveAnswersAction, withdrawAction } from "@/app/actions";
import type { RefereeView } from "@/lib/types";
import { RefereeDesk } from "./referee-desk";

/** The referee's page connected to the server. The demo uses the same desk with in-browser actions. */
export function LiveRefereeDesk({ token, initial, canRecord }: { token: string; initial: RefereeView; canRecord: boolean }) {
  const recording = (question: string) => `/api/recordings/${token}/${question}`;
  return (
    <RefereeDesk
      initial={initial}
      canRecord={canRecord}
      actions={{
        save: (input) => saveAnswersAction(token, input),
        approve: (input) => approveAction(token, input),
        decline: () => declineAction(token),
        withdraw: () => withdrawAction(token),
        async saveRecording(question, audio) {
          const response = await fetch(recording(question), { method: "PUT", headers: { "Content-Type": audio.type }, body: audio });
          const result = await response.json();
          return result.ok ? { ...result, url: `${recording(question)}?v=${Date.now()}` } : result;
        },
        async deleteRecording(question) {
          return (await fetch(recording(question), { method: "DELETE" })).json();
        },
      }}
    />
  );
}
