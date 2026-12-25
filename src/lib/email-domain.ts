import { resolveMx } from "node:dns/promises";

/** False only when the part after the @ certainly doesn't exist. A slow or failed lookup counts as real. */
export async function domainExists(email: string): Promise<boolean> {
  const timeout = new Promise<boolean>((done) => setTimeout(done, 2500, true));
  const lookup = resolveMx(email.split("@")[1]).then(() => true, (error: NodeJS.ErrnoException) => error.code !== "ENOTFOUND");
  return Promise.race([lookup, timeout]);
}
