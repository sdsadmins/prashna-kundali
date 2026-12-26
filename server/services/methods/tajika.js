/**
 * Tajika prashna: yogas between the lagna lord (the asker) and the lord of the
 * house of the matter (karyesha).
 *
 * Rules implemented (Tajika Neelakanthi / Prashna Tantra tradition, summarised):
 *   - Tajika aspects are by sign: 1 (conjunction), 3/11 and 5/9 (friendly),
 *     4/10 and 7 (hostile). 2, 12, 6, 8 give no aspect.
 *   - Deeptamsha (orb): Sun 15, Moon 12, Mars 8, Mercury 7, Jupiter 9, Venus 7, Saturn 9.
 *   - Ithasala: the two are in aspect, inside the orb, and closing → the matter happens.
 *   - Easarapha: in aspect, inside the orb, but separating by 1° or more → it does not.
 *   - Nakta / Yamaya: no direct link, but a third planet sits between them in degrees and
 *     aspects both → happens through someone else.
 *   - Kamboola: the Moon also applies to either lord → strengthens.
 *   - Manau: Mars or Saturn in conjunction or hostile aspect to the asker's planet → spoils.
 *   - Radda: a lord that is retrograde, combust or debilitated cannot deliver fully.
 *
 * Choices that are this app's own (texts differ or are silent):
 *   - the orb is the mean of the two planets' deeptamshas;
 *   - "closing" is judged from the real daily motions, so retrogrades are handled;
 *   - when no yoga of any kind is found the method says UNCLEAR instead of NO;
 *   - "when" is the calendar date the aspect becomes exact, found from the ephemeris.
 */
const { SIGNS } = require('../../data/constants');
const {
  norm, signIndex, degInSign, houseFrom, signNature, SEVEN,
  L, line, pName, sName, isCombust, dignity, localDateStr, makeResult, PACE,
} = require('./common');

const NAME = L('Tajika yogas', 'ताजिक योग', 'ताजिक योग');
const SPEED_ORDER = ['moon', 'mercury', 'venus', 'sun', 'mars', 'jupiter', 'saturn'];
const MEAN_SPEED = { moon: 13.18, mercury: 1.38, venus: 1.2, sun: 0.986, mars: 0.524, jupiter: 0.083, saturn: 0.033 };
const DEEPTAMSHA = { sun: 15, moon: 12, mars: 8, mercury: 7, jupiter: 9, venus: 7, saturn: 9 };
const ASPECT_HOUSES = [1, 3, 4, 5, 7, 9, 10, 11];
const HOSTILE = [4, 7, 10];
const MAX_SCAN_DAYS = 540;

const ASPECT_NAME = {
  1: L('conjunction', 'युती', 'युति'),
  3: L('3/11 friendly aspect', '३/११ मित्र दृष्टी', '3/11 मित्र दृष्टि'),
  11: L('3/11 friendly aspect', '३/११ मित्र दृष्टी', '3/11 मित्र दृष्टि'),
  5: L('5/9 friendly aspect', '५/९ मित्र दृष्टी', '5/9 मित्र दृष्टि'),
  9: L('5/9 friendly aspect', '५/९ मित्र दृष्टी', '5/9 मित्र दृष्टि'),
  4: L('4/10 hostile aspect', '४/१० शत्रू दृष्टी', '4/10 शत्रु दृष्टि'),
  10: L('4/10 hostile aspect', '४/१० शत्रू दृष्टी', '4/10 शत्रु दृष्टि'),
  7: L('opposition (hostile)', 'प्रतियोग (शत्रू दृष्टी)', 'प्रतियोग (शत्रु दृष्टि)'),
};

const speedOf = (key, planets) =>
  (Number.isFinite(planets[key].speedLong) ? planets[key].speedLong : MEAN_SPEED[key]);

/** Relationship between two of the seven planets at one moment. */
function pairState(a, b, planets) {
  const [fast, slow] = SPEED_ORDER.indexOf(a) <= SPEED_ORDER.indexOf(b) ? [a, b] : [b, a];
  const house = houseFrom(signIndex(planets[fast].longitude), signIndex(planets[slow].longitude));
  const inAspect = ASPECT_HOUSES.includes(house);
  // positive: the fast planet is behind the slow one inside its sign
  const diff = degInSign(planets[slow].longitude) - degInSign(planets[fast].longitude);
  const gap = Math.abs(diff);
  const orb = (DEEPTAMSHA[fast] + DEEPTAMSHA[slow]) / 2;
  const relSpeed = speedOf(fast, planets) - speedOf(slow, planets);
  const closing = diff * relSpeed > 0;
  let yoga = null;
  if (inAspect && gap <= orb) {
    if (gap < 1) yoga = 'ithasala';          // within one degree: complete (poorna) ithasala
    else yoga = closing ? 'ithasala' : 'easarapha';
  }
  return { fast, slow, house, inAspect, diff, gap, orb, closing, yoga, poorna: yoga === 'ithasala' && gap < 1, hostile: HOSTILE.includes(house) };
}

/** A third planet lying between the two in degrees and aspecting both (Nakta / Yamaya). */
function findTransfer(a, b, planets) {
  const da = degInSign(planets[a].longitude);
  const db = degInSign(planets[b].longitude);
  const lo = Math.min(da, db), hi = Math.max(da, db);
  for (const p of SEVEN) {
    if (p === a || p === b) continue;
    const dp = degInSign(planets[p].longitude);
    if (dp < lo || dp > hi) continue;
    const sa = pairState(p, a, planets);
    const sb = pairState(p, b, planets);
    if (!sa.inAspect || !sb.inAspect || sa.gap > sa.orb || sb.gap > sb.orb) continue;
    const idx = SPEED_ORDER.indexOf(p);
    const fasterThanBoth = idx < SPEED_ORDER.indexOf(a) && idx < SPEED_ORDER.indexOf(b);
    const slowerThanBoth = idx > SPEED_ORDER.indexOf(a) && idx > SPEED_ORDER.indexOf(b);
    if (fasterThanBoth) return { planet: p, type: 'nakta' };
    if (slowerThanBoth) return { planet: p, type: 'yamaya' };
  }
  return null;
}

/** Signed distance (degrees, -180..180) from the exact aspect of the given sign distance. */
function aspectError(planets, fast, slow, house) {
  const e = norm(planets[slow].longitude - planets[fast].longitude - (house - 1) * 30);
  return e > 180 ? e - 360 : e;
}

/**
 * When does the aspect become exact? Steps forward through the ephemeris.
 * Returns { exact: Date, withinOneDegree: Date } or null if it never completes in the scan.
 */
function findPerfection(state, date, positionsAt) {
  const { fast, slow, house } = state;
  const step = fast === 'moon' ? 0.125 : 1; // days
  const maxDays = fast === 'moon' ? 30 : MAX_SCAN_DAYS;
  const at = (days) => aspectError(positionsAt(new Date(date.getTime() + days * 86400000)), fast, slow, house);

  let prevT = 0;
  let prev = at(0);
  let oneDeg = Math.abs(prev) <= 1 ? 0 : null;
  if (Math.abs(prev) < 1e-6) return { exact: date, withinOneDegree: date };
  for (let t = step; t <= maxDays; t += step) {
    const cur = at(t);
    if (oneDeg === null && Math.abs(cur) <= 1) oneDeg = t;
    if (Math.abs(cur) > 60) return null; // drifted out of the aspect altogether
    if (prev * cur <= 0) {
      let lo = prevT, hi = t, flo = prev;
      for (let i = 0; i < 20; i++) {
        const mid = (lo + hi) / 2;
        const fm = at(mid);
        if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; }
      }
      const exactT = (lo + hi) / 2;
      const d = (x) => new Date(date.getTime() + x * 86400000);
      return { exact: d(exactT), withinOneDegree: d(oneDeg === null ? exactT : Math.min(oneDeg, exactT)) };
    }
    prevT = t;
    prev = cur;
  }
  return null;
}

const weaker = (s) => (s === 'strong' ? 'normal' : 'weak');
const stronger = (s) => (s === 'weak' ? 'normal' : 'strong');

/**
 * @param {Object} input
 * @param {number} input.lagnaDeg   sidereal ascendant
 * @param {Object} input.planets    { sun: { longitude, isRetrograde, speedLong }, ... }
 * @param {number} input.karyaHouse house of the matter (1-12)
 * @param {Date}   [input.date]     moment of the question (needed for the date)
 * @param {Function} [input.positionsAt] (Date) → planets; needed for the date
 * @param {number} [input.tzOffsetMinutes]
 */
function evaluateTajika({ lagnaDeg, planets, karyaHouse, date, positionsAt, tzOffsetMinutes = 0 }) {
  const lagnaSign = signIndex(lagnaDeg);
  const karyaSign = (lagnaSign + karyaHouse - 1) % 12;
  const lagnesha = SIGNS[lagnaSign].lord;
  const karyesha = SIGNS[karyaSign].lord;
  const reasoning = [];
  const notes = [];

  let querent = lagnesha;
  if (lagnesha === karyesha) {
    if (lagnesha === 'moon') {
      return makeResult('tajika', NAME, {
        verdict: 'UNCLEAR', strength: 'weak', basis: 'single-significator',
        reasoning: [line('0', L(
          'The Moon rules both the lagna and the house of the matter, so there is no second planet to form a yoga with.',
          'लग्न आणि कार्यभाव दोन्हींचा स्वामी चंद्रच आहे, त्यामुळे योग बनवायला दुसरा ग्रह नाही.',
          'लग्न और कार्य भाव दोनों का स्वामी चंद्र ही है, इसलिए योग बनाने के लिए दूसरा ग्रह नहीं है।'))],
      });
    }
    querent = 'moon';
    reasoning.push(line('0', L(
      '{p} rules both the lagna and house {h}; the Moon stands in for the asker.',
      'लग्न आणि {h} वे स्थान दोन्हींचा स्वामी {p} आहे; प्रश्नकर्त्यासाठी चंद्र घेतला.',
      'लग्न और {h}वें भाव दोनों का स्वामी {p} है; प्रश्नकर्ता के लिए चंद्र लिया गया।'),
      { p: pName(lagnesha), h: karyaHouse }));
  } else {
    reasoning.push(line('0', L(
      'Asker: {a} (lord of {ls} lagna). Matter: {k} (lord of house {h}, {ks}).',
      'प्रश्नकर्ता: {a} ({ls} लग्नाचा स्वामी). कार्य: {k} ({h} वे स्थान, {ks} चा स्वामी).',
      'प्रश्नकर्ता: {a} ({ls} लग्न का स्वामी)। कार्य: {k} ({h}वां भाव, {ks} का स्वामी)।'),
      { a: pName(lagnesha), ls: sName(lagnaSign), k: pName(karyesha), h: karyaHouse, ks: sName(karyaSign) }));
  }

  const direct = pairState(querent, karyesha, planets);
  let verdict = 'UNCLEAR';
  let strength = 'weak';
  let basis = 'no-yoga';
  let timingState = null;

  if (direct.yoga === 'ithasala') {
    verdict = 'YES';
    strength = direct.poorna || direct.house === 1 ? 'strong' : 'normal';
    basis = 'ithasala';
    timingState = direct;
    reasoning.push(line('+', L(
      'Ithasala: {f} is closing on {s} by {asp}, {gap}° apart (orb {orb}°).',
      'इत्थशाल: {f} हा {s} कडे {asp} ने जवळ येत आहे, अंतर {gap}° (दीप्तांश {orb}°).',
      'इत्थशाल: {f}, {s} की ओर {asp} से बढ़ रहा है, अंतर {gap}° (दीप्तांश {orb}°)।'),
      { f: pName(direct.fast), s: pName(direct.slow), asp: ASPECT_NAME[direct.house], gap: direct.gap.toFixed(1), orb: direct.orb }));
    if (direct.hostile) {
      strength = weaker(strength);
      reasoning.push(line('-', L(
        'The aspect is a hostile one: it comes with effort or friction.',
        'दृष्टी शत्रू प्रकारची आहे: काम कष्टाने किंवा संघर्षाने होईल.',
        'दृष्टि शत्रु प्रकार की है: कार्य परिश्रम या संघर्ष से होगा।')));
    }
  } else if (direct.yoga === 'easarapha') {
    verdict = 'NO';
    strength = 'normal';
    basis = 'easarapha';
    reasoning.push(line('-', L(
      'Easarapha: {f} has already passed {s} and is moving away ({gap}° apart).',
      'ईसराफ: {f} हा {s} ला ओलांडून दूर जात आहे (अंतर {gap}°).',
      'ईसराफ: {f}, {s} को पार कर दूर जा रहा है (अंतर {gap}°)।'),
      { f: pName(direct.fast), s: pName(direct.slow), gap: direct.gap.toFixed(1) }));
  } else {
    reasoning.push(line('0', direct.inAspect
      ? L('{a} and {k} are in aspect by sign but {gap}° apart, outside the orb of {orb}°.',
          '{a} आणि {k} यांची राशी दृष्टी आहे पण अंतर {gap}° आहे, दीप्तांश {orb}° च्या बाहेर.',
          '{a} और {k} में राशि दृष्टि है पर अंतर {gap}° है, दीप्तांश {orb}° से बाहर।')
      : L('{a} and {k} do not aspect each other.',
          '{a} आणि {k} यांची एकमेकांवर दृष्टी नाही.',
          '{a} और {k} की एक-दूसरे पर दृष्टि नहीं है।'),
      { a: pName(querent), k: pName(karyesha), gap: direct.gap.toFixed(1), orb: direct.orb }));

    const transfer = findTransfer(querent, karyesha, planets);
    const moonLink = querent !== 'moon' && karyesha !== 'moon' ? pairState('moon', karyesha, planets) : null;
    const lagneshaInKarya = signIndex(planets[lagnesha].longitude) === karyaSign && lagnesha !== karyesha;
    const karyeshaInLagna = signIndex(planets[karyesha].longitude) === lagnaSign && lagnesha !== karyesha;

    if (transfer) {
      verdict = 'YES';
      basis = transfer.type;
      reasoning.push(line('+', transfer.type === 'nakta'
        ? L('Nakta: the faster {p} sits between them and aspects both, carrying the light across. It happens through another person.',
            'नक्त योग: वेगवान {p} दोघांच्या मध्ये असून दोघांवर दृष्टी टाकतो. काम तिसऱ्या व्यक्तीमार्फत होईल.',
            'नक्त योग: तेज़ गति वाला {p} दोनों के बीच है और दोनों को देखता है। कार्य किसी तीसरे व्यक्ति के माध्यम से होगा।')
        : L('Yamaya: the slower {p} sits between them and aspects both. It happens through an elder or senior person.',
            'यमया योग: मंद {p} दोघांच्या मध्ये असून दोघांवर दृष्टी टाकतो. काम वडीलधाऱ्या व्यक्तीमार्फत होईल.',
            'यमया योग: मंद गति वाला {p} दोनों के बीच है और दोनों को देखता है। कार्य किसी बड़े व्यक्ति के माध्यम से होगा।'),
        { p: pName(transfer.planet) }));
    } else if (moonLink && moonLink.yoga === 'ithasala') {
      verdict = 'YES';
      basis = 'moon-ithasala';
      timingState = moonLink;
      reasoning.push(line('+', L(
        'The Moon, which also stands for the asker, is closing on {k} ({gap}° apart).',
        'प्रश्नकर्त्याचा सह-कारक चंद्र {k} कडे जवळ येत आहे (अंतर {gap}°).',
        'प्रश्नकर्ता का सह-कारक चंद्र {k} की ओर बढ़ रहा है (अंतर {gap}°)।'),
        { k: pName(karyesha), gap: moonLink.gap.toFixed(1) }));
    } else if (lagneshaInKarya || karyeshaInLagna) {
      verdict = 'YES';
      basis = 'placement';
      reasoning.push(line('+', lagneshaInKarya
        ? L('{a} sits in the house of the matter.', '{a} कार्यभावात बसला आहे.', '{a} कार्य भाव में स्थित है।')
        : L('{k} sits in the lagna.', '{k} लग्नात बसला आहे.', '{k} लग्न में स्थित है।'),
        { a: pName(lagnesha), k: pName(karyesha) }));
    } else {
      reasoning.push(line('0', L(
        'No yoga links the asker and the matter. This method does not give a verdict.',
        'प्रश्नकर्ता आणि कार्य यांना जोडणारा कोणताही योग नाही. ही पद्धत निर्णय देत नाही.',
        'प्रश्नकर्ता और कार्य को जोड़ने वाला कोई योग नहीं है। यह पद्धति निर्णय नहीं देती।')));
    }
  }

  if (verdict === 'YES') {
    // Kamboola: the Moon applying to either lord strengthens the yoga
    if (querent !== 'moon' && karyesha !== 'moon' && basis === 'ithasala') {
      const k1 = pairState('moon', lagnesha, planets);
      const k2 = pairState('moon', karyesha, planets);
      if (k1.yoga === 'ithasala' || k2.yoga === 'ithasala') {
        strength = stronger(strength);
        reasoning.push(line('+', L(
          'Kamboola: the Moon is also closing on {p}, which strengthens the yoga.',
          'कंबूल योग: चंद्रही {p} कडे जवळ येत आहे, त्यामुळे योग बलवान होतो.',
          'कंबूल योग: चंद्र भी {p} की ओर बढ़ रहा है, जिससे योग बलवान होता है।'),
          { p: pName(k1.yoga === 'ithasala' ? lagnesha : karyesha) }));
      }
    }
    // Manau: Mars or Saturn afflicting the asker's planet
    for (const m of ['mars', 'saturn']) {
      if (m === querent || m === karyesha) continue;
      const st = pairState(m, querent, planets);
      if ((st.house === 1 || st.hostile) && st.gap <= DEEPTAMSHA[m]) {
        strength = weaker(strength);
        reasoning.push(line('-', L(
          'Manau: {m} afflicts {q} by {asp}, which obstructs the result.',
          'मणऊ योग: {m} ची {q} वर {asp} आहे, त्यामुळे अडथळा येतो.',
          'मणऊ योग: {m} की {q} पर {asp} है, जिससे बाधा आती है।'),
          { m: pName(m), q: pName(querent), asp: ASPECT_NAME[st.house] }));
        break;
      }
    }
    // Radda: a lord that cannot deliver
    for (const p of new Set([querent, karyesha])) {
      const flaws = [];
      if (p !== 'sun' && p !== 'moon' && planets[p].isRetrograde) flaws.push(L('retrograde', 'वक्री', 'वक्री'));
      if (isCombust(p, planets)) flaws.push(L('combust', 'अस्तंगत', 'अस्त'));
      if (dignity(p, planets) === 'debilitated') flaws.push(L('debilitated', 'नीच', 'नीच'));
      if (flaws.length) {
        strength = weaker(strength);
        const join = (lang) => flaws.map(f => f[lang]).join(', ');
        reasoning.push(line('-', L(
          'Radda: {p} is {f}, so it delivers less than promised.',
          'रद्द योग: {p} {f} आहे, त्यामुळे फळ कमी मिळते.',
          'रद्द योग: {p} {f} है, इसलिए फल कम मिलता है।'),
          { p: pName(p), f: { en: join('en'), mr: join('mr'), hi: join('hi') } }));
      }
    }
  }

  // When: the date the applying aspect becomes exact
  let when = null;
  if (verdict === 'YES' && timingState && date && positionsAt) {
    const perf = findPerfection(timingState, date, positionsAt);
    if (perf) {
      when = {
        from: localDateStr(perf.withinOneDegree, tzOffsetMinutes),
        to: localDateStr(perf.exact, tzOffsetMinutes),
        precision: 'day',
        basis: L('From the day the two planets come within 1° to the day the aspect is exact',
          'दोन ग्रह १° च्या आत येतात त्या दिवसापासून दृष्टी पूर्ण होईपर्यंत',
          'दोनों ग्रह 1° के भीतर आने के दिन से दृष्टि पूर्ण होने तक'),
      };
    } else {
      strength = weaker(strength);
      reasoning.push(line('-', L(
        'The aspect does not become exact: one planet turns back or leaves before it completes.',
        'दृष्टी पूर्ण होत नाही: पूर्ण होण्याआधी एक ग्रह मागे फिरतो किंवा दूर जातो.',
        'दृष्टि पूर्ण नहीं होती: पूर्ण होने से पहले एक ग्रह पीछे मुड़ जाता है या दूर चला जाता है।')));
    }
  }
  if (verdict === 'YES' && !when) {
    notes.push(L('This yoga gives no date.', 'या योगातून तारीख मिळत नाही.', 'इस योग से तिथि नहीं मिलती।'));
  }

  return makeResult('tajika', NAME, {
    verdict, strength, basis, when, reasoning, notes,
    pace: PACE[signNature(lagnaSign)],
    detail: { lagnesha, karyesha, querent, karyaHouse, yoga: direct.yoga, gap: direct.gap, aspectHouse: direct.house },
  });
}

module.exports = { evaluateTajika, pairState, findTransfer, findPerfection, DEEPTAMSHA };
