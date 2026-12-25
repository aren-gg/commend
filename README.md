# Commend

References from people who know your work.

**[Try the live demo](https://commend-app.vercel.app/demo)**

A student asks someone they've worked with for a reference. That person answers up to five questions by typing or talking, edits the letter Commend makes from their answers, and approves it. The student then shares one private link with employers.

## Try it

Needs Node.js 20.9 or newer. No keys or database required.

```bash
npm install
npm run dev
```

Open http://localhost:3000. `/demo` walks through all three roles with sample data and never leaves the browser. `/request` runs the real flow against an embedded Postgres stored in `.data/`.

## Decisions worth knowing

- **Only a real referee can create a letter.** AI rearranges their answers and nothing else. If AI is off or down, the letter is their answers as written.
- **Every sentence has a source.** The draft records which answer each sentence came from, and the review screen shows it. Names and numbers the referee never gave are flagged.
- **Approval is enforced on the server.** An approved letter can't be changed. Withdrawing it switches off every link already shared.
- **Employers see the limits.** The letter page says how the referee was reached, whether AI helped, and that Commend doesn't confirm identity or employment.
- **No accounts.** Student, referee and employer each get a different signed link (HMAC). Links are checked, not stored.

## Layout

| Path | What it does |
| --- | --- |
| `src/server/references.ts` | All rules for requests, letters and recordings |
| `src/lib/letter.ts` | Drafting without AI, sentence sources, unsupported details |
| `src/lib/ai.ts`, `src/lib/email.ts` | The only code that talks to AI services and Resend |
| `src/lib/tokens.ts` | Signed private links |
| `src/components/referee-desk.tsx` | The referee's screen, shared by the demo and the real flow |
| `src/db/`, `drizzle/` | Schema and SQL migration |

## Checks

```bash
npm test
npm run typecheck
npm run lint
```

## Deploy

Any Node host works. With no settings, the deployment is a showcase: the site and demo work and real requests are switched off.

To accept real requests, set the values in `.env.example`, then create the tables with `npm run db:migrate`. Email needs a domain verified with Resend.

## Known limits

- The request limits (10 a day per IP address, 3 a day per referee) trust the host to set `X-Forwarded-For`.
- References are deleted after six months by a daily job (`vercel.json`). Another host needs to call `/api/cleanup` once a day.
- The helper fills in the forms from a chat. The server drops any detail the person didn't type themselves (`wasSaid` in `src/lib/helper.ts`), and daily limits keep it inside a free AI plan.
- Voice recording is hidden without a Gemini key, because it needs AI to turn speech into text.
- Recordings live in Postgres, up to 3 MB each. Move them to object storage before heavy use.
- Students have no account, so a lost private link can't be recovered.

## Background

Commend began as a team hackathon project called Trust Me Bro, which simulated references with AI. The hackathon team was [@aren-gg](https://github.com/aren-gg), [@ranjitodedra](https://github.com/ranjitodedra) and [@GitShard1](https://github.com/GitShard1). This version is a rebuild around real referees.
