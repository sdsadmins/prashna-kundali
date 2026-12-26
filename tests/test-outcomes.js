#!/usr/bin/env node
/** Outcome log: hit-rate maths (no database needed). */
const { computeOutcomeStats, daysOff, median } = require('../server/services/outcomeStats');
let passed = 0, failed = 0;
const ok = (d, c, x) => { if (c) { passed++; console.log(`  ✅ ${d}`); } else { failed++; console.log(`  ❌ ${d}${x !== undefined ? ' → got ' + JSON.stringify(x) : ''}`); } };
const m = (id, verdict, when) => ({ id, name: { en: id }, status: 'ok', verdict, when: when || null });
const W = { from: '2027-03-10', to: '2027-03-20' };

ok('inside the window → 0 days off', daysOff('2027-03-15', W) === 0 && daysOff('2027-03-10', W) === 0 && daysOff('2027-03-20', W) === 0);
ok('4 days early', daysOff('2027-03-06', W) === 4);
ok('12 days late', daysOff('2027-04-01', W) === 12);
ok('median of 1, 9, 3 is 3; of 2, 4 is 3; of nothing is null', median([1, 9, 3]) === 3 && median([2, 4]) === 3 && median([]) === null);

const rows = [
  { outcome: 'happened', outcome_date: '2027-03-15', mode: 'kp', methods: [m('kp_horary', 'YES', W), m('tajika', 'NO'), m('panchanga', 'UNCLEAR')], consensus: { verdict: 'YES', when: W } },
  { outcome: 'not_happened', outcome_date: null, mode: 'kp', methods: [m('kp_horary', 'YES', W), m('tajika', 'NO'), { id: 'arudha', status: 'skipped', verdict: null }], consensus: { verdict: 'SPLIT', when: null } },
  { outcome: 'happened', outcome_date: null, mode: 'kp', methods: [m('kp_horary', 'YES', W)], consensus: { verdict: 'YES', when: W } },
  { outcome: null, mode: 'kp', methods: [m('kp_horary', 'NO')] },
  { outcome: 'happened', outcome_date: '2027-01-01', mode: 'kp', methods: null, kp_verdict: 'YES_WITH_DELAY', best: { date: '2026-12-22' } },
  { outcome: 'happened', mode: 'ank', methods: null },
];
const s = computeOutcomeStats(rows);
const by = Object.fromEntries(s.methods.map(x => [x.id, x]));
ok('4 judged rows (unmarked and method-less rows ignored)', s.judgedRows === 4 && s.happenedRows === 3 && s.notHappenedRows === 1, s);
ok('KP horary: 3 right of 4 → 75%', by.kp_horary.judged === 4 && by.kp_horary.correct === 3 && by.kp_horary.hitRate === 75, by.kp_horary);
ok('KP horary dates: 2 scored, 1 inside window, median 5 days', by.kp_horary.dated === 2 && by.kp_horary.withinWindow === 1 && by.kp_horary.medianDaysOff === 5, by.kp_horary);
ok('Old rows without methods are scored for KP horary from the stored verdict', by.kp_horary.judged === 4);
ok('Tajika: NO when it happened (wrong), NO when it did not (right) → 50%', by.tajika.judged === 2 && by.tajika.hitRate === 50, by.tajika);
ok('Unclear counts as abstained', by.panchanga.judged === 0 && by.panchanga.abstained === 1 && by.panchanga.hitRate === null, by.panchanga);
ok('Skipped methods are not scored at all', !by.arudha);
ok('Combined answer: 2 right, SPLIT abstained', s.consensus.judged === 2 && s.consensus.correct === 2 && s.consensus.abstained === 1 && s.consensus.hitRate === 100, s.consensus);
ok('Methods come back in the fixed order', s.methods.map(x => x.id).join() === 'kp_horary,tajika,panchanga', s.methods.map(x => x.id));
ok('No rows → empty stats, no crash', computeOutcomeStats([]).judgedRows === 0 && computeOutcomeStats([]).methods.length === 0);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
