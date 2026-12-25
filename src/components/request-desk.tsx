"use client";

import { useState } from "react";
import { studentChatAction } from "@/app/actions";
import { missing, NO_STUDENT_FIELDS } from "@/lib/helper";
import { HelperChat } from "./helper-chat";
import { RequestForm } from "./request-form";

/** Tell the helper what you need, then check the form it filled in. */
export function RequestDesk({ emailReady }: { emailReady: boolean }) {
  const [fields, setFields] = useState(NO_STUDENT_FIELDS);
  const [showForm, setShowForm] = useState(false);
  const ready = missing(fields).length === 0;
  if (showForm) return <RequestForm emailReady={emailReady} initial={fields} />;
  return (
    <>
      <HelperChat
        greeting="Who do you want a reference from, and what job is it for? Tell me your name too. You can write it however you like."
        placeholder="For example: I'm Amara, going for a design job, and I want to ask my old boss Ruth"
        fields={fields} send={studentChatAction} onFields={setFields} fallback="fill in the form yourself"
      />
      {ready
        ? <div className="panel"><h2>Check this, then get your link</h2><RequestForm key={JSON.stringify(fields)} emailReady={emailReady} initial={fields} /></div>
        : <button type="button" className="text-button" onClick={() => setShowForm(true)}>I&apos;d rather fill in a form</button>}
    </>
  );
}
