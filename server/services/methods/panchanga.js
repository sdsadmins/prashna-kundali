/**
 * Panchanga of the moment and the Moon's strength.
 *
 * Tithi, nakshatra, yoga and karana are computed from the Sun and Moon; the standard
 * auspicious / inauspicious lists then add or remove a point each. This says whether the
 * moment itself supports the matter. It gives no date.
 *
 *   Tithi   : Rikta (4, 9, 14) and Amavasya are bad; Purna (5, 10, 15) are good.
 *   Moon    : strong from Shukla Dashami to Krishna Panchami, weak from Krishna Ekadashi
 *             to Amavasya; own/exalted sign good, debilitated bad; with Saturn, Mars,
 *             Rahu or Ketu bad; aspected by Jupiter good.
 *   Nakshatra: Dhruva, Mridu, Kshipra good; Ugra and Tikshna bad; Chara and Mishra neutral.
 *   Yoga    : Vishkambha, Atiganda, Shula, Ganda, Vyaghata, Vajra, Vyatipata, Parigha,
 *             Vaidhriti are bad.
 *   Karana  : Vishti (Bhadra) and the fixed karanas Shakuni, Chatushpada, Naga are bad.
 *
 * The lists are the standard muhurta ones; the point thresholds are this app's own.
 */
const { NAKSHATRAS } = require('../../data/constants');
const {
  norm, signIndex, L, line, pName, dignity, moonElongation, aspectsSign,
  makeResult, verdictFromScore,
} = require('./common');

const NAME = L('Panchanga and Moon strength', 'पंचांग आणि चंद्रबळ', 'पंचांग और चंद्र बल');
const NAK_SPAN = 360 / 27;

const TITHI_NAMES = [
  ['Pratipada', 'प्रतिपदा'], ['Dwitiya', 'द्वितीया'], ['Tritiya', 'तृतीया'], ['Chaturthi', 'चतुर्थी'], ['Panchami', 'पंचमी'],
  ['Shashthi', 'षष्ठी'], ['Saptami', 'सप्तमी'], ['Ashtami', 'अष्टमी'], ['Navami', 'नवमी'], ['Dashami', 'दशमी'],
  ['Ekadashi', 'एकादशी'], ['Dwadashi', 'द्वादशी'], ['Trayodashi', 'त्रयोदशी'], ['Chaturdashi', 'चतुर्दशी'],
];
const YOGA_NAMES = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula',
  'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan', 'Parigha', 'Shiva',
  'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];
const BAD_YOGAS = [1, 6, 9, 10, 13, 15, 17, 19, 27];
const MOVABLE_KARANAS = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'];

// Nakshatra index (0-26) → nature
const NAK_NATURE = {};
const setNature = (nature, idx) => idx.forEach(i => { NAK_NATURE[i] = nature; });
setNature('dhruva', [3, 11, 20, 25]);        // Rohini, U.Phalguni, U.Ashadha, U.Bhadrapada
setNature('mridu', [4, 13, 16, 26]);         // Mrigashira, Chitra, Anuradha, Revati
setNature('kshipra', [0, 7, 12]);            // Ashwini, Pushya, Hasta
setNature('chara', [6, 14, 21, 22, 23]);     // Punarvasu, Swati, Shravana, Dhanishtha, Shatabhisha
setNature('ugra', [1, 9, 10, 19, 24]);       // Bharani, Magha, P.Phalguni, P.Ashadha, P.Bhadrapada
setNature('tikshna', [5, 8, 17, 18]);        // Ardra, Ashlesha, Jyeshtha, Moola
setNature('mishra', [2, 15]);                // Krittika, Vishakha

const NATURE_TEXT = {
  dhruva: L('fixed (Dhruva)', 'ध्रुव (स्थिर)', 'ध्रुव (स्थिर)'),
  mridu: L('gentle (Mridu)', 'मृदू', 'मृदु'),
  kshipra: L('swift (Kshipra)', 'क्षिप्र (लघु)', 'क्षिप्र (लघु)'),
  chara: L('movable (Chara)', 'चर', 'चर'),
  ugra: L('fierce (Ugra)', 'उग्र', 'उग्र'),
  tikshna: L('sharp (Tikshna)', 'तीक्ष्ण', 'तीक्ष्ण'),
  mishra: L('mixed (Mishra)', 'मिश्र', 'मिश्र'),
};

/** The five limbs for given sidereal Sun and Moon longitudes. */
function computePanchanga(planets) {
  const elong = moonElongation(planets);
  const tithi = Math.floor(elong / 12) + 1;            // 1-30
  const paksha = tithi <= 15 ? 'shukla' : 'krishna';
  const tithiInPaksha = tithi <= 15 ? tithi : tithi - 15; // 1-15
  let tithiName;
  if (tithi === 15) tithiName = { en: 'Purnima', mr: 'पौर्णिमा', hi: 'पूर्णिमा' };
  else if (tithi === 30) tithiName = { en: 'Amavasya', mr: 'अमावस्या', hi: 'अमावस्या' };
  else {
    const [en, dev] = TITHI_NAMES[tithiInPaksha - 1];
    tithiName = {
      en: `${paksha === 'shukla' ? 'Shukla' : 'Krishna'} ${en}`,
      mr: `${paksha === 'shukla' ? 'शुक्ल' : 'कृष्ण'} ${dev}`,
      hi: `${paksha === 'shukla' ? 'शुक्ल' : 'कृष्ण'} ${dev}`,
    };
  }
  const nakIndex = Math.floor(norm(planets.moon.longitude) / NAK_SPAN);
  const yogaIndex = Math.floor(norm(planets.sun.longitude + planets.moon.longitude) / NAK_SPAN) + 1; // 1-27
  const k = Math.floor(elong / 6); // 0-59
  let karana;
  if (k === 0) karana = 'Kimstughna';
  else if (k <= 56) karana = MOVABLE_KARANAS[(k - 1) % 7];
  else karana = ['Shakuni', 'Chatushpada', 'Naga'][k - 57];
  return {
    elongation: elong, tithi, tithiInPaksha, paksha, tithiName,
    nakshatraIndex: nakIndex, nakshatra: NAKSHATRAS[nakIndex].en, nakshatraNature: NAK_NATURE[nakIndex],
    yogaIndex, yoga: YOGA_NAMES[yogaIndex - 1], karana,
  };
}

function evaluatePanchanga({ planets }) {
  const p = computePanchanga(planets);
  const reasoning = [];
  let score = 0;
  const add = (pts, text, vars) => {
    score += pts;
    reasoning.push(line(pts > 0 ? '+' : pts < 0 ? '-' : '0', text, vars));
  };

  // Tithi
  if (p.tithi === 30) {
    add(-1, L('Tithi: Amavasya, the Moon has no light.', 'तिथी: अमावस्या, चंद्राला प्रकाश नाही.', 'तिथि: अमावस्या, चंद्र में प्रकाश नहीं।'));
  } else if ([4, 9, 14].includes(p.tithiInPaksha)) {
    add(-1, L('Tithi: {t}, a Rikta (empty) tithi.', 'तिथी: {t}, रिक्ता तिथी.', 'तिथि: {t}, रिक्ता तिथि।'), { t: p.tithiName });
  } else if ([5, 10, 15].includes(p.tithiInPaksha)) {
    add(1, L('Tithi: {t}, a Purna (full) tithi.', 'तिथी: {t}, पूर्णा तिथी.', 'तिथि: {t}, पूर्णा तिथि।'), { t: p.tithiName });
  } else {
    add(0, L('Tithi: {t}.', 'तिथी: {t}.', 'तिथि: {t}।'), { t: p.tithiName });
  }

  // Moon's light
  if (p.elongation >= 108 && p.elongation < 240) {
    add(1, L('The Moon is bright (Shukla Dashami to Krishna Panchami): strong.',
      'चंद्र तेजस्वी आहे (शुक्ल दशमी ते कृष्ण पंचमी): बलवान.', 'चंद्र तेजस्वी है (शुक्ल दशमी से कृष्ण पंचमी): बलवान।'));
  } else if (p.elongation >= 300) {
    add(-1, L('The Moon is dark (Krishna Ekadashi to Amavasya): weak.',
      'चंद्र क्षीण आहे (कृष्ण एकादशी ते अमावस्या): दुर्बल.', 'चंद्र क्षीण है (कृष्ण एकादशी से अमावस्या): दुर्बल।'));
  }

  // Moon's sign and company
  const moonSign = signIndex(planets.moon.longitude);
  const dig = dignity('moon', planets);
  if (dig === 'own' || dig === 'exalted') {
    add(1, L('The Moon is in its own or exaltation sign.', 'चंद्र स्वराशीत किंवा उच्च राशीत आहे.', 'चंद्र स्वराशि या उच्च राशि में है।'));
  } else if (dig === 'debilitated') {
    add(-1, L('The Moon is debilitated in Scorpio.', 'चंद्र वृश्चिक राशीत नीच आहे.', 'चंद्र वृश्चिक राशि में नीच है।'));
  }
  const withMoon = ['saturn', 'mars', 'rahu', 'ketu'].filter(k => planets[k] && signIndex(planets[k].longitude) === moonSign);
  if (withMoon.length) {
    add(-1, L('The Moon is with {p}.', 'चंद्र {p} सोबत आहे.', 'चंद्र {p} के साथ है।'), {
      p: { en: withMoon.map(k => pName(k).en).join(', '), mr: withMoon.map(k => pName(k).mr).join(', '), hi: withMoon.map(k => pName(k).hi).join(', ') },
    });
  }
  if (planets.jupiter && (signIndex(planets.jupiter.longitude) === moonSign || aspectsSign('jupiter', planets, moonSign))) {
    add(1, L('Jupiter is with or aspects the Moon.', 'गुरू चंद्रासोबत आहे किंवा चंद्रावर दृष्टी टाकतो.', 'गुरु चंद्र के साथ है या चंद्र को देखता है।'));
  }

  // Nakshatra
  const nak = NAKSHATRAS[p.nakshatraIndex];
  const nakName = { en: nak.en, mr: nak.mr, hi: nak.mr };
  const nature = p.nakshatraNature;
  const natPts = ['dhruva', 'mridu', 'kshipra'].includes(nature) ? 1 : ['ugra', 'tikshna'].includes(nature) ? -1 : 0;
  add(natPts, L('Nakshatra: {n}, {q}.', 'नक्षत्र: {n}, {q}.', 'नक्षत्र: {n}, {q}।'), { n: nakName, q: NATURE_TEXT[nature] });

  // Yoga
  if (BAD_YOGAS.includes(p.yogaIndex)) {
    add(-1, L('Yoga: {y}, inauspicious.', 'योग: {y}, अशुभ.', 'योग: {y}, अशुभ।'), { y: p.yoga });
  } else {
    add(0, L('Yoga: {y}.', 'योग: {y}.', 'योग: {y}।'), { y: p.yoga });
  }

  // Karana
  if (p.karana === 'Vishti') {
    add(-1, L('Karana: Vishti (Bhadra), inauspicious.', 'करण: विष्टी (भद्रा), अशुभ.', 'करण: विष्टि (भद्रा), अशुभ।'));
  } else if (['Shakuni', 'Chatushpada', 'Naga'].includes(p.karana)) {
    add(-1, L('Karana: {k}, a fixed inauspicious karana.', 'करण: {k}, स्थिर अशुभ करण.', 'करण: {k}, स्थिर अशुभ करण।'), { k: p.karana });
  } else {
    add(0, L('Karana: {k}.', 'करण: {k}.', 'करण: {k}।'), { k: p.karana });
  }

  const { verdict, strength } = verdictFromScore(score, { clear: 2, strong: 4 });
  return makeResult('panchanga', NAME, {
    verdict, strength, reasoning,
    basis: 'moment-quality',
    notes: [L('This judges the quality of the moment, not the matter itself. It gives no date.',
      'ही पद्धत प्रश्नाच्या क्षणाची गुणवत्ता पाहते, कार्य नाही. यातून तारीख मिळत नाही.',
      'यह पद्धति प्रश्न के क्षण की गुणवत्ता देखती है, कार्य नहीं। इससे तिथि नहीं मिलती।')],
    detail: { score, ...p },
  });
}

module.exports = { evaluatePanchanga, computePanchanga };
