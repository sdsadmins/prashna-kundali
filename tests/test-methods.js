#!/usr/bin/env node
/**
 * Prashna methods — rule checks.
 *
 * These are NOT worked examples from the source texts. They are hand-built charts that
 * check each rule does what its description says, plus Panchanga checks against festival
 * dates whose tithi is public knowledge. Book examples should be added here when the
 * texts are available.
 */
const { evaluateTajika, pairState, findPerfection } = require('../server/services/methods/tajika');
const { evaluateClassicalLagna } = require('../server/services/methods/classicalLagna');
const { evaluatePanchanga, computePanchanga } = require('../server/services/methods/panchanga');
const { runAllMethods, arudhaFromNumber, evaluateArudha, tally } = require('../server/services/methods');
const { calculateKPHorary } = require('../server/services/kpHorary');
const { getAllPlanetPositions, dateToJulianDay } = require('../server/services/ephemeris');

let passed = 0, failed = 0;
function ok(desc, cond, extra) {
  if (cond) { passed++; console.log(`  ✅ ${desc}`); }
  else { failed++; console.log(`  ❌ ${desc}${extra !== undefined ? ' → got ' + JSON.stringify(extra) : ''}`); }
}

// sign (0-11) + degree → longitude
const at = (sign, deg, extra = {}) => ({ longitude: sign * 30 + deg, isRetrograde: false, ...extra });
// A quiet base chart: every planet parked where it forms no yoga with the test pair
function chart(over) {
  return {
    sun: at(1, 25), moon: at(1, 28), mars: at(5, 27), mercury: at(1, 26.5), jupiter: at(11, 29),
    venus: at(1, 29.5), saturn: at(9, 29.9), rahu: at(10, 2), ketu: at(4, 2), ...over,
  };
}
const ist = (y, m, d, h, min) => new Date(Date.UTC(y, m - 1, d, h - 5, min - 30));

console.log('\nTajika');
{
  // Aries lagna (lord Mars), 7th house Libra (lord Venus). Venus is faster than Mars.
  // Venus 10° Gemini, Mars 14° Aries → 11th from Venus, Venus behind by 4°, orb (7+8)/2 = 7.5
  let p = chart({ venus: at(2, 10), mars: at(0, 14) });
  let r = evaluateTajika({ lagnaDeg: 5, planets: p, karyaHouse: 7 });
  ok('Ithasala (fast planet behind, friendly aspect, in orb) → YES', r.verdict === 'YES' && r.basis === 'ithasala', r.verdict + '/' + r.basis);

  p = chart({ venus: at(2, 18), mars: at(0, 14) });
  r = evaluateTajika({ lagnaDeg: 5, planets: p, karyaHouse: 7 });
  ok('Easarapha (fast planet 4° past) → NO', r.verdict === 'NO' && r.basis === 'easarapha', r.verdict + '/' + r.basis);

  p = chart({ venus: at(2, 14.5), mars: at(0, 14) });
  r = evaluateTajika({ lagnaDeg: 5, planets: p, karyaHouse: 7 });
  ok('Within 1° counts as complete ithasala → YES strong', r.verdict === 'YES' && r.strength === 'strong', r.verdict + '/' + r.strength);

  p = chart({ venus: at(1, 10), mars: at(0, 14) });
  r = evaluateTajika({ lagnaDeg: 5, planets: p, karyaHouse: 7 });
  ok('2/12 signs give no aspect → no direct yoga', r.detail.yoga === null, r.detail.yoga);

  p = chart({ venus: at(2, 2), mars: at(0, 14) });
  r = evaluateTajika({ lagnaDeg: 5, planets: p, karyaHouse: 7 });
  ok('In aspect but 12° apart (outside 7.5° orb) → no direct yoga', r.detail.yoga === null, r.detail.yoga);

  p = chart({ venus: at(3, 10), mars: at(0, 14) });
  r = evaluateTajika({ lagnaDeg: 5, planets: p, karyaHouse: 7 });
  ok('Ithasala by hostile 4/10 aspect → YES but weaker', r.verdict === 'YES' && r.strength === 'weak', r.verdict + '/' + r.strength);

  p = chart({ venus: at(2, 10, { isRetrograde: true, speedLong: -0.4 }), mars: at(0, 6, { speedLong: 0.5 }) });
  r = evaluateTajika({ lagnaDeg: 5, planets: p, karyaHouse: 7 });
  ok('Retrograde fast planet ahead is still closing → ithasala, weakened (Radda)',
    r.basis === 'ithasala' && r.strength === 'weak', r.basis + '/' + r.strength);

  // Nakta: Mars 4° Aries, Venus 24° Gemini (20° apart: no direct yoga); Moon 14° Leo between, aspects both? Moon orb 12:
  // Moon–Mars orb 10, gap 10; Moon–Venus orb 9.5, gap 10 → out. Use Mars 6, Venus 22, Moon 14: gaps 8 and 8.
  p = chart({ mars: at(0, 6), venus: at(2, 22), moon: at(4, 14), sun: at(7, 25), mercury: at(7, 27) });
  r = evaluateTajika({ lagnaDeg: 5, planets: p, karyaHouse: 7 });
  ok('Nakta (Moon between, aspecting both) → YES weak via third party', r.verdict === 'YES' && r.basis === 'nakta' && r.strength === 'weak', r.verdict + '/' + r.basis);

  p = chart({ venus: at(2, 10), mars: at(0, 14), saturn: at(6, 12) });
  r = evaluateTajika({ lagnaDeg: 5, planets: p, karyaHouse: 7 });
  ok('Manau (Saturn opposing the asker\'s planet) weakens the ithasala', r.verdict === 'YES' && r.strength === 'weak', r.strength);

  p = chart({ venus: at(1, 5), mars: at(1, 20) });
  r = evaluateTajika({ lagnaDeg: 5, planets: p, karyaHouse: 7 });
  ok('No yoga of any kind → UNCLEAR', r.verdict === 'UNCLEAR', r.verdict + '/' + r.basis);

  // Cancer lagna, house 1: Moon rules both
  r = evaluateTajika({ lagnaDeg: 95, planets: chart({}), karyaHouse: 1 });
  ok('Moon lord of both lagna and matter → UNCLEAR', r.verdict === 'UNCLEAR' && r.basis === 'single-significator', r.basis);

  // Same lord (Aries lagna, 8th Scorpio: Mars) → Moon stands in
  r = evaluateTajika({ lagnaDeg: 5, planets: chart({ moon: at(2, 10), mars: at(0, 14) }), karyaHouse: 8 });
  ok('Same lord for lagna and matter → Moon stands in for the asker', r.detail.querent === 'moon' && r.verdict === 'YES', r.detail.querent + '/' + r.verdict);

  // Perfection date from the real ephemeris: take a real moment, find any applying pair and confirm the
  // aspect error is ~0 at the reported date.
  const date = ist(2026, 12, 25, 12, 0);
  const positionsAt = (d) => getAllPlanetPositions(dateToJulianDay(d));
  const real = positionsAt(date);
  let checked = false;
  const seven = ['moon', 'mercury', 'venus', 'sun', 'mars', 'jupiter', 'saturn'];
  outer: for (const a of seven) for (const b of seven) {
    if (a >= b) continue;
    const st = pairState(a, b, real);
    if (st.yoga === 'ithasala' && st.gap >= 1) {
      const perf = findPerfection(st, date, positionsAt);
      if (!perf) continue;
      const then = positionsAt(perf.exact);
      let e = ((then[st.slow].longitude - then[st.fast].longitude - (st.house - 1) * 30) % 360 + 360) % 360;
      if (e > 180) e -= 360;
      ok(`Perfection date of ${st.fast}–${st.slow} is exact to 0.01° (${perf.exact.toISOString().slice(0, 10)})`,
        Math.abs(e) < 0.01 && perf.exact > date && perf.withinOneDegree <= perf.exact, e);
      checked = true;
      break outer;
    }
  }
  ok('A real applying pair was available to check the date search', checked);
}

console.log('\nClassical lagna rules');
{
  // Strong chart: Leo lagna (Shirshodaya), Sun in lagna in own sign, Jupiter 5th, Venus 4th... matter = 10th (Taurus, Venus)
  let p = chart({ sun: at(4, 10), jupiter: at(8, 10), venus: at(1, 10), mercury: at(5, 10), moon: at(0, 20),
    mars: at(6, 10), saturn: at(9, 10), rahu: at(9, 20), ketu: at(3, 20) });
  let r = evaluateClassicalLagna({ lagnaDeg: 125, planets: p, karyaHouse: 10 });
  ok('Strong chart (lords in own signs, benefics in kendra/trikona) → YES', r.verdict === 'YES' && r.detail.score >= 3, r.detail.score);

  // Weak chart: Aries lagna (Prishtodaya), Mars debilitated in Cancer... matter 7th (Venus) in 12th debilitated? Venus debil = Virgo (6th)
  p = chart({ mars: at(3, 10), venus: at(5, 10), saturn: at(0, 10), sun: at(6, 10), jupiter: at(7, 10),
    mercury: at(6, 12), moon: at(7, 20), rahu: at(9, 5), ketu: at(3, 5) });
  r = evaluateClassicalLagna({ lagnaDeg: 5, planets: p, karyaHouse: 7 });
  ok('Weak chart (lords debilitated, malefics on lagna, Moon in 8th) → NO', r.verdict === 'NO' && r.detail.score <= -3, r.detail.score);

  r = evaluateClassicalLagna({ lagnaDeg: 125, planets: p, karyaHouse: 10 });
  ok('Leo lagna counted Shirshodaya (+)', r.reasoning[0].sign === '+');
  r = evaluateClassicalLagna({ lagnaDeg: 5, planets: p, karyaHouse: 10 });
  ok('Aries lagna counted Prishtodaya (−)', r.reasoning[0].sign === '-');
  r = evaluateClassicalLagna({ lagnaDeg: 335, planets: p, karyaHouse: 10 });
  ok('Pisces lagna counted Ubhayodaya (0)', r.reasoning[0].sign === '0');
  ok('Pace follows the lagna sign (Leo fixed → slow)', evaluateClassicalLagna({ lagnaDeg: 125, planets: p, karyaHouse: 10 }).pace.en.startsWith('Fixed'));
}

console.log('\nPanchanga');
{
  const pan = (d) => computePanchanga(getAllPlanetPositions(dateToJulianDay(d)));
  let p = pan(ist(2025, 4, 6, 12, 0));
  ok('Rama Navami, 6 Apr 2025 noon IST → Shukla Navami (tithi 9)', p.tithi === 9, p.tithi);
  p = pan(ist(2025, 4, 30, 12, 0));
  ok('Akshaya Tritiya, 30 Apr 2025 noon IST → Shukla Tritiya (tithi 3)', p.tithi === 3, p.tithi);
  ok('Akshaya Tritiya 2025 noon IST → Moon in Rohini', p.nakshatra === 'Rohini', p.nakshatra);
  p = pan(ist(2025, 7, 10, 12, 0));
  ok('Guru Purnima, 10 Jul 2025 noon IST → Purnima (tithi 15)', p.tithi === 15, p.tithi);
  p = pan(ist(2025, 2, 26, 22, 0));
  ok('Maha Shivaratri, 26 Feb 2025 22:00 IST → Krishna Chaturdashi (tithi 29)', p.tithi === 29 && p.paksha === 'krishna', p.tithi);

  // Synthetic limb checks
  const s = (sunLon, moonLon) => computePanchanga({ sun: { longitude: sunLon }, moon: { longitude: moonLon } });
  ok('Elongation 0-6° → karana Kimstughna', s(10, 13).karana === 'Kimstughna', s(10, 13).karana);
  ok('Elongation 6-12° → karana Bava', s(10, 18).karana === 'Bava', s(10, 18).karana);
  ok('Second half of Shukla Chaturthi → Vishti', s(0, 43).karana === 'Vishti', s(0, 43).karana);
  ok('Last half-tithi → Naga', s(0, 357).karana === 'Naga', s(0, 357).karana);
  ok('Sun+Moon under 13°20′ → yoga Vishkambha', s(2, 5).yoga === 'Vishkambha', s(2, 5).yoga);
  ok('Sun+Moon at 359° → yoga Vaidhriti', s(100, 259).yoga === 'Vaidhriti', s(100, 259).yoga);

  const base = { mars: at(5, 1), mercury: at(8, 1), venus: at(8, 5), saturn: at(9, 1), rahu: at(10, 2), ketu: at(4, 2) };
  // Good: Purnima-side bright Moon in Taurus (Rohini), Jupiter aspecting from Scorpio (7th)
  let r = evaluatePanchanga({ planets: { ...base, sun: at(7, 12), moon: at(1, 12), jupiter: at(7, 20) } });
  ok('Bright exalted Moon in Rohini with Jupiter\'s aspect → YES', r.verdict === 'YES', r.verdict + ' ' + r.detail.score);
  // Bad: near-Amavasya Moon in Scorpio (Jyeshtha) with Saturn
  r = evaluatePanchanga({ planets: { ...base, sun: at(7, 28), moon: at(7, 22), saturn: at(7, 5), jupiter: at(9, 1) } });
  ok('Dark debilitated Moon in Jyeshtha with Saturn → NO', r.verdict === 'NO', r.verdict + ' ' + r.detail.score);
}

console.log('\nArudha number');
{
  ok('1 → Aries, navamsa 1', arudhaFromNumber(1).sign === 0 && arudhaFromNumber(1).navamsa === 1);
  ok('9 → Aries, navamsa 9', arudhaFromNumber(9).sign === 0 && arudhaFromNumber(9).navamsa === 9);
  ok('10 → Taurus, navamsa 1', arudhaFromNumber(10).sign === 1 && arudhaFromNumber(10).navamsa === 1);
  ok('108 → Pisces, navamsa 9', arudhaFromNumber(108).sign === 11 && arudhaFromNumber(108).navamsa === 9);
  ok('No number → skipped', evaluateArudha({ planets: chart({}), karyaHouse: 7 }).status === 'skipped');
  ok('109 → skipped', evaluateArudha({ arudhaNumber: 109, planets: chart({}), karyaHouse: 7 }).status === 'skipped');
  const r = evaluateArudha({ arudhaNumber: 40, planets: chart({}), karyaHouse: 7 });
  ok('40 → judged from Leo', r.status === 'ok' && r.detail.arudhaSign === 'Leo', r.detail && r.detail.arudhaSign);
}

console.log('\nAll seven together');
{
  const date = ist(2026, 12, 25, 12, 0);
  const kp = calculateKPHorary(147, date, 18.52, 73.86, 'job', { timeZone: 'Asia/Kolkata', stability: true });
  const t0 = Date.now();
  const methods = runAllMethods({ date, latitude: 18.52, longitude: 73.86, questionCategory: 'job', kpHorary: kp, arudhaNumber: 40, timeZone: 'Asia/Kolkata' });
  const ms = Date.now() - t0;
  ok('Seven entries in fixed order', methods.length === 7 && methods.map(m => m.id).join() === 'kp_horary,kp_moment,tajika,classical,panchanga,arudha,ank');
  ok('All seven calculated', methods.every(m => m.status === 'ok'), methods.filter(m => m.status !== 'ok').map(m => m.id));
  ok('Every verdict is YES / NO / UNCLEAR', methods.every(m => ['YES', 'NO', 'UNCLEAR'].includes(m.verdict)));
  ok('Every strength is strong / normal / weak', methods.every(m => ['strong', 'normal', 'weak'].includes(m.strength)));
  ok('Every reasoning line has en, mr, hi', methods.every(m => m.reasoning.length && m.reasoning.every(l => l.en && l.mr && l.hi)));
  ok('No unfilled {placeholders}', !JSON.stringify(methods).match(/\{[a-z]{1,3}\}/));
  ok('Dates only on YES verdicts, from ≤ to', methods.every(m => !m.when || (m.verdict === 'YES' && m.when.from <= m.when.to)));
  const tl = tally(methods);
  ok('Tally adds up', tl.yes + tl.no + tl.unclear === tl.used && tl.used === 7, tl);
  const noNum = runAllMethods({ date, latitude: 18.52, longitude: 73.86, questionCategory: 'job', kpHorary: kp });
  ok('Without the 1-108 number, Arudha is skipped and the rest run', noNum[5].status === 'skipped' && tally(noNum).used === 6);
  console.log(`     (six extra methods took ${ms} ms)`);
  for (const m of methods) console.log(`     ${m.id.padEnd(10)} ${String(m.verdict).padEnd(8)} ${String(m.strength).padEnd(7)} ${m.when ? m.when.from + ' → ' + m.when.to : ''}`);
}

console.log('\nConsensus');
{
  const { buildConsensus } = require('../server/services/methods/consensus');
  const m = (id, verdict, strength, when) => ({ id, name: { en: id }, status: 'ok', verdict, strength, when: when || null });
  const skip = (id) => ({ id, name: { en: id }, status: 'skipped', verdict: null, strength: null, when: null });
  let c = buildConsensus([m('a', 'YES', 'strong'), m('b', 'YES', 'normal'), m('c', 'YES', 'normal'), m('d', 'YES', 'weak'), m('e', 'NO', 'weak'), m('f', 'UNCLEAR', 'weak'), skip('g')]);
  ok('4 Yes vs 1 weak No → YES, strong agreement', c.verdict === 'YES' && c.agreement === 'strong', c);
  ok('Counts: 4 yes, 1 no, 1 unclear, 6 used of 7', c.counts.yes === 4 && c.counts.no === 1 && c.counts.unclear === 1 && c.counts.used === 6 && c.counts.total === 7, c.counts);
  ok('Dissent lists the No method', c.dissent.length === 1 && c.dissent[0].id === 'e');
  c = buildConsensus([m('a', 'YES', 'normal'), m('b', 'YES', 'normal'), m('c', 'NO', 'normal'), m('d', 'NO', 'normal')]);
  ok('2 vs 2 equal weight → SPLIT', c.verdict === 'SPLIT' && c.agreement === 'split' && c.when === null, c.verdict);
  c = buildConsensus([m('a', 'YES', 'weak'), m('b', 'YES', 'weak'), m('c', 'NO', 'strong')]);
  ok('Two weak Yes (2) vs one strong No (3) → NO: strength outweighs count', c.verdict === 'NO' && c.lean === -0.2, c);
  c = buildConsensus([m('a', 'YES', 'strong'), m('b', 'YES', 'strong'), m('c', 'UNCLEAR', 'weak')]);
  ok('Only two voting methods → SPLIT (too little to call)', c.verdict === 'SPLIT', c.verdict);
  c = buildConsensus([m('a', 'NO', 'normal'), m('b', 'NO', 'normal'), m('c', 'NO', 'weak'), m('d', 'YES', 'weak', { from: '2027-01-01', to: '2027-01-05' })]);
  ok('Combined No carries no date even if a Yes method had one', c.verdict === 'NO' && c.when === null, c);
  c = buildConsensus([m('a', 'YES', 'normal', { from: '2027-03-01', to: '2027-06-30' }), m('b', 'YES', 'normal', { from: '2027-05-10', to: '2027-08-01' }), m('c', 'YES', 'weak')]);
  ok('Overlapping windows → the overlap (10 May – 30 Jun)', c.when.kind === 'overlap' && c.when.from === '2027-05-10' && c.when.to === '2027-06-30', c.when);
  c = buildConsensus([m('a', 'YES', 'normal', { from: '2027-03-01', to: '2027-03-10' }), m('b', 'YES', 'normal', { from: '2027-09-01', to: '2027-09-05' }), m('c', 'YES', 'weak')]);
  ok('Windows that do not meet → full span, marked spread', c.when.kind === 'spread' && c.when.from === '2027-03-01' && c.when.to === '2027-09-05', c.when);
  c = buildConsensus([m('a', 'YES', 'normal', { from: '2027-03-01', to: '2027-03-10' }), m('b', 'YES', 'normal'), m('c', 'YES', 'weak'), m('d', 'NO', 'weak', null)]);
  ok('One dated method → its window, marked single', c.when.kind === 'single' && c.when.sources.length === 1, c.when);
  c = buildConsensus([m('kp_horary', 'YES', 'normal', { from: '2027-01-09', to: '2027-01-09' }), m('kp_moment', 'YES', 'normal', { from: '2027-01-09', to: '2027-01-09' }), m('c', 'YES', 'weak')]);
  ok('Two KP charts sharing a date → same-engine, not an independent overlap', c.when.kind === 'same-engine', c.when.kind);
  c = buildConsensus([m('kp_horary', 'YES', 'normal', { from: '2027-01-01', to: '2027-01-20' }), m('tajika', 'YES', 'normal', { from: '2027-01-09', to: '2027-01-12' }), m('c', 'YES', 'weak')]);
  ok('KP and Tajika windows meeting → overlap', c.when.kind === 'overlap' && c.when.from === '2027-01-09' && c.when.to === '2027-01-12', c.when);
  c = buildConsensus([skip('a'), skip('b')]);
  ok('Nothing usable → SPLIT, no crash', c.verdict === 'SPLIT' && c.counts.used === 0);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
