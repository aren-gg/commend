import { boolean, customType, integer, jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import type { Answers, DraftSentence, Status } from "@/lib/types";

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({ dataType: () => "bytea" });

// Keep in step with drizzle/0001_init.sql.
export const requests = pgTable("reference_requests", {
  id: text().primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  status: text().$type<Status>().notNull().default("invited"),
  creatorHash: text("creator_hash").notNull(),
  candidateName: text("candidate_name").notNull(),
  candidateEmail: text("candidate_email").notNull(),
  targetRole: text("target_role").notNull(),
  highlight: text().notNull().default(""),
  refereeName: text("referee_name").notNull(),
  refereeEmail: text("referee_email").notNull(),
  delivery: text().$type<"email" | "link">().notNull(),
  shareVersion: integer("share_version").notNull().default(1),
  refereeTitle: text("referee_title").notNull().default(""),
  refereeOrg: text("referee_org").notNull().default(""),
  answers: jsonb().$type<Answers>().notNull().default({}),
  draft: jsonb().$type<DraftSentence[]>().notNull().default([]),
  draftedBy: text("drafted_by").$type<"ai" | "verbatim">(),
  letter: text().notNull().default(""),
  includeRecordings: boolean("include_recordings").notNull().default(false),
  contactOk: boolean("contact_ok").notNull().default(false),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
});

export const recordings = pgTable(
  "recordings",
  {
    requestId: text("request_id").notNull().references(() => requests.id, { onDelete: "cascade" }),
    questionId: text("question_id").notNull(),
    mime: text().notNull(),
    audio: bytea().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.requestId, t.questionId] })],
);

/** Counts AI replies, so one person can't use up the free allowance. */
export const aiUses = pgTable(
  "ai_uses",
  { day: text().notNull(), who: text().notNull(), uses: integer().notNull() },
  (t) => [primaryKey({ columns: [t.day, t.who] })],
);

export type RequestRow = typeof requests.$inferSelect;
