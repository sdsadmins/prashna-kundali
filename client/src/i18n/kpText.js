// kpText(lang, text): translates the English strings the KP engine sends as plain text
// (sign and nakshatra names, weekday, ruling-planet labels, skip reasons, timing descriptions,
// reasoning lines) into Marathi or Hindi. English is returned untouched.
//
// It works by phrase substitution, so names and KP terms are translated and anything it does
// not know stays in English. Stored calculations need no change.

// [english, marathi, hindi]
const TERMS = [
  // planets (the engine uses both "Venus" and "venus")
  ['Sun', 'रवी', 'सूर्य'], ['Moon', 'चंद्र', 'चंद्र'], ['Mars', 'मंगळ', 'मंगल'], ['Mercury', 'बुध', 'बुध'], ['Jupiter', 'गुरू', 'गुरु'],
  ['Venus', 'शुक्र', 'शुक्र'], ['Saturn', 'शनी', 'शनि'], ['Rahu', 'राहू', 'राहु'], ['Ketu', 'केतू', 'केतु'],
  ['sun', 'रवी', 'सूर्य'], ['moon', 'चंद्र', 'चंद्र'], ['mars', 'मंगळ', 'मंगल'], ['mercury', 'बुध', 'बुध'], ['jupiter', 'गुरू', 'गुरु'],
  ['venus', 'शुक्र', 'शुक्र'], ['saturn', 'शनी', 'शनि'], ['rahu', 'राहू', 'राहु'], ['ketu', 'केतू', 'केतु'],
  // signs
  ['Aries', 'मेष', 'मेष'], ['Taurus', 'वृषभ', 'वृषभ'], ['Gemini', 'मिथुन', 'मिथुन'], ['Cancer', 'कर्क', 'कर्क'], ['Leo', 'सिंह', 'सिंह'], ['Virgo', 'कन्या', 'कन्या'],
  ['Libra', 'तूळ', 'तुला'], ['Scorpio', 'वृश्चिक', 'वृश्चिक'], ['Sagittarius', 'धनु', 'धनु'], ['Capricorn', 'मकर', 'मकर'], ['Aquarius', 'कुंभ', 'कुंभ'], ['Pisces', 'मीन', 'मीन'],
  // nakshatras
  ['Ashwini', 'अश्विनी', 'अश्विनी'], ['Bharani', 'भरणी', 'भरणी'], ['Krittika', 'कृत्तिका', 'कृत्तिका'], ['Rohini', 'रोहिणी', 'रोहिणी'], ['Mrigashira', 'मृगशीर्ष', 'मृगशिरा'],
  ['Ardra', 'आर्द्रा', 'आर्द्रा'], ['Punarvasu', 'पुनर्वसू', 'पुनर्वसु'], ['Pushya', 'पुष्य', 'पुष्य'], ['Ashlesha', 'आश्लेषा', 'आश्लेषा'], ['Magha', 'मघा', 'मघा'],
  ['Purva Phalguni', 'पूर्वा फाल्गुनी', 'पूर्वा फाल्गुनी'], ['Uttara Phalguni', 'उत्तरा फाल्गुनी', 'उत्तरा फाल्गुनी'], ['Hasta', 'हस्त', 'हस्त'], ['Chitra', 'चित्रा', 'चित्रा'],
  ['Swati', 'स्वाती', 'स्वाति'], ['Vishakha', 'विशाखा', 'विशाखा'], ['Anuradha', 'अनुराधा', 'अनुराधा'], ['Jyeshtha', 'ज्येष्ठा', 'ज्येष्ठा'], ['Moola', 'मूळ', 'मूल'], ['Mula', 'मूळ', 'मूल'],
  ['Purva Ashadha', 'पूर्वाषाढा', 'पूर्वाषाढ़ा'], ['Uttara Ashadha', 'उत्तराषाढा', 'उत्तराषाढ़ा'], ['Purvashadha', 'पूर्वाषाढा', 'पूर्वाषाढ़ा'], ['Uttarashadha', 'उत्तराषाढा', 'उत्तराषाढ़ा'],
  ['Shravana', 'श्रवण', 'श्रवण'], ['Dhanishtha', 'धनिष्ठा', 'धनिष्ठा'], ['Dhanishta', 'धनिष्ठा', 'धनिष्ठा'], ['Shatabhisha', 'शतभिषा', 'शतभिषा'],
  ['Purva Bhadrapada', 'पूर्वा भाद्रपदा', 'पूर्वा भाद्रपद'], ['Uttara Bhadrapada', 'उत्तरा भाद्रपदा', 'उत्तरा भाद्रपद'], ['Revati', 'रेवती', 'रेवती'],
  // weekdays
  ['Sunday', 'रविवार', 'रविवार'], ['Monday', 'सोमवार', 'सोमवार'], ['Tuesday', 'मंगळवार', 'मंगलवार'], ['Wednesday', 'बुधवार', 'बुधवार'],
  ['Thursday', 'गुरुवार', 'गुरुवार'], ['Friday', 'शुक्रवार', 'शुक्रवार'], ['Saturday', 'शनिवार', 'शनिवार'],
  // ruling-planet labels
  ['Day Lord', 'वार स्वामी', 'वार स्वामी'],
  ['Moon Star Lord', 'चंद्र नक्षत्र स्वामी', 'चंद्र नक्षत्र स्वामी'], ['Moon Sign Lord', 'चंद्र राशी स्वामी', 'चंद्र राशि स्वामी'],
  ['Lagna Star Lord', 'लग्न नक्षत्र स्वामी', 'लग्न नक्षत्र स्वामी'], ['Lagna Sign Lord', 'लग्न राशी स्वामी', 'लग्न राशि स्वामी'],
  ['Lagna Sub Lord', 'लग्न उप-स्वामी', 'लग्न उप स्वामी'], ['Moon Sub Lord', 'चंद्र उप-स्वामी', 'चंद्र उप स्वामी'],
  // timing descriptions
  ['Sun + Moon + Day Lord alignment', 'रवी + चंद्र + वार स्वामी संरेखन', 'सूर्य + चंद्र + वार स्वामी संरेखण'],
  ['Sun + Moon transit alignment', 'रवी + चंद्र गोचर संरेखन', 'सूर्य + चंद्र गोचर संरेखण'],
  ['Strict Moon+Day in favorable dasha period', 'अनुकूल दशा काळात चंद्र+वार (काटेकोर)', 'अनुकूल दशा काल में चंद्र+वार (सख्त)'],
  ['Relaxed Moon+Day in favorable dasha period', 'अनुकूल दशा काळात चंद्र+वार (शिथिल)', 'अनुकूल दशा काल में चंद्र+वार (शिथिल)'],
  ['Star-only Sun transit', 'केवळ नक्षत्र रवी गोचर', 'केवल नक्षत्र सूर्य गोचर'],
  ['Sun transit', 'रवी गोचर', 'सूर्य गोचर'], ['Moon transit', 'चंद्र गोचर', 'चंद्र गोचर'], ['Jupiter transit', 'गुरू गोचर', 'गुरु गोचर'],
  ['Dasha period', 'दशा काळ', 'दशा काल'], ['dasha period', 'दशा काळ', 'दशा काल'], ['transit', 'गोचर', 'गोचर'], ['alignment', 'संरेखन', 'संरेखण'],
  ['Strict', 'काटेकोर', 'सख्त'], ['Relaxed', 'शिथिल', 'शिथिल'],
  // reasoning lines
  ['VERDICT', 'निर्णय', 'निर्णय'], ['WARNING', 'सूचना', 'चेतावनी'],
  ['YES_WITH_DELAY', 'होय (विलंबाने)', 'हाँ (देरी से)'], ['YES', 'होय', 'हाँ'], ['NO', 'नाही', 'नहीं'], ['UNCLEAR', 'अस्पष्ट', 'अस्पष्ट'],
  ['Constellation lord', 'नक्षत्र-स्वामी', 'नक्षत्र स्वामी'], ['Const-lord', 'नक्षत्र-स्वामी', 'नक्षत्र स्वामी'], ['Const lord', 'नक्षत्र-स्वामी', 'नक्षत्र स्वामी'],
  ['const lord', 'नक्षत्र-स्वामी', 'नक्षत्र स्वामी'], ['Const', 'नक्षत्र', 'नक्षत्र'],
  ['Sub-lord', 'उप-स्वामी', 'उप स्वामी'], ['sub-lord', 'उप-स्वामी', 'उप स्वामी'], ['sub lord', 'उप-स्वामी', 'उप स्वामी'], ['Sub', 'उप', 'उप'],
  ['sign lord', 'राशी स्वामी', 'राशि स्वामी'], ['lord', 'स्वामी', 'स्वामी'],
  ['Cusp', 'कस्प', 'कस्प'], ['cusp', 'कस्प', 'कस्प'], ['Health', 'आरोग्य', 'स्वास्थ्य'],
  ['event promised', 'घटना निश्चित', 'घटना निश्चित'], ['direct motion', 'मार्गी गती', 'मार्गी गति'], ['no clear denial', 'स्पष्ट नकार नाही', 'स्पष्ट निषेध नहीं'],
  ['cure denied', 'बरे होणे नाकारले', 'रोगमुक्ति नहीं'], ['no rescue', 'बचाव नाही', 'बचाव नहीं'],
  ['RETROGRADE', 'वक्री', 'वक्री'], ['retrograde', 'वक्री', 'वक्री'], ['retro', 'वक्री', 'वक्री'], ['delays', 'विलंब', 'देरी'],
  ['unfavorable', 'प्रतिकूल', 'प्रतिकूल'], ['favorable', 'अनुकूल', 'अनुकूल'], ['unfav', 'प्रतिकूल', 'प्रतिकूल'], ['fav', 'अनुकूल', 'अनुकूल'],
  ['house(s)', 'भाव', 'भाव'], ['houses', 'भाव', 'भाव'], ['house', 'भाव', 'भाव'], ['shadow planet', 'छाया ग्रह', 'छाया ग्रह'], ['shadow', 'छाया ग्रह', 'छाया ग्रह'],
  ['ownership', 'स्वामित्व', 'स्वामित्व'], ['occupation', 'स्थिती', 'स्थिति'], ['signification', 'कार्येशत्व', 'कारकत्व'],
  ['weakened', 'कमकुवत', 'कमज़ोर'], ['overrides', 'वरचढ ठरतो', 'भारी पड़ता है'], ['rescues', 'वाचवतो', 'बचाता है'],
];

const IDX = { mr: 1, hi: 2 };
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const BY_EN = new Map(TERMS.map((row) => [row[0], row]));
// Longest phrase first, and only whole words: "Sun" must not match inside "Sunday".
const TERM_RE = new RegExp(
  '(?<![A-Za-z])(' + TERMS.map((r) => r[0]).sort((a, b) => b.length - a.length).map(esc).join('|') + ')(?![A-Za-z])',
  'g',
);

// Whole-sentence patterns where word order changes.
const SENTENCES = [
  [/^(\w+) is retrograde$/, (m, x) => ({ mr: `${x} वक्री आहे`, hi: `${x} वक्री है` })],
  [/^(\w+) is combust$/, (m, x) => ({ mr: `${x} अस्त आहे`, hi: `${x} अस्त है` })],
  [/^In constellation of retrograde (\w+)$/, (m, x) => ({ mr: `वक्री ${x} च्या नक्षत्रात`, hi: `वक्री ${x} के नक्षत्र में` })],
  [/^In sub of retrograde (\w+)$/, (m, x) => ({ mr: `वक्री ${x} च्या उपविभागात`, hi: `वक्री ${x} के उप में` })],
];

const words = (lang, s) => s.replace(TERM_RE, (w) => BY_EN.get(w)[IDX[lang]]);

export function kpText(lang, text) {
  if (!IDX[lang] || typeof text !== 'string' || !text) return text;
  for (const [re, build] of SENTENCES) {
    const m = text.match(re);
    if (m) return build(m, words(lang, m[1]))[lang];
  }
  return words(lang, text);
}
