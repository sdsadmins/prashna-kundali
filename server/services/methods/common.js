/**
 * Shared helpers for the prashna methods.
 *
 * Every method returns the same shape (see makeResult):
 *   { id, name, status, verdict, strength, when, pace, reasoning, basis, notes }
 *   verdict  : 'YES' | 'NO' | 'UNCLEAR'
 *   strength : 'strong' | 'normal' | 'weak'
 *   when     : { from, to, precision, basis } (local dates, YYYY-MM-DD) or null
 *   reasoning: [{ en, mr, hi, sign }]   sign: '+', '-' or '0'
 */
const { SIGNS, PLANETS, COMBUSTION_DEGREES } = require('../../data/constants');
const { hiOf } = require('../../data/hiNames');

const norm = (deg) => ((deg % 360) + 360) % 360;
const signIndex = (deg) => Math.floor(norm(deg) / 30);
const degInSign = (deg) => norm(deg) % 30;

/** Whole-sign house (1-12) of a sign counted from the lagna sign. */
const houseFrom = (lagnaSign, sign) => ((sign - lagnaSign + 12) % 12) + 1;

const SEVEN = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
const ALL_NINE = [...SEVEN, 'rahu', 'ketu'];

const EXALT_SIGN = { sun: 0, moon: 1, mars: 9, mercury: 5, jupiter: 3, venus: 11, saturn: 6 };
const DEBIL_SIGN = { sun: 6, moon: 7, mars: 3, mercury: 11, jupiter: 9, venus: 5, saturn: 0 };

const MOVABLE = [0, 3, 6, 9];
const FIXED = [1, 4, 7, 10];
const signNature = (s) => (MOVABLE.includes(s) ? 'movable' : FIXED.includes(s) ? 'fixed' : 'dual');

/** Three-language text. */
const L = (en, mr, hi) => ({ en, mr, hi: hi || mr });

const pName = (key) => ({ en: PLANETS[key].en, mr: PLANETS[key].mr, hi: hiOf(PLANETS[key]) });
const sName = (idx) => ({ en: SIGNS[idx].en, mr: SIGNS[idx].mr, hi: hiOf(SIGNS[idx]) });

/** Fill {a}, {b}… placeholders in each language with plain values or {en,mr,hi} names. */
function fill(text, vars) {
  const out = {};
  for (const lang of ['en', 'mr', 'hi']) {
    out[lang] = text[lang].replace(/\{(\w+)\}/g, (_, k) => {
      const v = vars[k];
      if (v === undefined || v === null) return '';
      return typeof v === 'object' ? v[lang] : String(v);
    });
  }
  return out;
}

const line = (sign, text, vars) => ({ sign, ...(vars ? fill(text, vars) : text) });

function isCombust(key, planets) {
  const c = COMBUSTION_DEGREES[key];
  if (!c || !planets[key] || !planets.sun) return false;
  let diff = Math.abs(planets[key].longitude - planets.sun.longitude);
  if (diff > 180) diff = 360 - diff;
  return diff <= (planets[key].isRetrograde ? c.retrograde : c.direct);
}

function dignity(key, planets) {
  const s = signIndex(planets[key].longitude);
  if (EXALT_SIGN[key] === s) return 'exalted';
  if (DEBIL_SIGN[key] === s) return 'debilitated';
  if (SIGNS[s].lord === key) return 'own';
  return 'neutral';
}

/** Moon minus Sun, 0-360. 0-180 is the bright half (waxing). */
const moonElongation = (planets) => norm(planets.moon.longitude - planets.sun.longitude);
const isMoonWaxing = (planets) => moonElongation(planets) < 180;

/**
 * Natural benefics and malefics. Jupiter and Venus are benefic, the waxing Moon is benefic,
 * Mercury is benefic unless it shares a sign with a malefic. Sun, Mars, Saturn, Rahu, Ketu
 * and the waning Moon are malefic.
 */
function classifyPlanets(planets) {
  const malefics = ['sun', 'mars', 'saturn', 'rahu', 'ketu'].filter(k => planets[k]);
  const benefics = ['jupiter', 'venus'].filter(k => planets[k]);
  if (planets.moon && planets.sun) (isMoonWaxing(planets) ? benefics : malefics).push('moon');
  if (planets.mercury) {
    const ms = signIndex(planets.mercury.longitude);
    const withMalefic = ['sun', 'mars', 'saturn', 'rahu', 'ketu']
      .some(k => planets[k] && signIndex(planets[k].longitude) === ms);
    (withMalefic ? malefics : benefics).push('mercury');
  }
  return { benefics, malefics };
}

/** Parashari sign aspects: every planet sees the 7th; Mars 4/8, Jupiter 5/9, Saturn 3/10. */
const SPECIAL_ASPECTS = { mars: [4, 8], jupiter: [5, 9], saturn: [3, 10], rahu: [5, 9], ketu: [5, 9] };
function aspectsSign(key, planets, targetSign) {
  const h = houseFrom(signIndex(planets[key].longitude), targetSign);
  return h === 7 || (SPECIAL_ASPECTS[key] || []).includes(h);
}

/** Local calendar date (YYYY-MM-DD) of an instant, at the asker's UTC offset. */
function localDateStr(date, tzOffsetMinutes) {
  return new Date(date.getTime() + (tzOffsetMinutes || 0) * 60000).toISOString().slice(0, 10);
}

function makeResult(id, name, fields) {
  return {
    id,
    name,
    status: 'ok',
    verdict: 'UNCLEAR',
    strength: 'normal',
    when: null,
    pace: null,
    reasoning: [],
    basis: null,
    notes: [],
    ...fields,
  };
}

const skipped = (id, name, reason) => makeResult(id, name, { status: 'skipped', verdict: null, strength: null, reasoning: [line('0', reason)] });

/** Net score → verdict. Thresholds are this app's own convention, not from a text. */
function verdictFromScore(score, { clear = 3, strong = 5 } = {}) {
  if (score === 0) return { verdict: 'UNCLEAR', strength: 'weak' };
  const verdict = score > 0 ? 'YES' : 'NO';
  const mag = Math.abs(score);
  return { verdict, strength: mag >= strong ? 'strong' : mag >= clear ? 'normal' : 'weak' };
}

const PACE = {
  movable: L('Movable sign: matters move quickly', 'चर रास: काम लवकर होते', 'चर राशि: कार्य शीघ्र होता है'),
  fixed: L('Fixed sign: matters move slowly', 'स्थिर रास: कामाला विलंब लागतो', 'स्थिर राशि: कार्य में विलंब होता है'),
  dual: L('Dual sign: neither quick nor slow', 'द्विस्वभाव रास: मध्यम गती', 'द्विस्वभाव राशि: मध्यम गति'),
};

module.exports = {
  norm, signIndex, degInSign, houseFrom, signNature,
  SEVEN, ALL_NINE, EXALT_SIGN, DEBIL_SIGN,
  L, fill, line, pName, sName,
  isCombust, dignity, moonElongation, isMoonWaxing, classifyPlanets, aspectsSign,
  localDateStr, makeResult, skipped, verdictFromScore, PACE,
};
