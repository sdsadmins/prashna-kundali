/**
 * One combined answer from all the methods.
 *
 * Each method that gave Yes or No votes with a weight from its own strength
 * (strong 3, normal 2, weak 1). Unclear and unused methods do not vote.
 *
 *   lean = (yes weight - no weight) / (yes weight + no weight)      -1 … +1
 *   YES  when lean ≥ +0.2, NO when lean ≤ -0.2, otherwise SPLIT.
 *   Fewer than 3 voting methods is always SPLIT: too little to call.
 *
 * The date window uses only the methods that said Yes and gave dates. If their windows
 * overlap, the overlap is reported. If they do not, the earliest-to-latest span is
 * reported and marked as disagreeing, with each method's own window listed. The two KP
 * charts share one timing engine, so a date they share is marked 'same-engine', not 'overlap'.
 *
 * The weights and thresholds are this app's own convention. They treat the methods as
 * independent, which they are not entirely (the two KP charts share one engine, and the
 * Arudha method reuses the classical rules). Real hit rates from the outcome log should
 * replace them.
 */
const WEIGHT = { strong: 3, normal: 2, weak: 1 };
const LEAN_THRESHOLD = 0.2;
const MIN_VOTERS = 3;
// The two KP charts date the event with the same dasha-and-transit engine, so their
// agreeing on a date is one opinion, not two.
const TIMING_FAMILY = { kp_horary: 'kp', kp_moment: 'kp' };

function buildConsensus(methods) {
  const used = methods.filter(m => m.status === 'ok');
  const yes = used.filter(m => m.verdict === 'YES');
  const no = used.filter(m => m.verdict === 'NO');
  const unclear = used.filter(m => m.verdict === 'UNCLEAR');
  const weightOf = (list) => list.reduce((s, m) => s + (WEIGHT[m.strength] || 1), 0);
  const yesWeight = weightOf(yes);
  const noWeight = weightOf(no);
  const voters = yes.length + no.length;
  const lean = yesWeight + noWeight > 0 ? (yesWeight - noWeight) / (yesWeight + noWeight) : 0;

  let verdict = 'SPLIT';
  if (voters >= MIN_VOTERS) {
    if (lean >= LEAN_THRESHOLD) verdict = 'YES';
    else if (lean <= -LEAN_THRESHOLD) verdict = 'NO';
  }
  let agreement = 'split';
  if (verdict !== 'SPLIT') agreement = Math.abs(lean) >= 0.6 && voters >= 4 ? 'strong' : 'moderate';

  const majority = verdict === 'YES' ? yes : verdict === 'NO' ? no : [];
  const dissent = verdict === 'YES' ? no : verdict === 'NO' ? yes : [];

  // Date window, only for a combined Yes
  let when = null;
  if (verdict === 'YES') {
    const dated = yes.filter(m => m.when && m.when.from && m.when.to);
    if (dated.length) {
      const latestFrom = dated.map(m => m.when.from).sort().pop();
      const earliestTo = dated.map(m => m.when.to).sort()[0];
      const earliestFrom = dated.map(m => m.when.from).sort()[0];
      const latestTo = dated.map(m => m.when.to).sort().pop();
      const overlap = latestFrom <= earliestTo;
      const families = new Set(dated.map(m => TIMING_FAMILY[m.id] || m.id));
      when = {
        from: overlap ? latestFrom : earliestFrom,
        to: overlap ? earliestTo : latestTo,
        // 'overlap' is claimed only when independent timing engines agree
        kind: dated.length === 1 ? 'single' : !overlap ? 'spread' : families.size > 1 ? 'overlap' : 'same-engine',
        sources: dated.map(m => ({ id: m.id, name: m.name, from: m.when.from, to: m.when.to })),
      };
    }
  }

  return {
    verdict,
    agreement,
    lean: Math.round(lean * 100) / 100,
    counts: { yes: yes.length, no: no.length, unclear: unclear.length, used: used.length, total: methods.length },
    weights: { yes: yesWeight, no: noWeight },
    majority: majority.map(m => m.id),
    dissent: dissent.map(m => ({ id: m.id, name: m.name, verdict: m.verdict, strength: m.strength })),
    when,
  };
}

module.exports = { buildConsensus, WEIGHT, LEAN_THRESHOLD, MIN_VOTERS };
