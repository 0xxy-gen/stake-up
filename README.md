# StakeUp

Put coins on a goal, prove it with a live in-app photo, and let your friends vote. If you fail, your stake is split among them. Every user is a "stock" whose price tracks their record.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. There's no login yet: you're `@you`. Without Supabase keys the app runs in **demo mode**, with fake friends and bets kept in your browser. You can reset the demo from **My stock**.

## Connect a real backend (Supabase)

1. Create a free project at https://supabase.com.
2. Open **SQL Editor**, paste all of `supabase/schema.sql` and click **Run**.
3. Go to **Authentication → Sign In / Providers** and turn on **Allow anonymous sign-ins**. Until real logins exist, each browser gets an anonymous account with a random `agent_…` username.
4. Copy `.env.example` to `.env.local` and fill in the **Project URL** and **Publishable key** from **Project Settings → API Keys**.
5. Restart `npm run dev`.

## Deploy (Vercel)

Import the GitHub repo at https://vercel.com/new, add the two `NEXT_PUBLIC_SUPABASE_*` environment variables, and deploy. The camera needs https, which Vercel provides.

## How it works

- **Gems:** everyone starts with 1000. Creating a bet locks the stake straight away.
- **Proof:** a photo taken live in the browser camera (there's no file picker), submitted before the deadline.
- **Voting:** friends vote Legit or Cap for 24h, or until 3 votes are in. Ties and no-votes go to you.
- **Failing:** no proof in time, or more Cap votes than Legit, means your stake is split among your friends.
- **Settlement:** overdue bets settle whenever anyone loads the feed, so there's no cron job.
- **Stock price:** everyone starts at $100. A kept bet moves the price up 3–10% and a failed one moves it down 5–15%, scaled by the stake.

## Code map

- `src/lib/types.ts`: data types plus the `Api` interface the UI talks to.
- `src/lib/api-supabase.ts` / `src/lib/api-demo.ts`: the real backend and the in-browser demo.
- `src/lib/stock.ts`: stock price and stats math.
- `src/app/*`: pages (feed, new bet, friends, me, `u/[username]`, `bet/[id]`).
- `supabase/schema.sql`: tables, security rules, and the escrow and voting functions.
