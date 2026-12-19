/**
 * INR <-> USD helpers. `rate` is always INR for 1 USD.
 * Amounts are kept in both currencies so a later rate change never alters history.
 */
const round2 = (value) => Math.round(value * 100) / 100;

/** One amount typed in `currency` -> { inr, usd } at `rate`. */
function toBothCurrencies(amount, currency, rate) {
  const value = Number(amount);
  if (currency === 'USD') return { inr: round2(value * rate), usd: round2(value) };
  return { inr: round2(value), usd: round2(value / rate) };
}

/**
 * A running total typed in `currency` (e.g. a project's total paid amount).
 * Only the part that changed since `previous` is converted at today's rate, so
 * earlier money keeps the rate of the day it was recorded.
 *   previous: { inr, usd }  (usd may be null for old data)
 */
function updateRunningTotal(previous, amount, currency, rate) {
  const value = Number(amount);
  const same = currency === 'USD' ? 'usd' : 'inr';
  const other = currency === 'USD' ? 'inr' : 'usd';

  if (previous[same] === null || previous[other] === null) {
    return toBothCurrencies(value, currency, rate);
  }

  const change = value - Number(previous[same]);
  const changeInOther = currency === 'USD' ? change * rate : change / rate;
  return {
    [same]: round2(value),
    [other]: round2(Math.max(0, Number(previous[other]) + changeInOther)),
  };
}

module.exports = { toBothCurrencies, updateRunningTotal };
