# StakeUp

Put coins on a goal, prove it with an in-app photo, let your friends vote. Fail and your stake gets split among them. Every user is a "stock" whose price tracks their record.

## Setup

1. Create a free project at https://supabase.com.
2. In the dashboard, open **SQL Editor**, paste all of `supabase/schema.sql` and click **Run**.
3. For easy testing, go to **Authentication → Sign In / Providers → Email** and turn off **Confirm email**.
4. Copy `.env.example` to `.env.local`. Fill in the **Project URL** and **Publishable key** from **Project Settings → API Keys**.
5. Run `npm install --legacy-peer-deps` and then `npx expo start`. Scan the QR code with **Expo Go** on your phone.

## How it works

- **Coins:** everyone starts with 1000. Creating a bet locks the stake straight away.
- **Proof:** a photo taken live in the app (there's no gallery picker), uploaded before the deadline.
- **Voting:** friends vote Legit or Cap for 24h, or until 3 votes are in. Ties and no-votes go to you.
- **Failing:** no proof in time, or more Cap votes than Legit, means your stake is split among your friends.
- **Settlement:** overdue bets settle whenever anyone opens the feed, so there's no cron job.
- **Stock price:** everyone starts at $100. A kept bet moves the price up 3–10% and a failed one moves it down 5–15%, scaled by the stake.

## Ideas for later

- Real money with Stripe: charge on failure rather than holding funds.
- Push notifications when a friend needs your vote or your deadline is close.
- Proof videos, and a "dual camera" BeReal-style shot.
