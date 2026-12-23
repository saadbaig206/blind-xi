# Blind XI - multiplayer football blind auction

2 to 8 managers. Every lot is a hidden footballer with 2 or 3 clues. Build 1 GK, 4 DEF, 3 MID, 3 FWD.

## Deploy on Vercel
1. Unzip and put the folder in a new GitHub repository
   (or skip GitHub: run `npx vercel` inside the folder).
2. On vercel.com: **Add New > Project**, import the repo. Framework preset: **Other**.
   Leave build settings empty and click **Deploy**.
3. In the project, open **Storage**, add **Upstash for Redis** (there is a free plan)
   and connect it to this project.
4. **Redeploy** (Deployments > ... > Redeploy) so the database keys are picked up.
   With the CLI: `npx vercel --prod`.

Step 3 is required: it is where rooms are stored.

## Play
Host creates a room and shares the code or invite link. Friends join, host presses Start.
To test alone, use a normal window and a private window.

## Rules
- Sealed mode: one secret bid each, highest wins, a tie goes to the earlier bid.
  Live mode: outbid each other; each new bid keeps at least 10 seconds on the clock.
- You must keep 1M for every other empty slot.
- After each manager's 3rd, 6th and 9th signing, they draw a board/finance card.
- Slots you can never fill get a 65-rated academy player.
- Final score = average rating + nationality chemistry (max 5) + leftover money (max 3)
  +/- board card points.

## Customise
- Footballers and clues: `lib/players.js` (ratings are made-up game values)
- Finance cards: `lib/cards.js`
- Card frequency, squad shape: top of `lib/engine.js`

## Run locally
    npm run local     # http://localhost:3000, no database needed
    npm test          # simulates 600 games
