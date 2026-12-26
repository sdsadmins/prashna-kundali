import { useState } from 'react';
import { useI18n } from '../i18n/useI18n';
import { tr, dateLocale } from '../i18n/tr';
import { kpText } from '../i18n/kpText';

// Monochrome line icons (no emoji): colour comes from the parent text colour
const Ico = ({ d, size = 14, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round" className={`inline-block flex-shrink-0 ${className}`} aria-hidden="true">
    {d.split('|').map((x, i) => <path key={i} d={x} />)}
  </svg>
);
const IC = {
  alert: 'M12 3 2.5 20h19L12 3z|M12 10v4|M12 17.2v.3',
  timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z|M12 9v4l2.5 1.5|M9.5 2.5h5',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z|M12 2.5v2|M12 19.5v2|M2.5 12h2|M19.5 12h2|M5.3 5.3l1.4 1.4|M17.3 17.3l1.4 1.4|M5.3 18.7l1.4-1.4|M17.3 6.7l1.4-1.4',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
};

const PLANET_NAMES = {
  en: { sun: 'Sun', moon: 'Moon', mars: 'Mars', mercury: 'Mercury', jupiter: 'Jupiter', venus: 'Venus', saturn: 'Saturn', rahu: 'Rahu', ketu: 'Ketu' },
  mr: { sun: 'रवी', moon: 'चंद्र', mars: 'मंगळ', mercury: 'बुध', jupiter: 'गुरू', venus: 'शुक्र', saturn: 'शनी', rahu: 'राहू', ketu: 'केतू' },
  hi: { sun: 'सूर्य', moon: 'चंद्र', mars: 'मंगल', mercury: 'बुध', jupiter: 'गुरु', venus: 'शुक्र', saturn: 'शनि', rahu: 'राहु', ketu: 'केतु' },
};

const VERDICT_STYLES = {
  YES: { bg: 'from-emerald-500/20 to-emerald-900/10', border: 'border-emerald-500/40', text: 'text-emerald-400', label: { en: 'YES', mr: 'होय', hi: 'हाँ' } },
  YES_WITH_DELAY: { bg: 'from-yellow-500/20 to-yellow-900/10', border: 'border-yellow-500/40', text: 'text-yellow-400', label: { en: 'YES', mr: 'होय', hi: 'हाँ' } },
  NO: { bg: 'from-red-500/20 to-red-900/10', border: 'border-red-500/40', text: 'text-red-400', label: { en: 'NO', mr: 'नाही', hi: 'नहीं' } },
  UNCLEAR: { bg: 'from-slate-500/20 to-slate-900/10', border: 'border-slate-400/40', text: 'text-slate-300', label: { en: 'UNCLEAR', mr: 'अस्पष्ट', hi: 'अस्पष्ट' } },
};

/** Shown when asking 5 minutes earlier or later would move the predicted date. */
function DateWindowNote({ stability, lang }) {
  const w = stability?.dateWindow;
  if (!w || stability.dateStable || w.from === w.to) return null;
  return (
    <div className="mt-3 mx-auto max-w-sm px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-center">
      <div className="text-amber-300 text-xs font-medium">
        {tr(lang, 'Likely window', 'संभाव्य कालावधी', 'संभावित अवधि')}: {formatDateShort(w.from, lang)} – {formatDateShort(w.to, lang)}
      </div>
      <div className="text-white/40 text-[10px] mt-0.5">
        {tr(
          lang,
          `The date moves by ${w.spreadDays} days if the question is asked ${stability.windowMinutes} minutes earlier or later. Read it as a window, not a fixed day.`,
          `प्रश्न ${stability.windowMinutes} मिनिटे आधी किंवा नंतर विचारल्यास तारीख ${w.spreadDays} दिवसांनी बदलते. ही ठराविक तारीख नसून कालावधी समजा.`,
          `प्रश्न ${stability.windowMinutes} मिनट पहले या बाद में पूछने पर तारीख ${w.spreadDays} दिन बदल जाती है। इसे निश्चित दिन नहीं, अवधि समझें।`)}
      </div>
    </div>
  );
}

/** Shown when the verdict rests on one rule with no supporting signification. */
function WeakVerdictNote({ yesNo, stability, lang }) {
  const weak = yesNo?.strength === 'weak';
  const unstable = stability && stability.verdictStable === false;
  if (!weak && !unstable) return null;
  return (
    <div className="mt-2 text-amber-300/80 text-[11px] text-center">
      {weak && tr(
        lang,
        'Weak indication: promised by the direct-motion rule only, the house significations do not confirm it.',
        'कमकुवत संकेत: फक्त मार्गी गतीच्या नियमाने, भाव कार्यकत्व याला पुष्टी देत नाही.',
        'कमज़ोर संकेत: केवल मार्गी गति के नियम से, भाव कार्यकत्व इसकी पुष्टि नहीं करता।')}
      {weak && unstable && ' '}
      {unstable && tr(
        lang,
        `The verdict itself changes if asked ${stability.windowMinutes} minutes earlier or later.`,
        `प्रश्न ${stability.windowMinutes} मिनिटे आधी किंवा नंतर विचारल्यास निर्णयच बदलतो.`,
        `प्रश्न ${stability.windowMinutes} मिनट पहले या बाद में पूछने पर निर्णय ही बदल जाता है।`)}
    </div>
  );
}

function pName(key, lang) {
  return PLANET_NAMES[lang]?.[key] || PLANET_NAMES.en[key] || key;
}

function formatDate(isoStr, lang) {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  return d.toLocaleDateString(dateLocale(lang), {
    day: 'numeric', month: 'long', year: 'numeric'
  });
}

function formatDateShort(isoStr, lang) {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  return d.toLocaleDateString(dateLocale(lang), {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

/**
 * Get the best predicted date from timing data.
 * Uses the book's method: Sun transit = month, Moon + Day Lord = exact day.
 * bestPredictedDate is computed server-side by combining all three.
 */
function getPredictedDate(timing) {
  if (timing.bestPredictedDate) return timing.bestPredictedDate;
  // Fallback for old timing format
  if (timing.jupiterTransit) return { date: timing.jupiterTransit.date, confidence: 'low', method: 'jupiter-transit' };
  if (timing.sunTransit) return { date: timing.sunTransit.date, confidence: 'low', method: 'sun-transit' };
  if (timing.moonTransit) return { date: timing.moonTransit.date, confidence: 'low', method: 'moon-transit' };
  return null;
}

function HowItWorksTooltip({ lang }) {
  return (
    <span className="relative group cursor-help ml-2">
      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-purple-400/50 text-purple-300 text-[10px] leading-none select-none">?</span>
      <div className="absolute right-0 top-6 z-50 hidden group-hover:block w-[340px] bg-[#1a1025] border border-purple-500/30 rounded-xl shadow-2xl p-4 text-xs text-white/80 leading-relaxed">
        <div className="text-purple-300 font-semibold mb-2">
          {tr(lang, 'How KP Horary Works', 'KP होरारी कसे काम करते?', 'KP होरारी कैसे काम करता है?')}
        </div>
        <div className="space-y-2.5">
          <div>
            <div className="text-indigo-300 font-medium mb-0.5">{tr(lang, '1. Horary Number \u2192 Lagna', '१. होरारी क्रमांक → लग्न', '१. होरारी संख्या → लग्न')}</div>
            <div className="text-white/60">{tr(
              lang,
              'Lookup the number in 249 sub-table \u2192 get Sign Lord, Star Lord, Sub Lord',
              '249 उप-विभागांमधून क्रमांक शोधतो → राशी स्वामी, नक्षत्र स्वामी, उप-स्वामी मिळतात',
              '249 उप-विभागों में संख्या खोजते हैं → राशि स्वामी, नक्षत्र स्वामी, उप स्वामी मिलते हैं')}</div>
          </div>
          <div>
            <div className="text-indigo-300 font-medium mb-0.5">{tr(lang, '2. Five Ruling Planets', '२. ५ रुलिंग ग्रह', '२. ५ रूलिंग ग्रह')}</div>
            <div className="text-white/60">{tr(
              lang,
              "Day Lord + Moon Star Lord + Moon Sign Lord + Lagna Star Lord + Lagna Sign Lord. Planet in constellation or sub of retrograde \u2192 rejected.",
              'वार स्वामी + चंद्र नक्षत्र स्वामी + चंद्र राशी स्वामी + लग्न नक्षत्र स्वामी + लग्न राशी स्वामी. वक्री ग्रहाच्या नक्षत्र/उप मध्ये असलेले → वगळले.',
              'वार स्वामी + चंद्र नक्षत्र स्वामी + चंद्र राशि स्वामी + लग्न नक्षत्र स्वामी + लग्न राशि स्वामी. वक्री ग्रह के नक्षत्र/उप में स्थित ग्रह → छोड़ दिए जाते हैं.')}</div>
          </div>
          <div>
            <div className="text-emerald-300 font-medium mb-0.5">{tr(lang, '3. YES / NO Verdict', '३. होय/नाही निर्णय', '३. हाँ/नहीं निर्णय')}</div>
            <div className="text-white/60">{tr(
              lang,
              'Check which houses the Sub Lord signifies. Favorable houses for the category dominate \u2192 YES. Otherwise \u2192 NO. Star lord retro \u2192 YES with delay.',
              'उप-स्वामी कोणत्या गृहांचा कारक आहे ते तपासतो. प्रश्न विषयाचे अनुकूल गृह बहुसंख्य → होय, नाहीतर → नाही. नक्षत्र स्वामी वक्री → विलंबासह होय.',
              'उप स्वामी किन भावों का कारक है, यह जाँचते हैं. प्रश्न विषय के अनुकूल भाव बहुमत में → हाँ, अन्यथा → नहीं. नक्षत्र स्वामी वक्री → विलंब के साथ हाँ.')}</div>
          </div>
          <div>
            <div className="text-yellow-300 font-medium mb-0.5">{tr(lang, '4. Timing (only if YES)', '४. काल निर्धारण (होय असल्यास)', '४. समय निर्धारण (केवल हाँ होने पर)')}</div>
            <div className="text-white/60">{tr(
              lang,
              'Dasha period \u2192 year. Sun transit \u2192 month. Moon + Day Lord \u2192 day. Shookshma dasha \u2192 exact date. All layers converge \u2192 high confidence.',
              'दशा काळ → वर्ष/महिने. सूर्य गोचर → महिना. चंद्र + वारनाथ → दिवस. शूक्ष्म दशा → अचूक तारीख. सर्व स्तर जुळतात → उच्च विश्वास.',
              'दशा काल → वर्ष/महीने. सूर्य गोचर → महीना. चंद्र + वार स्वामी → दिन. सूक्ष्म दशा → सटीक तारीख. सभी स्तर मिलते हैं → उच्च विश्वास.')}</div>
          </div>
        </div>
        <div className="mt-2 pt-2 border-t border-white/10 text-white/30 text-[10px]">
          {tr(lang, 'Source: KP Reader VI \u2014 K.S. Krishnamurti', 'स्रोत: KP Reader VI — के.एस. कृष्णमूर्ती', 'स्रोत: KP Reader VI — के.एस. कृष्णमूर्ति')}
        </div>
      </div>
    </span>
  );
}

export default function KPResultPanel({ result }) {
  const { lang } = useI18n();
  const [expanded, setExpanded] = useState({});

  if (!result || result.mode !== 'kp') return null;

  const { yesNo, subEntry, rulingPlanets, dashaBalance, timing, significators, planets, houses, question, kpQuestionType, eventType, stability } = result;
  const isUnclear = yesNo.verdict === 'UNCLEAR';
  const v = VERDICT_STYLES[yesNo.verdict] || VERDICT_STYLES.NO;
  const borderline = yesNo.borderlineWarning;
  const isYes = yesNo.verdict === 'YES' || yesNo.verdict === 'YES_WITH_DELAY';
  const prediction = isYes ? getPredictedDate(timing) : null;
  const predictedDate = prediction?.date || null;
  const isTimingMode = kpQuestionType === 'timing';

  const toggle = (key) => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  // Confidence label helper
  function confidenceLabel(pred) {
    if (!pred) return '';
    const m = pred.method || '';
    if (m.includes('shookshma')) return tr(lang, 'Dasha + Transit + Shookshma alignment', 'दशा + गोचर + शूक्ष्म संरेखन', 'दशा + गोचर + सूक्ष्म संरेखण');
    if (m === 'transit-dasha-moon') return tr(lang, 'Dasha + Sun + Moon + Day Lord alignment', 'दशा + सूर्य + चंद्र + वारनाथ संरेखन', 'दशा + सूर्य + चंद्र + वार स्वामी संरेखण');
    if (m === 'transit-dasha') return tr(lang, 'Dasha + Sun transit alignment', 'दशा + सूर्य गोचर संरेखन', 'दशा + सूर्य गोचर संरेखण');
    if (m === 'moon-day-match') return tr(lang, 'Moon + Day Lord alignment', 'चंद्र + वारनाथ संरेखन', 'चंद्र + वार स्वामी संरेखण');
    if (pred.confidence === 'high') return tr(lang, 'Sun + Moon + Day Lord alignment', 'सूर्य + चंद्र + वारनाथ संरेखन', 'सूर्य + चंद्र + वार स्वामी संरेखण');
    if (pred.confidence === 'medium') return tr(lang, 'Sun + Moon transit alignment', 'सूर्य + चंद्र गोचर', 'सूर्य + चंद्र गोचर संरेखण');
    if (pred.method === 'dasha-period') return tr(lang, 'Based on Dasha period', 'दशा काळ आधारित', 'दशा काल आधारित');
    return tr(lang, 'Based on Jupiter transit', 'गुरू गोचर आधारित', 'गुरु गोचर आधारित');
  }

  // Readable cast method label from raw method string
  function castMethodLabel(pred) {
    if (!pred?.method) return null;
    const m = pred.method;
    const parts = [];
    if (m.includes('transit-dasha')) parts.push(tr(lang, 'Transit+Dasha', 'गोचर+दशा', 'गोचर+दशा'));
    else if (m.includes('moon-day')) parts.push(tr(lang, 'Moon+Day', 'चंद्र+वार', 'चंद्र+वार'));
    else if (m.includes('dasha')) parts.push(tr(lang, 'Dasha', 'दशा', 'दशा'));
    else if (m.includes('sun-transit')) parts.push(tr(lang, 'Sun Transit', 'सूर्य गोचर', 'सूर्य गोचर'));
    else if (m.includes('jupiter')) parts.push(tr(lang, 'Jupiter Transit', 'गुरू गोचर', 'गुरु गोचर'));
    else parts.push(m);
    if (m.includes('moon') && !m.includes('moon-day')) parts.push(tr(lang, 'Moon', 'चंद्र', 'चंद्र'));
    if (m.includes('shookshma')) parts.push(tr(lang, 'Shookshma', 'शूक्ष्म', 'सूक्ष्म'));
    if (m.includes('retro-delay')) parts.push(tr(lang, 'Retro Delay', 'वक्री विलंब', 'वक्री विलंब'));
    if (m.includes('day-lord')) parts.push(tr(lang, 'Day Lord', 'वारनाथ', 'वार स्वामी'));
    return parts.join(' → ');
  }

  // Parse timing description to extract structured parts
  function parseTimingDesc(pred) {
    if (!pred?.description) return null;
    const desc = pred.description;
    const parts = {};
    // Extract dasha period: "in venus-jupiter-moon Dasha period" or "in venus-jupiter-moon (2/3 RP)"
    const dashaMatch = desc.match(/in\s+(\w+-\w+-\w+)\s/);
    if (dashaMatch) {
      const [maha, bhukti, anthra] = dashaMatch[1].split('-');
      parts.maha = maha;
      parts.bhukti = bhukti;
      parts.anthra = anthra;
    }
    // Extract shookshma lord: "→ jupiter shookshma"
    const shkMatch = desc.match(/→\s+(\w+)\s+shookshma/);
    if (shkMatch) parts.shookshma = shkMatch[1];
    // Extract Sun transit date
    const sunMatch = desc.match(/Sun transit\s+(\d{4}-\d{2}-\d{2})/);
    if (sunMatch) parts.sunDate = sunMatch[1];
    // Extract Moon date and day
    const moonMatch = desc.match(/Moon\s+(\d{4}-\d{2}-\d{2})\s+\((\w+)\)/);
    if (moonMatch) { parts.moonDate = moonMatch[1]; parts.moonDay = moonMatch[2]; }
    return parts;
  }

  return (
    <div className="space-y-4">
      {/* TIMING MODE: Hero is the predicted date, verdict is a small badge */}
      {isTimingMode && isYes && (
        <div className="card-glass p-5 bg-gradient-to-br from-indigo-500/20 to-indigo-900/10 border border-indigo-500/40">
          {question && (
            <p className="text-white/60 text-sm mb-3 italic">&quot;{question}&quot;</p>
          )}
          {/* Small verdict badge */}
          <div className="flex items-center gap-2 mb-4">
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${v.border} ${v.text} bg-white/5`}>
              {v.label[lang] || v.label.en}
              {yesNo.verdict === 'YES_WITH_DELAY' && <span className="ml-1 opacity-70">{tr(lang, '(with delay)', '(विलंबासह)', '(विलंब के साथ)')}</span>}
            </span>
            <span className="text-white/30 text-xs">{tr(lang, 'KP Horary Verdict', 'केपी होरारी निर्णय', 'केपी होरारी निर्णय')}<HowItWorksTooltip lang={lang} /></span>
          </div>
          <WeakVerdictNote yesNo={yesNo} stability={stability} lang={lang} />
          {/* Borderline cusp warning */}
          {borderline && (
            <div className="mb-3 px-3 py-2 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-center">
              <span className="text-yellow-400 text-[10px] font-medium">
                <Ico d={IC.alert} size={11} className="mr-1 -mt-0.5" />
                {tr(lang, 'Borderline Sub Lord', 'सीमावर्ती उप-स्वामी', 'सीमावर्ती उप स्वामी')}
              </span>
              <span className="text-white/40 text-[10px] ml-1">
                — {tr(
                  lang,
                  `Cusp ${yesNo.primaryCusp} is ${borderline.distArcmin}' from boundary`,
                  `कुस्प ${yesNo.primaryCusp} सीमेपासून ${borderline.distArcmin}'`,
                  `कस्प ${yesNo.primaryCusp} सीमा से ${borderline.distArcmin}' दूर`)}
              </span>
            </div>
          )}
          {/* Big timing hero */}
          {predictedDate ? (
            <div className="text-center">
              {/* For period-type questions: show favorable period first */}
              {eventType === 'period' && timing?.transitDashaIntersections?.[0]?.period && (() => {
                const topPeriod = timing.transitDashaIntersections[0].period;
                return (
                  <div className="mb-4 pb-3 border-b border-white/10">
                    <div className="text-white/50 text-xs mb-1">
                      {tr(lang, 'Favorable Period', 'अनुकूल काळ', 'अनुकूल काल')}
                    </div>
                    <div className="text-xl font-bold text-emerald-400">
                      {formatDate(topPeriod.startDate, lang)} — {formatDate(topPeriod.endDate, lang)}
                    </div>
                    <div className="text-white/40 text-[10px] mt-1">
                      {tr(lang, 'Dasha', 'दशा', 'दशा')}: {pName(topPeriod.mahaDasha, lang)}-{pName(topPeriod.bhukti, lang)}-{pName(topPeriod.anthra, lang)}
                    </div>
                  </div>
                );
              })()}
              <div className="text-white/50 text-xs mb-1">
                {eventType === 'period'
                  ? (tr(lang, 'Key Turning Point', 'महत्त्वाचा वळणबिंदू', 'महत्वपूर्ण मोड़'))
                  : (tr(lang, 'Predicted Date', 'अंदाजित तारीख', 'अनुमानित तारीख'))}
              </div>
              <div className={`${eventType === 'period' ? 'text-2xl' : 'text-3xl'} font-bold text-white`}>
                {formatDate(predictedDate, lang)}
                {prediction?.dayName && <span className="text-xl text-white/60 ml-2">({kpText(lang, prediction.dayName)})</span>}
              </div>
              <div className="text-white/40 text-xs mt-2">{confidenceLabel(prediction)}</div>
              <DateWindowNote stability={stability} lang={lang} />
              {prediction?.confidencePct && (
                <div className="mt-2 flex items-center justify-center gap-2 flex-wrap">
                  <span className={`inline-block px-2 py-0.5 text-xs rounded-full ${
                    prediction.confidencePct >= 70 ? 'bg-emerald-500/20 text-emerald-400' :
                    prediction.confidencePct >= 50 ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {prediction.confidencePct}% {tr(lang, 'confidence', 'विश्वास', 'विश्वास')}
                  </span>
                  {castMethodLabel(prediction) && (
                    <span className="inline-block px-2 py-0.5 text-xs rounded-full bg-blue-500/15 text-blue-400">
                      {castMethodLabel(prediction)}
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center text-white/40 text-sm py-2">
              {tr(lang, 'Exact transit date not available — see Dasha period below', 'गोचर स्थिती आधारित अचूक तारीख उपलब्ध नाही', 'गोचर पर आधारित सटीक तारीख उपलब्ध नहीं — नीचे दशा काल देखें')}
            </div>
          )}
          {/* Sub-lord qualitative insight */}
          {isYes && yesNo.subLordQuality && (
            <div className="mt-3 pt-3 border-t border-white/10 text-center">
              <div className="text-white/30 text-[10px] mb-0.5">{tr(lang, `Sub-lord ${pName(yesNo.subLord, lang)} indicates:`, `उप-स्वामी ${pName(yesNo.subLord, lang)} सूचित करतो:`, `उप स्वामी ${pName(yesNo.subLord, lang)} संकेत देता है:`)}</div>
              <div className="text-white/60 text-xs italic">{yesNo.subLordQuality[lang] || yesNo.subLordQuality.en}</div>
            </div>
          )}
        </div>
      )}

      {/* TIMING MODE + NO verdict: show timing unavailable notice */}
      {isTimingMode && !isYes && (
        <div className="card-glass p-5 bg-gradient-to-br from-red-500/10 to-red-900/5 border border-red-500/30">
          {question && (
            <p className="text-white/60 text-sm mb-3 italic">&quot;{question}&quot;</p>
          )}
          <div className="flex items-center gap-2 mb-3">
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${v.border} ${v.text} bg-white/5`}>
              {v.label[lang] || v.label.en}
            </span>
            <span className="text-white/30 text-xs">{tr(lang, 'KP Horary Verdict', 'केपी होरारी निर्णय', 'केपी होरारी निर्णय')}<HowItWorksTooltip lang={lang} /></span>
          </div>
          <div className={`${isUnclear ? 'text-slate-300/80' : 'text-red-400/70'} text-sm text-center`}>
            {isUnclear ? tr(
              lang,
              'The chart does not give a clear yes or no — timing not applicable',
              'कुंडली स्पष्ट होय किंवा नाही देत नाही — काल निर्धारण लागू नाही',
              'कुंडली स्पष्ट हाँ या नहीं नहीं देती — समय निर्धारण लागू नहीं') : tr(
              lang,
              'Sub-lord analysis indicates this will not materialize — timing not applicable',
              'उप-स्वामी विश्लेषणानुसार ही घटना घडणार नाही — काल निर्धारण लागू नाही',
              'उप स्वामी विश्लेषण के अनुसार यह घटना नहीं होगी — समय निर्धारण लागू नहीं')}
          </div>
          {borderline && (
            <div className="mt-3 px-3 py-2 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-center">
              <span className="text-yellow-400 text-[10px] font-medium">
                <Ico d={IC.alert} size={11} className="mr-1 -mt-0.5" />
                {tr(lang, 'Borderline Sub Lord', 'सीमावर्ती उप-स्वामी', 'सीमावर्ती उप स्वामी')}
              </span>
              <span className="text-white/40 text-[10px] ml-1">
                — {tr(
                  lang,
                  `Cusp ${yesNo.primaryCusp} is ${borderline.distArcmin}' from boundary — different software may give a different verdict`,
                  `कुस्प ${yesNo.primaryCusp} सीमेपासून ${borderline.distArcmin}' — भिन्न सॉफ्टवेअर वेगळा निर्णय देऊ शकतात`,
                  `कस्प ${yesNo.primaryCusp} सीमा से ${borderline.distArcmin}' दूर — अलग सॉफ्टवेयर अलग निर्णय दे सकते हैं`)}
              </span>
            </div>
          )}
        </div>
      )}

      {/* YES/NO MODE (default): Verdict Card with prominent date */}
      {!isTimingMode && (
        <div className={`card-glass p-5 bg-gradient-to-br ${v.bg} border ${v.border}`}>
          {question && (
            <p className="text-white/60 text-sm mb-3 italic">&quot;{question}&quot;</p>
          )}
          <div className="text-center">
            <div className={`text-4xl font-bold ${v.text} mb-2`}>
              {v.label[lang] || v.label.en}
            </div>
            {yesNo.verdict === 'YES_WITH_DELAY' && (
              <div className="text-yellow-400/70 text-xs mb-2">
                {tr(lang, '(with delay)', '(विलंबासह)', '(विलंब के साथ)')}
              </div>
            )}
            <div className="text-white/50 text-sm flex items-center justify-center">
              {tr(lang, 'KP Horary Verdict', 'केपी होरारी निर्णय', 'केपी होरारी निर्णय')}
              <HowItWorksTooltip lang={lang} />
            </div>
            <WeakVerdictNote yesNo={yesNo} stability={stability} lang={lang} />
          </div>

          {/* Borderline cusp warning */}
          {borderline && (
            <div className="mt-3 mx-auto max-w-sm px-3 py-2 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-center">
              <div className="text-yellow-400 text-xs font-medium mb-0.5">
                <Ico d={IC.alert} size={11} className="mr-1 -mt-0.5" />
                {tr(lang, 'Borderline Sub Lord', 'सीमावर्ती उप-स्वामी', 'सीमावर्ती उप स्वामी')}
              </div>
              <div className="text-white/50 text-[10px] leading-relaxed">
                {tr(
                  lang,
                  `Cusp ${yesNo.primaryCusp} is only ${borderline.distArcmin}' from sub boundary — different software may give a different verdict`,
                  `कुस्प ${yesNo.primaryCusp} उप-सीमेपासून फक्त ${borderline.distArcmin}' अंतरावर आहे — भिन्न सॉफ्टवेअर वेगळा निर्णय देऊ शकतात`,
                  `कस्प ${yesNo.primaryCusp} उप-सीमा से केवल ${borderline.distArcmin}' की दूरी पर है — अलग सॉफ्टवेयर अलग निर्णय दे सकते हैं`)}
              </div>
            </div>
          )}

          {/* Predicted Date — prominently shown for YES verdicts */}
          {isYes && predictedDate && (
            <div className="mt-4 pt-4 border-t border-white/10 text-center">
              <div className="text-white/50 text-xs mb-1">
                {tr(lang, 'Predicted Date', 'अंदाजित तारीख', 'अनुमानित तारीख')}
              </div>
              <div className="text-2xl font-bold text-white">
                {formatDate(predictedDate, lang)}
                {prediction?.dayName && <span className="text-lg text-white/60 ml-2">({kpText(lang, prediction.dayName)})</span>}
              </div>
              <div className="text-white/40 text-xs mt-1">{confidenceLabel(prediction)}</div>
              <DateWindowNote stability={stability} lang={lang} />
              {prediction?.confidencePct && (
                <div className="mt-1 flex items-center justify-center gap-2 flex-wrap">
                  <span className={`inline-block px-2 py-0.5 text-xs rounded-full ${
                    prediction.confidencePct >= 70 ? 'bg-emerald-500/20 text-emerald-400' :
                    prediction.confidencePct >= 50 ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {prediction.confidencePct}% {tr(lang, 'confidence', 'विश्वास', 'विश्वास')}
                  </span>
                  {castMethodLabel(prediction) && (
                    <span className="inline-block px-2 py-0.5 text-xs rounded-full bg-blue-500/15 text-blue-400">
                      {castMethodLabel(prediction)}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Sub-lord qualitative insight */}
          {isYes && yesNo.subLordQuality && (
            <div className="mt-3 pt-3 border-t border-white/10 text-center">
              <div className="text-white/30 text-[10px] mb-0.5">{tr(lang, `Sub-lord ${pName(yesNo.subLord, lang)} indicates:`, `उप-स्वामी ${pName(yesNo.subLord, lang)} सूचित करतो:`, `उप स्वामी ${pName(yesNo.subLord, lang)} संकेत देता है:`)}</div>
              <div className="text-white/60 text-xs italic">{yesNo.subLordQuality[lang] || yesNo.subLordQuality.en}</div>
            </div>
          )}

          {/* For NO verdict — show reason */}
          {!isYes && (
            <div className="mt-4 pt-4 border-t border-white/10 text-center">
              <div className={`${isUnclear ? 'text-slate-300/80' : 'text-red-400/70'} text-xs`}>
                {isUnclear ? tr(
                  lang,
                  'The chart does not give a clear yes or no',
                  'कुंडली स्पष्ट होय किंवा नाही देत नाही',
                  'कुंडली स्पष्ट हाँ या नहीं नहीं देती') : tr(
                  lang,
                  'Sub-lord analysis indicates this will not materialize',
                  'उप-स्वामी विश्लेषणानुसार हे घडणार नाही',
                  'उप स्वामी विश्लेषण के अनुसार यह नहीं होगा')}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Speed of Realization indicator */}
      {isYes && timing?.realizationSpeed && (() => {
        const rs = timing.realizationSpeed;
        const styles = {
          immediate: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/40', text: 'text-emerald-400', label: { en: 'Immediate', mr: 'तत्काळ', hi: 'तत्काल' } },
          soon:      { bg: 'bg-green-500/10',   border: 'border-green-500/40',   text: 'text-green-400',   label: { en: 'Soon', mr: 'लवकर', hi: 'जल्दी' } },
          normal:    { bg: 'bg-amber-500/10',   border: 'border-amber-500/40',   text: 'text-amber-400',   label: { en: 'Normal', mr: 'सामान्य', hi: 'सामान्य' } },
          delayed:   { bg: 'bg-orange-500/10',  border: 'border-orange-500/40',  text: 'text-orange-400',  label: { en: 'Delayed', mr: 'विलंबित', hi: 'विलंबित' } },
        };
        const s = styles[rs.overallSpeed] || styles.normal;
        const fruitLabel = { 'fruitful': { en: 'fruitful', mr: 'फलदायी', hi: 'फलदायी' }, 'semi-fruitful': { en: 'semi-fruitful', mr: 'अर्ध-फलदायी', hi: 'अर्ध-फलदायी' }, 'barren': { en: 'barren', mr: 'वांझ', hi: 'बंजर' } }[rs.eleventhCuspSign.type];
        const speedLabel = { fast: { en: 'fast', mr: 'वेगवान', hi: 'तेज़' }, medium: { en: 'medium', mr: 'मध्यम', hi: 'मध्यम' }, slow: { en: 'slow', mr: 'मंद', hi: 'धीमा' } }[rs.eleventhCuspSubLord.speed];
        return (
          <div className={`card-glass p-3 ${s.bg} border ${s.border}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-white/60"><Ico d={IC.timer} size={18} /></span>
                <div>
                  <div className="text-white/50 text-[10px] uppercase tracking-wider">
                    {tr(lang, 'Speed of Realization', 'घटनेचा वेग', 'घटना की गति')}
                  </div>
                  <div className={`text-sm font-bold ${s.text}`}>
                    {s.label[lang] || s.label.en}
                    <span className="text-white/50 font-normal ml-2 text-xs">
                      — {rs.description[lang] || rs.description.en}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-white/10 text-[10px] text-white/40 flex flex-wrap gap-x-3 gap-y-1">
              <span>
                {tr(lang, '11th cusp sub lord', '११वा उप-स्वामी', '११वाँ उप स्वामी')}:{' '}
                <span className="text-white/70">{pName(rs.eleventhCuspSubLord.planet, lang)}</span>{' '}
                ({speedLabel[lang] || speedLabel.en})
              </span>
              <span>
                {tr(lang, '11th cusp sign', '११वी राशी', '११वीं राशि')}:{' '}
                <span className="text-white/70">{kpText(lang, rs.eleventhCuspSign.sign)}</span>{' '}
                ({fruitLabel[lang] || fruitLabel.en})
              </span>
            </div>
          </div>
        );
      })()}

      {/* Timing Breakdown — layered convergence view */}
      {isYes && timing && (
        <div className="card-glass p-4">
          <h3 className="text-gold text-sm font-medium mb-3">
            {tr(lang, 'Timing Analysis', 'काल निर्धारण विश्लेषण', 'समय निर्धारण विश्लेषण')}
          </h3>

          {/* Layered timing breakdown */}
          {prediction && (() => {
            const parts = parseTimingDesc(prediction);
            const method = prediction.method || '';
            const hasDasha = parts?.maha;
            const hasSun = parts?.sunDate;
            const hasMoon = parts?.moonDate;
            const hasShookshma = parts?.shookshma;

            // Timing layers with convergence indicator
            const layers = [];
            if (hasDasha) layers.push({ key: 'dasha', color: 'purple', icon: '◈' });
            if (hasSun) layers.push({ key: 'sun', color: 'amber', icon: 'sun' });
            if (hasMoon) layers.push({ key: 'moon', color: 'blue', icon: 'moon' });
            if (hasShookshma) layers.push({ key: 'shookshma', color: 'emerald', icon: '◉' });
            if (method === 'moon-day-match') layers.push({ key: 'moon-only', color: 'blue', icon: 'moon' });

            return (
              <div className="space-y-2.5">
                {/* Active Dasha Period */}
                {hasDasha && (
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 text-xs">◈</div>
                    <div className="flex-1">
                      <div className="text-white/50 text-[10px] uppercase tracking-wider">{tr(lang, 'Dasha Period', 'दशा काळ', 'दशा काल')}</div>
                      <div className="text-white text-sm font-medium">
                        {pName(parts.maha, lang)}-{pName(parts.bhukti, lang)}-{pName(parts.anthra, lang)}
                      </div>
                    </div>
                  </div>
                )}

                {/* Sun Transit */}
                {hasSun && (
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 text-xs"><Ico d={IC.sun} size={13} /></div>
                    <div className="flex-1 flex justify-between items-center">
                      <div>
                        <div className="text-white/50 text-[10px] uppercase tracking-wider">{tr(lang, 'Sun Transit → Month', 'सूर्य गोचर → महिना', 'सूर्य गोचर → महीना')}</div>
                        {timing.sunTransit?.targetRange && (
                          <div className="text-white/30 text-[10px]">
                            {pName(timing.sunTransit.targetRange.signLord, lang)}/{pName(timing.sunTransit.targetRange.starLord, lang)}/{pName(timing.sunTransit.targetRange.subLord, lang)}
                          </div>
                        )}
                      </div>
                      <div className="text-amber-400/80 text-sm font-medium">{formatDateShort(parts.sunDate, lang)}</div>
                    </div>
                  </div>
                )}

                {/* Moon + Day Lord */}
                {(hasMoon || method === 'moon-day-match') && (
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 text-xs"><Ico d={IC.moon} size={13} /></div>
                    <div className="flex-1 flex justify-between items-center">
                      <div>
                        <div className="text-white/50 text-[10px] uppercase tracking-wider">{tr(lang, 'Moon + Day Lord → Day', 'चंद्र + वारनाथ → दिवस', 'चंद्र + वार स्वामी → दिन')}</div>
                        {(parts?.moonDay || prediction.dayName) && (
                          <div className="text-white/30 text-[10px]">{kpText(lang, parts?.moonDay || prediction.dayName)}</div>
                        )}
                      </div>
                      <div className="text-blue-400/80 text-sm font-medium">
                        {formatDateShort(hasMoon ? parts.moonDate : prediction.date, lang)}
                      </div>
                    </div>
                  </div>
                )}

                {/* Shookshma */}
                {hasShookshma && (
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 text-[10px]">◉</div>
                    <div className="flex-1">
                      <div className="text-white/50 text-[10px] uppercase tracking-wider">{tr(lang, 'Shookshma Dasha → Exact Day', 'शूक्ष्म दशा → अचूक दिवस', 'सूक्ष्म दशा → सटीक दिन')}</div>
                      <div className="text-emerald-400/80 text-sm font-medium">
                        {pName(parts.shookshma, lang)} {tr(lang, 'Shookshma', 'शूक्ष्म', 'सूक्ष्म')}
                      </div>
                    </div>
                  </div>
                )}

                {/* Convergence summary bar */}
                <div className="mt-1 pt-2 border-t border-white/5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-white/30 text-[10px]">{tr(lang, 'Alignment:', 'संरेखन:', 'संरेखण:')}</span>
                    {layers.map((l, i) => {
                      const dotColors = { purple: 'bg-purple-400', amber: 'bg-amber-400', blue: 'bg-blue-400', emerald: 'bg-emerald-400' };
                      return <span key={i} className={`inline-block w-2 h-2 rounded-full ${dotColors[l.color] || 'bg-white/40'}`} title={l.key} />;
                    })}
                    <span className="text-white/30 text-[10px] ml-1">
                      {layers.length >= 4
                        ? (tr(lang, '4-layer (excellent)', '४-स्तरीय (उत्कृष्ट)', '४-स्तरीय (उत्कृष्ट)'))
                        : layers.length >= 3
                          ? (tr(lang, '3-layer (high)', '३-स्तरीय (उच्च)', '३-स्तरीय (उच्च)'))
                          : layers.length >= 2
                            ? (tr(lang, '2-layer (good)', '२-स्तरीय (चांगले)', '२-स्तरीय (अच्छा)'))
                            : (tr(lang, '1-layer', '१-स्तरीय', '१-स्तरीय'))}
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Additional transits — collapsible */}
          <div className="mt-3 pt-2 border-t border-white/10">
            <button onClick={() => toggle('transits')} className="w-full flex justify-between items-center cursor-pointer">
              <span className="text-white/50 text-xs">{tr(lang, 'Additional Transits', 'अतिरिक्त गोचर', 'अतिरिक्त गोचर')}</span>
              <span className="text-white/30 text-[10px]">{expanded.transits ? '▾' : '▸'}</span>
            </button>
            {expanded.transits && (
              <div className="mt-2 space-y-2">
                {timing.jupiterTransit && (
                  <div className="flex justify-between items-center">
                    <div className="text-white/40 text-xs">{tr(lang, 'Jupiter Transit (year)', 'गुरू गोचर (वर्ष)', 'गुरु गोचर (वर्ष)')}</div>
                    <div className="text-white/70 text-xs font-medium">{formatDateShort(timing.jupiterTransit.date, lang)}</div>
                  </div>
                )}
                {timing.saturnTransit && (
                  <div className="flex justify-between items-center">
                    <div className="text-white/40 text-xs">{tr(lang, 'Saturn Transit', 'शनी गोचर', 'शनि गोचर')}</div>
                    <div className="text-white/70 text-xs font-medium">{formatDateShort(timing.saturnTransit.date, lang)}</div>
                  </div>
                )}
                {timing.dashaTiming?.best && (
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="text-white/40 text-xs">{tr(lang, 'Best Dasha Period', 'सर्वोत्तम दशा काळ', 'सर्वोत्तम दशा काल')}</div>
                      <div className="text-white/30 text-[10px]">{kpText(lang, timing.dashaTiming.best.description)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-purple-400/70 text-xs font-medium">{formatDateShort(timing.dashaTiming.best.date, lang)}</div>
                      {timing.dashaTiming.best.endDate && (
                        <div className="text-white/30 text-[10px]">{tr(lang, 'to', 'ते', 'तक')} {formatDateShort(timing.dashaTiming.best.endDate, lang)}</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Prominent Dates — collapsible */}
          {timing.prominentDates && timing.prominentDates.length > 0 && (
            <div className="mt-2 pt-2 border-t border-white/10">
              <button onClick={() => toggle('prominent')} className="w-full flex justify-between items-center cursor-pointer">
                <span className="text-white/50 text-xs">{tr(lang, 'Probable Dates', 'संभाव्य तारखा', 'संभावित तारीखें')} ({timing.prominentDates.length})</span>
                <span className="text-white/30 text-[10px]">{expanded.prominent ? '▾' : '▸'}</span>
              </button>
              {expanded.prominent && (
                <div className="mt-2 space-y-1.5">
                  {(() => {
                    // Sort: speedAligned dates first, then by score
                    const sorted = [...timing.prominentDates].sort((a, b) => {
                      if (!!b.speedAligned !== !!a.speedAligned) return b.speedAligned ? 1 : -1;
                      return (b.score || 0) - (a.score || 0);
                    });
                    const maxScore = Math.max(...sorted.filter(pd => pd.score).map(pd => pd.score), 1);
                    return sorted.map((pd, i) => {
                      const pct = pd.score ? Math.round((pd.score / maxScore) * 100) : null;
                      const barColor = pd.source === 'transit-dasha' ? 'bg-emerald-500/20' : pd.source === 'dasha' ? 'bg-purple-500/20' : 'bg-amber-500/20';
                      return (
                        <div key={i} className="relative rounded overflow-hidden">
                          {pct !== null && <div className={`absolute inset-0 ${barColor}`} style={{ width: `${pct}%` }} />}
                          <div className="relative flex justify-between items-center gap-2 text-xs px-2 py-1">
                            <div className="text-white/40 flex-1 truncate" title={kpText(lang, pd.description)}>{kpText(lang, pd.description)}</div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              {pd.speedAligned && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-medium" title={tr(lang, 'Aligned with speed of realization', 'घटनेच्या वेगाशी संरेखित', 'घटना की गति से संरेखित')}>
                                  <Ico d={IC.timer} size={10} className="mr-0.5 -mt-0.5" />{tr(lang, 'aligned', 'संरेखित', 'संरेखित')}
                                </span>
                              )}
                              {pct !== null && (
                                <span className={`text-[10px] font-medium ${pct >= 80 ? 'text-emerald-400' : pct >= 50 ? 'text-yellow-400' : 'text-white/30'}`}>
                                  {pct}%
                                </span>
                              )}
                              <div className={`font-medium whitespace-nowrap ${pd.source === 'dasha' ? 'text-purple-400' : pd.confidence === 'high' ? 'text-emerald-400' : pd.confidence === 'medium' ? 'text-yellow-400' : 'text-white/70'}`}>
                                {formatDateShort(pd.date, lang)}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          )}

          {/* Fruitful Significators footer */}
          <div className="mt-3 pt-2 border-t border-white/10 text-xs text-white/40">
            {tr(lang, 'Fruitful Significators:', 'फलदायी कारक:', 'फलदायी कारक:')} {timing.fruitfulSignificators?.map(p => pName(p, lang)).join(', ') || '-'}
            {timing.targetPositionCount !== undefined && (
              <span className="ml-2">({timing.targetPositionCount} {tr(lang, 'target positions', 'लक्ष्य स्थाने', 'लक्ष्य स्थान')})</span>
            )}
          </div>
        </div>
      )}

      {/* Sub Entry Info */}
      <div className="card-glass p-4">
        <h3 className="text-gold text-sm font-medium mb-3">
          {tr(lang, `Horary Number #${subEntry.number}`, `होरारी क्रमांक #${subEntry.number}`, `होरारी संख्या #${subEntry.number}`)}
        </h3>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="text-white/40">{tr(lang, 'Sign', 'राशी', 'राशि')}</div>
          <div className="text-white">{kpText(lang, subEntry.sign)} ({pName(subEntry.signLord, lang)})</div>
          <div className="text-white/40">{tr(lang, 'Star', 'नक्षत्र', 'नक्षत्र')}</div>
          <div className="text-white">{kpText(lang, subEntry.nakshatra)} ({pName(subEntry.starLord, lang)})</div>
          <div className="text-white/40">{tr(lang, 'Sub Lord', 'उप-स्वामी', 'उप स्वामी')}</div>
          <div className="text-white">{pName(subEntry.subLord, lang)}</div>
          <div className="text-white/40">{tr(lang, 'Degree', 'अंश', 'अंश')}</div>
          <div className="text-white">{subEntry.startDMS} - {subEntry.endDMS}</div>
        </div>
      </div>

      {/* Dasha Balance */}
      <div className="card-glass p-4">
        <h3 className="text-gold text-sm font-medium mb-3">
          {tr(lang, 'Vimshottari Dasha Balance', 'विंशोत्तरी दशा शिल्लक', 'विंशोत्तरी दशा शेष')}
        </h3>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="text-white/40">{tr(lang, 'Maha Dasha', 'महा दशा', 'महादशा')}</div>
          <div className="text-white">{pName(dashaBalance.mahaDasha.lord, lang)}</div>
          <div className="text-white/40">{tr(lang, 'Remaining', 'शिल्लक', 'शेष')}</div>
          <div className="text-white">
            {Math.floor(dashaBalance.mahaDasha.remainingYears)}y {Math.floor((dashaBalance.mahaDasha.remainingDays % 365.25) / 30.44)}m {Math.floor(dashaBalance.mahaDasha.remainingDays % 30.44)}d
          </div>
          {dashaBalance.currentBhukti && (
            <>
              <div className="text-white/40">{tr(lang, 'Bhukti', 'भुक्ती', 'भुक्ति')}</div>
              <div className="text-white">{pName(dashaBalance.currentBhukti.lord, lang)}</div>
            </>
          )}
          {dashaBalance.currentAnthra && (
            <>
              <div className="text-white/40">{tr(lang, 'Anthra', 'अंतरा', 'अंतरा')}</div>
              <div className="text-white">{pName(dashaBalance.currentAnthra.lord, lang)}</div>
            </>
          )}
        </div>
      </div>

      {/* Decision Reasoning (collapsible) */}
      <div className="card-glass p-4">
        <button onClick={() => toggle('reasoning')} className="w-full flex justify-between items-center cursor-pointer">
          <h3 className="text-gold text-sm font-medium">
            {tr(lang, 'Decision Reasoning', 'निर्णय तर्क', 'निर्णय का तर्क')}
          </h3>
          <span className="text-white/30">{expanded.reasoning ? '▾' : '▸'}</span>
        </button>
        {expanded.reasoning && (
          <div className="mt-3 space-y-1">
            {yesNo.reasoning.map((r, i) => (
              <div key={i} className={`text-xs ${r.startsWith('VERDICT') ? v.text + ' font-bold' : r.startsWith('WARNING') ? 'text-yellow-400/80' : 'text-white/60'}`}>
                {kpText(lang, r)}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ruling Planets */}
      <div className="card-glass p-4">
        <h3 className="text-gold text-sm font-medium mb-3">
          {tr(lang, 'Ruling Planets (5 Components)', 'रुलिंग प्लॅनेट्स (5 घटक)', 'रूलिंग ग्रह (5 घटक)')}
        </h3>
        <div className="space-y-2">
          {Object.entries(rulingPlanets.components).map(([key, comp]) => (
            <div key={key} className="flex justify-between text-sm">
              <span className="text-white/50">{kpText(lang, comp.source)}</span>
              <span className={`font-medium ${rulingPlanets.rejected.some(r => r.planet === comp.planet) ? 'text-red-400/60 line-through' : 'text-white'}`}>
                {pName(comp.planet, lang)}
              </span>
            </div>
          ))}
        </div>
        {rulingPlanets.rejected.length > 0 && (
          <div className="mt-2 text-xs text-red-400/60">
            {tr(lang, 'Rejected:', 'वगळले:', 'छोड़े गए:')} {rulingPlanets.rejected.map(r => `${pName(r.planet, lang)} (${kpText(lang, r.reason)})`).join(', ')}
          </div>
        )}
        <div className="mt-2 pt-2 border-t border-white/10 text-xs text-emerald-400/70">
          {tr(lang, 'Active:', 'सक्रिय:', 'सक्रिय:')} {rulingPlanets.filtered.map(p => pName(p, lang)).join(', ')}
        </div>
      </div>

      {/* Significators (collapsible) */}
      <div className="card-glass p-4">
        <button onClick={() => toggle('sig')} className="w-full flex justify-between items-center cursor-pointer">
          <h3 className="text-gold text-sm font-medium">
            {tr(lang, 'House Significators (A/B/C/D)', 'गृह महत्वाचे (A/B/C/D)', 'भाव कारक (A/B/C/D)')}
          </h3>
          <span className="text-white/30">{expanded.sig ? '▾' : '▸'}</span>
        </button>
        {expanded.sig && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-white/40 border-b border-white/10">
                  <th className="text-left py-1 pr-2">{tr(lang, 'House', 'गृह', 'भाव')}</th>
                  <th className="text-left py-1 pr-2">A</th>
                  <th className="text-left py-1 pr-2">B</th>
                  <th className="text-left py-1 pr-2">C</th>
                  <th className="text-left py-1">D</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(significators).map(([h, levels]) => (
                  <tr key={h} className="border-b border-white/5">
                    <td className="py-1 pr-2 text-gold/70 font-medium">{h}</td>
                    <td className="py-1 pr-2 text-white/70">{levels.A?.map(p => pName(p, lang)).join(', ') || '-'}</td>
                    <td className="py-1 pr-2 text-white/70">{levels.B?.map(p => pName(p, lang)).join(', ') || '-'}</td>
                    <td className="py-1 pr-2 text-white/70">{levels.C?.map(p => pName(p, lang)).join(', ') || '-'}</td>
                    <td className="py-1 text-white/70">{levels.D?.map(p => pName(p, lang)).join(', ') || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Planet Positions (collapsible) */}
      <div className="card-glass p-4">
        <button onClick={() => toggle('planets')} className="w-full flex justify-between items-center cursor-pointer">
          <h3 className="text-gold text-sm font-medium">
            {tr(lang, 'Planet Positions', 'ग्रह स्थिती', 'ग्रह स्थिति')}
          </h3>
          <span className="text-white/30">{expanded.planets ? '▾' : '▸'}</span>
        </button>
        {expanded.planets && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-white/40 border-b border-white/10">
                  <th className="text-left py-1">{tr(lang, 'Planet', 'ग्रह', 'ग्रह')}</th>
                  <th className="text-left py-1">{tr(lang, 'Sign', 'राशी', 'राशि')}</th>
                  <th className="text-left py-1">{tr(lang, 'Nakshatra', 'नक्षत्र', 'नक्षत्र')}</th>
                  <th className="text-left py-1">{tr(lang, 'Sub', 'उप', 'उप')}</th>
                  <th className="text-left py-1">{tr(lang, 'Deg', 'अंश', 'अंश')}</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(planets).map(([key, p]) => (
                  <tr key={key} className="border-b border-white/5">
                    <td className="py-1 text-white font-medium">
                      {pName(key, lang)} {p.isRetrograde ? <span className="text-red-400 text-[10px]">R</span> : ''}
                    </td>
                    <td className="py-1 text-white/70">{kpText(lang, p.sign)}</td>
                    <td className="py-1 text-white/70">{kpText(lang, p.nakshatra)}</td>
                    <td className="py-1 text-white/70">{pName(p.subLord, lang)}</td>
                    <td className="py-1 text-white/50">{p.degreeInSign}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
