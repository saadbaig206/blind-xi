// Finance / board cards. To add one: give it an id, title, text and either
// apply(m, ctx) for an instant effect, or options[] for a decision.
const money = (m, n) => { m.budget = Math.max(0, m.budget + n); };

export const CARDS = [
  { id: 'shirts', title: 'Shirt sales surplus', text: 'Replica shirts are flying off the shelves. +25M.', apply: m => money(m, 25) },
  { id: 'media', title: 'Media rights windfall', text: 'The board passes on new TV money. +30M.', apply: m => money(m, 30) },
  { id: 'owner', title: 'New billionaire owner', text: 'A takeover goes through. +50M.', apply: m => money(m, 50) },
  { id: 'ucl', title: 'Champions League qualification', text: 'Prize money lands. +35M.', apply: m => money(m, 35) },
  { id: 'tax', title: 'Tax investigation', text: 'The authorities want a word. -20M.', apply: m => money(m, -20) },
  { id: 'agents', title: 'Agent fees', text: 'Super-agents send their invoices. -12M.', apply: m => money(m, -12) },
  { id: 'ban', title: 'Transfer ban', text: 'You cannot bid on the next lot you could have signed.', apply: m => { m.fx.ban += 1; } },
  { id: 'cap', title: 'Wage cap', text: 'The board limits your bids to 40M for your next 2 lots.', apply: m => { m.fx.cap = 40; m.fx.capLots = 2; } },
  { id: 'scout', title: 'Master scout hired', text: 'For your next 3 lots you get the nationality as a secret extra clue.', apply: m => { m.fx.scout += 3; } },
  { id: 'marquee', title: 'Board demands a signing', text: 'Sign someone within your next 3 lots or be fined 25M.', apply: m => { m.fx.demand = 3; } },
  { id: 'injury', title: 'Training ground injury', text: 'One of your players loses 5 rating points.', apply: (m, ctx) => {
      const p = m.squad[Math.floor(ctx.rand() * m.squad.length)];
      if (p) { p.rating -= 5; return `${p.name} is injured (-5 rating).`; }
    } },
  { id: 'form', title: 'Career-best form', text: 'One of your players gains 3 rating points.', apply: (m, ctx) => {
      const p = m.squad[Math.floor(ctx.rand() * m.squad.length)];
      if (p) { p.rating += 3; return `${p.name} is on fire (+3 rating).`; }
    } },
  { id: 'ffp', title: 'Financial Fair Play breach', text: 'Choose your punishment.', options: [
      { label: 'Pay a 30M fine', run: m => money(m, -30) },
      { label: 'Lose 3 points from your final score', run: m => { m.penalty += 3; } },
    ] },
  { id: 'sponsor', title: 'Controversial sponsor', text: 'A shady company offers a shirt deal.', options: [
      { label: 'Safe local sponsor: +15M', run: m => money(m, 15) },
      { label: 'Gamble: 50% +50M, 50% -20M', run: (m, ctx) => {
          if (ctx.rand() < 0.5) { money(m, 50); return 'The gamble paid off: +50M.'; }
          money(m, -20); return 'The sponsor collapsed: -20M.';
        } },
    ] },
  { id: 'bid', title: 'Bid for your star', text: 'A rich club wants your best player.', options: [
      { label: 'Reject the offer', run: () => {} },
      { label: 'Sell him for 70M (frees the squad slot)', run: (m, ctx) => {
          if (!m.squad.length) return;
          const best = m.squad.reduce((a, b) => (b.rating > a.rating ? b : a));
          m.squad.splice(m.squad.indexOf(best), 1);
          money(m, 70);
          return `${best.name} has been sold for 70M.`;
        } },
    ] },
  { id: 'academy', title: 'Invest in the academy', text: 'The youth coaches ask for funding.', options: [
      { label: 'Invest 20M: +2 points on final score', run: m => { money(m, -20); m.penalty -= 2; }, needs: 20 },
      { label: 'Keep the money', run: () => {} },
    ] },
  { id: 'loan', title: 'Bank loan offer', text: 'Cash now, consequences later.', options: [
      { label: 'Take +40M but lose 2 points at the end', run: m => { money(m, 40); m.penalty += 2; } },
      { label: 'No thanks', run: () => {} },
    ] },
];
