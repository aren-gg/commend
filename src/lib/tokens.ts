import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { config } from "./config";

export type TokenRole = "student" | "referee" | "letter";

export const newId = () => randomBytes(9).toString("base64url");

/** Private links are signed, not stored. The version lets a letter link be switched off. */
export function sign(role: TokenRole, id: string, version = 1): string {
  if (!config.secret) throw new Error("APP_SECRET is not set.");
  const signature = createHmac("sha256", config.secret).update(`${role}:${id}:${version}`).digest("base64url").slice(0, 32);
  return `${id}.${signature}`;
}

export function idFrom(token: string): string | null {
  return /^([\w-]{12})\.[\w-]{32}$/.exec(token)?.[1] ?? null;
}

export function verify(role: TokenRole, token: string, version = 1): boolean {
  const id = idFrom(token);
  if (!id) return false;
  return timingSafeEqual(Buffer.from(token), Buffer.from(sign(role, id, version)));
}

export const anonymise = (value: string) => createHmac("sha256", config.secret).update(value).digest("base64url");
