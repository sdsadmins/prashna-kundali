// Helpers for text that is not in the en/mr/hi JSON files.
//
// tr(lang, en, mr, hi)  picks one of three inline strings.
// loc(lang, obj)        picks from a { en, mr, hi } object (signs, planets, nakshatras, server text).
// dateLocale(lang)      locale tag for toLocaleString and friends.
//
// Hindi falls back to English when no Hindi string is given, never to Marathi.
// Older saved calculations carry only { en, mr } names; HI_NAME turns those Marathi names into Hindi.

const HI_NAME = {
  // planets
  'रवी': 'सूर्य', 'चंद्र': 'चंद्र', 'मंगळ': 'मंगल', 'बुध': 'बुध', 'गुरू': 'गुरु', 'शुक्र': 'शुक्र', 'शनी': 'शनि', 'राहू': 'राहु', 'केतू': 'केतु',
  // signs
  'मेष': 'मेष', 'वृषभ': 'वृषभ', 'मिथुन': 'मिथुन', 'कर्क': 'कर्क', 'सिंह': 'सिंह', 'कन्या': 'कन्या', 'तूळ': 'तुला', 'वृश्चिक': 'वृश्चिक', 'धनु': 'धनु', 'मकर': 'मकर', 'कुंभ': 'कुंभ', 'मीन': 'मीन',
  // nakshatras
  'अश्विनी': 'अश्विनी', 'भरणी': 'भरणी', 'कृत्तिका': 'कृत्तिका', 'रोहिणी': 'रोहिणी', 'मृगशीर्ष': 'मृगशिरा', 'आर्द्रा': 'आर्द्रा', 'पुनर्वसू': 'पुनर्वसु', 'पुष्य': 'पुष्य', 'आश्लेषा': 'आश्लेषा',
  'मघा': 'मघा', 'पूर्वा फाल्गुनी': 'पूर्वा फाल्गुनी', 'उत्तरा फाल्गुनी': 'उत्तरा फाल्गुनी', 'हस्त': 'हस्त', 'चित्रा': 'चित्रा', 'स्वाती': 'स्वाति', 'विशाखा': 'विशाखा', 'अनुराधा': 'अनुराधा', 'ज्येष्ठा': 'ज्येष्ठा',
  'मूळ': 'मूल', 'पूर्वाषाढा': 'पूर्वाषाढ़ा', 'उत्तराषाढा': 'उत्तराषाढ़ा', 'श्रवण': 'श्रवण', 'धनिष्ठा': 'धनिष्ठा', 'शतभिषा': 'शतभिषा', 'पूर्वा भाद्रपदा': 'पूर्वा भाद्रपद', 'उत्तरा भाद्रपदा': 'उत्तरा भाद्रपद', 'रेवती': 'रेवती',
  // weekdays
  'रविवार': 'रविवार', 'सोमवार': 'सोमवार', 'मंगळवार': 'मंगलवार', 'बुधवार': 'बुधवार', 'गुरुवार': 'गुरुवार', 'शुक्रवार': 'शुक्रवार', 'शनिवार': 'शनिवार',
};

export const tr = (lang, en, mr, hi) => (lang === 'mr' ? (mr ?? en) : lang === 'hi' ? (hi ?? en) : en);

export const loc = (lang, o) => {
  if (!o) return '';
  if (lang === 'mr') return o.mr ?? o.en;
  if (lang === 'hi') return o.hi ?? HI_NAME[o.mr] ?? o.en;
  return o.en;
};

// Hindi form of a Marathi name string (planet, sign, nakshatra, weekday); returns undefined if unknown.
export const hiName = (mr) => HI_NAME[mr];

export const dateLocale = (lang) => (lang === 'mr' ? 'mr-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN');
