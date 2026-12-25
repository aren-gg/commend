"use server";

import { headers } from "next/headers";
import * as references from "@/server/references";
import type { AnswerInput, ApproveInput } from "@/lib/types";

// Each function checks the signed token it is given, so none of these trust the page that called them.

const client = async () => (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";

export async function createRequestAction(input: unknown) {
  return references.createRequest(input, await client());
}
export async function studentChatAction(input: unknown) {
  return references.studentChat(input, await client());
}
export async function refereeChatAction(token: string, input: unknown) {
  return references.refereeChat(token, input);
}
export async function deleteRequestAction(token: string) {
  return references.deleteRequest(token);
}
export async function saveAnswersAction(token: string, input: AnswerInput) {
  return references.saveAnswers(token, input);
}
export async function approveAction(token: string, input: ApproveInput) {
  return references.approve(token, input);
}
export async function declineAction(token: string) {
  return references.decline(token);
}
export async function withdrawAction(token: string) {
  return references.withdraw(token);
}
