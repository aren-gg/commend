import { connection } from "next/server";
import { config } from "@/lib/config";
import { deleteExpired } from "@/server/references";

/** Vercel calls this once a day (see vercel.json). It only removes expired references, so it is safe for anyone to call. */
export async function GET() {
  await connection();
  if (config.isLive) await deleteExpired();
  return new Response(null, { status: 204 });
}
