// Hindi names for planets and signs, keyed by the Marathi name already stored in constants.js.
// Kept separate so the constants (and the saved calculation payload) stay unchanged.
const HI_NAME = {
  // planets
  'रवी': 'सूर्य', 'चंद्र': 'चंद्र', 'मंगळ': 'मंगल', 'बुध': 'बुध', 'गुरू': 'गुरु', 'शुक्र': 'शुक्र', 'शनी': 'शनि', 'राहू': 'राहु', 'केतू': 'केतु',
  // signs
  'मेष': 'मेष', 'वृषभ': 'वृषभ', 'मिथुन': 'मिथुन', 'कर्क': 'कर्क', 'सिंह': 'सिंह', 'कन्या': 'कन्या', 'तूळ': 'तुला', 'वृश्चिक': 'वृश्चिक', 'धनु': 'धनु', 'मकर': 'मकर', 'कुंभ': 'कुंभ', 'मीन': 'मीन',
};

// Hindi name for an { en, mr } object; falls back to the English name.
function hiOf(obj) {
  if (!obj) return '';
  return HI_NAME[obj.mr] || obj.en;
}

module.exports = { HI_NAME, hiOf };
