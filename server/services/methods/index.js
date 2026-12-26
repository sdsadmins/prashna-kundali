/**
 * All prashna methods behind one interface.
 *
 * runAllMethods() takes the moment, the place and the question and returns one entry per
 * method, all in the same shape (see common.js). A method that fails or lacks its input is
 * reported as 'error' or 'skipped'; it never breaks the others.
 *
 *   1. kp_horary   KP horary chart from the number 1-249
 *   2. kp_moment   KP chart for the moment of the question
 *   3. tajika      Tajika yogas between lagna lord and lord of the matter
 *   4. classical   Classical lagna rules
 *   5. panchanga   Panchanga of the moment and Moon strength
 *   6. arudha      Arudha lagna from the number 1-108
 *   7. ank         Ank Shastra (yes/no)
 */
const { calculateChart, getAllPlanetPositions, dateToJulianDay } = require('../ephemeris');
const { calculateKPMomentChart } = require('../kpHorary');
const { calculateRulingPlanets } = require('../rulingPlanets');
const { calculateAnswer } = require('../ankShastra');
const { getQuestionHouses } = require('../../data/kpQuestionHouses');
const { resolveTzOffsetMinutes } = require('../localTime');
const { SIGNS } = require('../../data/constants');
const { L, line, sName, makeResult, skipped } = require('./common');
const { evaluateTajika } = require('./tajika');
const { evaluateClassicalLagna } = require('./classicalLagna');
const { evaluatePanchanga } = require('./panchanga');

const NAMES = {
  kp_horary: L('KP horary (number 1-249)', 'केपी होरारी (क्रमांक १-२४९)', 'केपी होरारी (संख्या 1-249)'),
  kp_moment: L('KP chart of the moment', 'केपी प्रश्न-क्षण कुंडली', 'केपी प्रश्न-क्षण कुंडली'),
  tajika: L('Tajika yogas', 'ताजिक योग', 'ताजिक योग'),
  classical: L('Classical lagna rules', 'शास्त्रीय लग्न नियम', 'शास्त्रीय लग्न नियम'),
  panchanga: L('Panchanga and Moon strength', 'पंचांग आणि चंद्रबळ', 'पंचांग और चंद्र बल'),
  arudha: L('Arudha lagna (number 1-108)', 'आरूढ लग्न (क्रमांक १-१०८)', 'आरूढ़ लग्न (संख्या 1-108)'),
  ank: L('Ank Shastra', 'अंक शास्त्र', 'अंक शास्त्र'),
};
const ORDER = ['kp_horary', 'kp_moment', 'tajika', 'classical', 'panchanga', 'arudha', 'ank'];

/** Put a finished KP analysis (horary or moment chart) into the common shape. */
function fromKP(id, kp, { dateChecked }) {
  const yn = kp.yesNo;
  const verdict = yn.verdict === 'NO' ? 'NO' : yn.verdict === 'UNCLEAR' ? 'UNCLEAR' : 'YES';
  const reasoning = (yn.reasoning || []).map(text => ({ sign: '0', en: text, mr: text, hi: text, translate: true }));
  const notes = [];
  if (yn.verdict === 'YES_WITH_DELAY') {
    notes.push(L('Yes, but with delay.', 'होय, पण विलंबाने.', 'हाँ, पर विलंब से।'));
  }
  let when = null;
  const best = kp.timing && kp.timing.bestPredictedDate;
  if (verdict === 'YES' && best && best.date) {
    when = {
      from: best.windowFrom || best.date,
      to: best.windowTo || best.date,
      precision: 'day',
      basis: L('Dasha period with Sun and Moon transit', 'दशा काळ आणि रवी-चंद्र गोचर', 'दशा काल और सूर्य-चंद्र गोचर'),
    };
    if (!dateChecked) {
      notes.push(L('This date was not re-checked a few minutes either side, so read it as approximate.',
        'ही तारीख काही मिनिटे मागे-पुढे तपासलेली नाही, म्हणून ती अंदाजे समजा.',
        'यह तिथि कुछ मिनट आगे-पीछे जाँची नहीं गई, इसलिए इसे अनुमानित समझें।'));
    }
  }
  return makeResult(id, NAMES[id], {
    verdict,
    strength: yn.strength === 'weak' ? 'weak' : 'normal',
    basis: yn.basis || null,
    when, reasoning, notes,
    detail: { kpVerdict: yn.verdict, primaryCusp: yn.primaryCusp, subLord: yn.subLord },
  });
}

/** Arudha lagna from a number 1-108: nine navamsas to a sign, counted from Aries. */
function arudhaFromNumber(n) {
  const sign = Math.floor((n - 1) / 9);
  const navamsa = ((n - 1) % 9) + 1;
  return { sign, navamsa, degree: sign * 30 + (navamsa - 0.5) * (30 / 9) };
}

function evaluateArudha({ arudhaNumber, planets, karyaHouse }) {
  const n = parseInt(arudhaNumber, 10);
  if (!Number.isInteger(n) || n < 1 || n > 108) {
    return skipped('arudha', NAMES.arudha, L(
      'No number between 1 and 108 was given, so this method was not used.',
      '१ ते १०८ मधील क्रमांक दिलेला नाही, त्यामुळे ही पद्धत वापरली नाही.',
      '1 से 108 के बीच संख्या नहीं दी गई, इसलिए यह पद्धति उपयोग नहीं हुई।'));
  }
  const a = arudhaFromNumber(n);
  const res = evaluateClassicalLagna({ lagnaDeg: a.degree, planets, karyaHouse }, { id: 'arudha', name: NAMES.arudha });
  res.reasoning.unshift(line('0', L(
    'Number {n} gives {s} as the Arudha lagna (navamsa {v}). The chart is judged from there.',
    'क्रमांक {n} वरून आरूढ लग्न {s} (नवमांश {v}). कुंडली तिथून पाहिली आहे.',
    'संख्या {n} से आरूढ़ लग्न {s} (नवमांश {v})। कुंडली वहाँ से देखी गई है।'),
    { n, s: sName(a.sign), v: a.navamsa }));
  res.detail = { ...res.detail, arudhaNumber: n, arudhaSign: SIGNS[a.sign].en, navamsa: a.navamsa };
  return res;
}

function evaluateAnk({ date, latitude, longitude }) {
  const chartData = calculateChart(date, latitude, longitude);
  const { rulingPlanets } = calculateRulingPlanets(chartData);
  const calc = calculateAnswer(rulingPlanets, 2);
  const yes = calc.answerOption === 1;
  return makeResult('ank', NAMES.ank, {
    verdict: yes ? 'YES' : 'NO',
    strength: 'normal',
    basis: 'remainder',
    reasoning: [
      line('0', L('Total of the ruling planets\' numbers: {t}.', 'शासक ग्रहांच्या अंकांची बेरीज: {t}.', 'शासक ग्रहों के अंकों का योग: {t}।'), { t: calc.totalAnk }),
      line(yes ? '+' : '-', calc.answerExplanation),
      line('0', L('First option is Yes, second is No.', 'पहिली पसंती होय, दुसरी नाही.', 'पहला विकल्प हाँ, दूसरा नहीं।')),
    ],
    notes: [L('Ank Shastra gives yes or no only, no date.', 'अंक शास्त्र फक्त होय/नाही सांगते, तारीख नाही.', 'अंक शास्त्र केवल हाँ/नहीं बताता है, तिथि नहीं।')],
    detail: { totalAnk: calc.totalAnk, dividend: calc.division.dividend, remainder: calc.division.remainder },
  });
}

/**
 * @param {Object} ctx
 * @param {Date}   ctx.date
 * @param {number} ctx.latitude
 * @param {number} ctx.longitude
 * @param {string} ctx.questionCategory
 * @param {Object} [ctx.kpHorary]     finished KP horary result (already computed by the caller)
 * @param {number} [ctx.arudhaNumber] 1-108
 * @param {string} [ctx.timeZone]
 * @param {number} [ctx.tzOffsetMinutes]
 * @returns {Array} one entry per method, in a fixed order
 */
function runAllMethods(ctx) {
  const { date, latitude, longitude, questionCategory = 'general' } = ctx;
  const karyaHouse = getQuestionHouses(questionCategory).primaryCusp;
  const tzOffsetMinutes = resolveTzOffsetMinutes({
    timeZone: ctx.timeZone, tzOffsetMinutes: ctx.tzOffsetMinutes, latitude, longitude, date,
  }).offsetMinutes;

  let chart = null;
  const getChart = () => (chart || (chart = calculateChart(date, latitude, longitude)));
  const positionsAt = (d) => getAllPlanetPositions(dateToJulianDay(d));

  const runners = {
    kp_horary: () => (ctx.kpHorary
      ? fromKP('kp_horary', ctx.kpHorary, { dateChecked: !!ctx.kpHorary.stability })
      : skipped('kp_horary', NAMES.kp_horary, L('No horary number was given.', 'होरारी क्रमांक दिलेला नाही.', 'होरारी संख्या नहीं दी गई।'))),
    kp_moment: () => fromKP('kp_moment',
      calculateKPMomentChart(date, latitude, longitude, questionCategory,
        { timeZone: ctx.timeZone, tzOffsetMinutes: ctx.tzOffsetMinutes }),
      { dateChecked: false }),
    tajika: () => evaluateTajika({
      lagnaDeg: getChart().ascendant, planets: getChart().planets, karyaHouse, date, positionsAt, tzOffsetMinutes }),
    classical: () => evaluateClassicalLagna({ lagnaDeg: getChart().ascendant, planets: getChart().planets, karyaHouse }),
    panchanga: () => evaluatePanchanga({ planets: getChart().planets }),
    arudha: () => evaluateArudha({ arudhaNumber: ctx.arudhaNumber, planets: getChart().planets, karyaHouse }),
    ank: () => evaluateAnk({ date, latitude, longitude }),
  };

  return ORDER.map((id) => {
    try {
      return runners[id]();
    } catch (err) {
      console.error(`Method ${id} failed:`, err.message);
      return makeResult(id, NAMES[id], {
        status: 'error', verdict: null, strength: null,
        reasoning: [line('0', L('This method could not be calculated.', 'ही पद्धत काढता आली नाही.', 'यह पद्धति गणना नहीं हो सकी।'))],
      });
    }
  });
}

/** Plain count of verdicts among the methods that gave one. */
function tally(methods) {
  const t = { yes: 0, no: 0, unclear: 0, used: 0 };
  for (const m of methods) {
    if (m.status !== 'ok') continue;
    t.used++;
    if (m.verdict === 'YES') t.yes++;
    else if (m.verdict === 'NO') t.no++;
    else t.unclear++;
  }
  return t;
}

module.exports = { runAllMethods, tally, arudhaFromNumber, evaluateArudha, evaluateAnk, fromKP, ORDER, NAMES };
