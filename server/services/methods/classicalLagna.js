/**
 * Classical prashna rules judged from the lagna (Shatpanchasika tradition, summarised).
 *
 * Each rule adds or removes one point:
 *   1. Rising type of the lagna: Shirshodaya signs favour success, Prishtodaya signs do not.
 *   2. Lagna occupied or aspected by its own lord or by benefics is good; by malefics, bad.
 *   3. Benefics in kendras (1,4,7,10) and trikonas (5,9) are good; malefics in kendras are bad;
 *      malefics in 3, 6, 11 are good.
 *   4. Lagna lord strong (own or exalted sign, kendra/trikona) is good; in 6, 8, 12,
 *      debilitated or combust is bad.
 *   5. Lord of the matter: same test, plus its link to the lagna and the lagna lord.
 *   6. Moon in 6, 8 or 12 is bad; a waxing Moon aspected by Jupiter is good.
 *
 * The rules are the commonly taught ones; the point thresholds that turn the total into
 * Yes / No are this app's own convention. The method gives no date, only a pace
 * (movable sign quick, fixed sign slow, dual sign in between).
 *
 * The same engine judges a chart from any lagna, so the Arudha-number method reuses it.
 */
const { SIGNS } = require('../../data/constants');
const {
  signIndex, houseFrom, signNature, L, line, pName, sName,
  isCombust, dignity, isMoonWaxing, classifyPlanets, aspectsSign,
  makeResult, verdictFromScore, PACE,
} = require('./common');

const NAME = L('Classical lagna rules', 'शास्त्रीय लग्न नियम', 'शास्त्रीय लग्न नियम');
const SHIRSHODAYA = [2, 4, 5, 6, 7, 10];   // Gemini, Leo, Virgo, Libra, Scorpio, Aquarius
const PRISHTODAYA = [0, 1, 3, 8, 9];       // Aries, Taurus, Cancer, Sagittarius, Capricorn
const KENDRA = [1, 4, 7, 10];
const TRIKONA = [5, 9];
const DUSTHANA = [6, 8, 12];

const names = (keys) => ({
  en: keys.map(k => pName(k).en).join(', '),
  mr: keys.map(k => pName(k).mr).join(', '),
  hi: keys.map(k => pName(k).hi).join(', '),
});

/**
 * @param {Object} input { lagnaDeg, planets, karyaHouse }
 * @param {Object} [opts] { id, name, lagnaLabel } to reuse the engine for another lagna
 */
function evaluateClassicalLagna({ lagnaDeg, planets, karyaHouse }, opts = {}) {
  const lagnaSign = signIndex(lagnaDeg);
  const lagnesha = SIGNS[lagnaSign].lord;
  const karyaSign = (lagnaSign + karyaHouse - 1) % 12;
  const karyesha = SIGNS[karyaSign].lord;
  const { benefics, malefics } = classifyPlanets(planets);
  const houseOf = (k) => houseFrom(lagnaSign, signIndex(planets[k].longitude));
  const reasoning = [];
  let score = 0;
  const add = (pts, text, vars) => {
    score += pts;
    reasoning.push(line(pts > 0 ? '+' : pts < 0 ? '-' : '0', text, vars));
  };

  // 1. Rising type
  if (SHIRSHODAYA.includes(lagnaSign)) {
    add(1, L('{s} lagna rises head-first (Shirshodaya): favours success.',
      '{s} लग्न शीर्षोदय आहे: यशाला अनुकूल.', '{s} लग्न शीर्षोदय है: सफलता के अनुकूल।'), { s: sName(lagnaSign) });
  } else if (PRISHTODAYA.includes(lagnaSign)) {
    add(-1, L('{s} lagna rises back-first (Prishtodaya): favours delay or failure.',
      '{s} लग्न पृष्ठोदय आहे: विलंब किंवा अपयश सूचित करते.', '{s} लग्न पृष्ठोदय है: विलंब या असफलता सूचित करता है।'), { s: sName(lagnaSign) });
  } else {
    add(0, L('{s} lagna rises both ways (Ubhayodaya): mixed.',
      '{s} लग्न उभयोदय आहे: मिश्र फळ.', '{s} लग्न उभयोदय है: मिश्रित फल।'), { s: sName(lagnaSign) });
  }

  // 2. Influence on the lagna
  const touches = (k) => houseOf(k) === 1 || aspectsSign(k, planets, lagnaSign);
  if (touches(lagnesha)) {
    add(1, L('The lagna lord {p} occupies or aspects the lagna.',
      'लग्नेश {p} लग्नात आहे किंवा लग्नावर दृष्टी टाकतो.', 'लग्नेश {p} लग्न में है या लग्न को देखता है।'), { p: pName(lagnesha) });
  }
  const benOnLagna = benefics.filter(k => k !== lagnesha && touches(k));
  const malOnLagna = malefics.filter(k => k !== lagnesha && touches(k));
  if (benOnLagna.length) {
    add(1, L('Benefics on the lagna: {p}.', 'लग्नावर शुभ ग्रहांचा प्रभाव: {p}.', 'लग्न पर शुभ ग्रहों का प्रभाव: {p}।'), { p: names(benOnLagna) });
  }
  if (malOnLagna.length) {
    add(-1, L('Malefics on the lagna: {p}.', 'लग्नावर पाप ग्रहांचा प्रभाव: {p}.', 'लग्न पर पाप ग्रहों का प्रभाव: {p}।'), { p: names(malOnLagna) });
  }

  // 3. Benefics and malefics by house
  const benGood = benefics.filter(k => KENDRA.includes(houseOf(k)) || TRIKONA.includes(houseOf(k)));
  const malKendra = malefics.filter(k => KENDRA.includes(houseOf(k)));
  const malUpachaya = malefics.filter(k => [3, 6, 11].includes(houseOf(k)));
  if (benGood.length >= 2) {
    add(1, L('Benefics in kendra/trikona: {p}.', 'केंद्र/त्रिकोणात शुभ ग्रह: {p}.', 'केंद्र/त्रिकोण में शुभ ग्रह: {p}।'), { p: names(benGood) });
  } else if (benGood.length === 0) {
    add(-1, L('No benefic in a kendra or trikona.', 'केंद्र किंवा त्रिकोणात एकही शुभ ग्रह नाही.', 'केंद्र या त्रिकोण में कोई शुभ ग्रह नहीं।'));
  }
  if (malKendra.length >= 2) {
    add(-1, L('Malefics in kendras: {p}.', 'केंद्रात पाप ग्रह: {p}.', 'केंद्र में पाप ग्रह: {p}।'), { p: names(malKendra) });
  }
  if (malUpachaya.length >= 2) {
    add(1, L('Malefics in 3, 6, 11 (where they help): {p}.', '३, ६, ११ स्थानी पाप ग्रह (येथे ते मदत करतात): {p}.', '3, 6, 11 भाव में पाप ग्रह (यहाँ वे सहायक हैं): {p}।'), { p: names(malUpachaya) });
  }

  // 4 and 5. Strength of a lord
  const judgeLord = (key, label) => {
    const h = houseOf(key);
    const dig = dignity(key, planets);
    const combust = isCombust(key, planets);
    const good = (dig === 'own' || dig === 'exalted') || KENDRA.includes(h) || TRIKONA.includes(h);
    const bad = DUSTHANA.includes(h) || dig === 'debilitated' || combust;
    const where = { p: pName(key), h, l: label };
    if (bad) {
      add(-1, L('{l} {p} is weak (house {h}{x}).', '{l} {p} दुर्बल आहे (स्थान {h}{x}).', '{l} {p} दुर्बल है (भाव {h}{x})।'),
        { ...where, x: { en: `${dig === 'debilitated' ? ', debilitated' : ''}${combust ? ', combust' : ''}`,
          mr: `${dig === 'debilitated' ? ', नीच' : ''}${combust ? ', अस्तंगत' : ''}`,
          hi: `${dig === 'debilitated' ? ', नीच' : ''}${combust ? ', अस्त' : ''}` } });
    } else if (good) {
      add(1, L('{l} {p} is strong (house {h}{x}).', '{l} {p} बलवान आहे (स्थान {h}{x}).', '{l} {p} बलवान है (भाव {h}{x})।'),
        { ...where, x: { en: dig === 'own' ? ', own sign' : dig === 'exalted' ? ', exalted' : '',
          mr: dig === 'own' ? ', स्वराशी' : dig === 'exalted' ? ', उच्च' : '',
          hi: dig === 'own' ? ', स्वराशि' : dig === 'exalted' ? ', उच्च' : '' } });
    }
  };
  judgeLord(lagnesha, L('Lagna lord', 'लग्नेश', 'लग्नेश'));
  if (karyesha !== lagnesha) {
    judgeLord(karyesha, {
      en: `Lord of house ${karyaHouse}`, mr: `${karyaHouse} व्या स्थानाचा स्वामी`, hi: `${karyaHouse}वें भाव का स्वामी`,
    });
    // Link between the two lords
    const rel = houseFrom(signIndex(planets[lagnesha].longitude), signIndex(planets[karyesha].longitude));
    if ([1, 4, 5, 7, 9, 10].includes(rel)) {
      add(1, L('{a} and {k} are in mutual kendra/trikona: the asker and the matter are connected.',
        '{a} आणि {k} परस्पर केंद्र/त्रिकोणात आहेत: प्रश्नकर्ता आणि कार्य जोडलेले आहेत.',
        '{a} और {k} परस्पर केंद्र/त्रिकोण में हैं: प्रश्नकर्ता और कार्य जुड़े हैं।'), { a: pName(lagnesha), k: pName(karyesha) });
    } else if ([6, 8, 2, 12].includes(rel)) {
      add(-1, L('{a} and {k} are 6/8 or 2/12 from each other: no connection.',
        '{a} आणि {k} एकमेकांपासून ६/८ किंवा २/१२ आहेत: संबंध नाही.',
        '{a} और {k} एक-दूसरे से 6/8 या 2/12 हैं: संबंध नहीं।'), { a: pName(lagnesha), k: pName(karyesha) });
    }
    if (houseOf(karyesha) === karyaHouse || aspectsSign(karyesha, planets, karyaSign)) {
      add(1, L('{k} occupies or aspects its own house {h}.', '{k} स्वतःच्या {h} व्या स्थानात आहे किंवा त्यावर दृष्टी टाकतो.',
        '{k} अपने {h}वें भाव में है या उसे देखता है।'), { k: pName(karyesha), h: karyaHouse });
    }
  }

  // 6. Moon
  const moonHouse = houseOf('moon');
  if (DUSTHANA.includes(moonHouse)) {
    add(-1, L('The Moon is in house {h}.', 'चंद्र {h} व्या स्थानात आहे.', 'चंद्र {h}वें भाव में है।'), { h: moonHouse });
  } else if (isMoonWaxing(planets) && aspectsSign('jupiter', planets, signIndex(planets.moon.longitude))) {
    add(1, L('The waxing Moon is aspected by Jupiter.', 'शुक्ल पक्षातील चंद्रावर गुरूची दृष्टी आहे.', 'शुक्ल पक्ष के चंद्र पर गुरु की दृष्टि है।'));
  }

  const { verdict, strength } = verdictFromScore(score);
  return makeResult(opts.id || 'classical', opts.name || NAME, {
    verdict, strength, reasoning,
    basis: 'rule-score',
    pace: PACE[signNature(lagnaSign)],
    detail: { score, lagnaSign: SIGNS[lagnaSign].en, lagnesha, karyesha, karyaHouse },
  });
}

module.exports = { evaluateClassicalLagna, SHIRSHODAYA, PRISHTODAYA };
