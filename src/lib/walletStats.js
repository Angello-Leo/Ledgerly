// What one wallet spent and saved. "Saved" is how much the wallet grew: money in,
// minus spending, plus or minus transfers. Lending is left out, like everywhere else.
export const inWallet = (t, id) => (t.wallet || 'cash') === id;

export function walletTotals(txs, id, range) {
  let moneyIn = 0;
  let spent = 0;
  let moved = 0;
  for (const t of txs) {
    if (t.date < range.start || t.date > range.end) continue;
    if (t.type === 'transfer') {
      if (t.wallet === 'lent' || t.toWallet === 'lent') continue;
      if (inWallet(t, id)) moved -= t.amount;
      if (t.toWallet === id) moved += t.amount;
    } else if (inWallet(t, id)) {
      if (t.type === 'income') moneyIn += t.amount;
      else spent += t.amount;
    }
  }
  return { moneyIn: moneyIn + moved, spent, saved: Math.round((moneyIn + moved - spent) * 100) / 100 };
}
