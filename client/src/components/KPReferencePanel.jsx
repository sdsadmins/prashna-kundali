import { useState, useEffect } from 'react';
import { useI18n } from '../i18n/useI18n';
import { tr, loc, hiName } from '../i18n/tr';

// Monochrome line icons (no emoji): colour comes from the parent text colour
const Ico = ({ d, size = 14, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round" className={`inline-block flex-shrink-0 ${className}`} aria-hidden="true">
    {d.split('|').map((p, i) => <path key={i} d={p} />)}
  </svg>
);
const IC = {
  alert: 'M12 3 2.5 20h19L12 3z|M12 10v4|M12 17.2v.3',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z|M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8|M12 16.7v.3',
  chevron: 'M9 6l6 6-6 6',
  x: 'M6 6l12 12|M18 6 6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15z|M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5|M8 7.5h8',
};

const PLANET_NAMES = {
  sun: { en: 'Sun', mr: 'रवी', hi: 'सूर्य' },
  moon: { en: 'Moon', mr: 'चंद्र', hi: 'चंद्र' },
  mars: { en: 'Mars', mr: 'मंगळ', hi: 'मंगल' },
  mercury: { en: 'Mercury', mr: 'बुध', hi: 'बुध' },
  jupiter: { en: 'Jupiter', mr: 'गुरू', hi: 'गुरु' },
  venus: { en: 'Venus', mr: 'शुक्र', hi: 'शुक्र' },
  saturn: { en: 'Saturn', mr: 'शनी', hi: 'शनि' },
  rahu: { en: 'Rahu', mr: 'राहू', hi: 'राहु' },
  ketu: { en: 'Ketu', mr: 'केतू', hi: 'केतु' },
};

const RASHI_LORDS = [
  { en: 'Aries', mr: 'मेष', hi: 'मेष', lord: 'mars' },
  { en: 'Taurus', mr: 'वृषभ', hi: 'वृषभ', lord: 'venus' },
  { en: 'Gemini', mr: 'मिथुन', hi: 'मिथुन', lord: 'mercury' },
  { en: 'Cancer', mr: 'कर्क', hi: 'कर्क', lord: 'moon' },
  { en: 'Leo', mr: 'सिंह', hi: 'सिंह', lord: 'sun' },
  { en: 'Virgo', mr: 'कन्या', hi: 'कन्या', lord: 'mercury' },
  { en: 'Libra', mr: 'तूळ', hi: 'तुला', lord: 'venus' },
  { en: 'Scorpio', mr: 'वृश्चिक', hi: 'वृश्चिक', lord: 'mars' },
  { en: 'Sagittarius', mr: 'धनु', hi: 'धनु', lord: 'jupiter' },
  { en: 'Capricorn', mr: 'मकर', hi: 'मकर', lord: 'saturn' },
  { en: 'Aquarius', mr: 'कुंभ', hi: 'कुंभ', lord: 'saturn' },
  { en: 'Pisces', mr: 'मीन', hi: 'मीन', lord: 'jupiter' },
];

const NAKSHATRA_LORDS = [
  { en: 'Ashwini', mr: 'अश्विनी', hi: 'अश्विनी', lord: 'ketu' },
  { en: 'Bharani', mr: 'भरणी', hi: 'भरणी', lord: 'venus' },
  { en: 'Krittika', mr: 'कृत्तिका', hi: 'कृत्तिका', lord: 'sun' },
  { en: 'Rohini', mr: 'रोहिणी', hi: 'रोहिणी', lord: 'moon' },
  { en: 'Mrigashira', mr: 'मृगशीर्ष', hi: 'मृगशिरा', lord: 'mars' },
  { en: 'Ardra', mr: 'आर्द्रा', hi: 'आर्द्रा', lord: 'rahu' },
  { en: 'Punarvasu', mr: 'पुनर्वसू', hi: 'पुनर्वसु', lord: 'jupiter' },
  { en: 'Pushya', mr: 'पुष्य', hi: 'पुष्य', lord: 'saturn' },
  { en: 'Ashlesha', mr: 'आश्लेषा', hi: 'आश्लेषा', lord: 'mercury' },
  { en: 'Magha', mr: 'मघा', hi: 'मघा', lord: 'ketu' },
  { en: 'Purva Phalguni', mr: 'पूर्वा फाल्गुनी', hi: 'पूर्वा फाल्गुनी', lord: 'venus' },
  { en: 'Uttara Phalguni', mr: 'उत्तरा फाल्गुनी', hi: 'उत्तरा फाल्गुनी', lord: 'sun' },
  { en: 'Hasta', mr: 'हस्त', hi: 'हस्त', lord: 'moon' },
  { en: 'Chitra', mr: 'चित्रा', hi: 'चित्रा', lord: 'mars' },
  { en: 'Swati', mr: 'स्वाती', hi: 'स्वाति', lord: 'rahu' },
  { en: 'Vishakha', mr: 'विशाखा', hi: 'विशाखा', lord: 'jupiter' },
  { en: 'Anuradha', mr: 'अनुराधा', hi: 'अनुराधा', lord: 'saturn' },
  { en: 'Jyeshtha', mr: 'ज्येष्ठा', hi: 'ज्येष्ठा', lord: 'mercury' },
  { en: 'Moola', mr: 'मूळ', hi: 'मूल', lord: 'ketu' },
  { en: 'Purva Ashadha', mr: 'पूर्वाषाढा', hi: 'पूर्वाषाढ़ा', lord: 'venus' },
  { en: 'Uttara Ashadha', mr: 'उत्तराषाढा', hi: 'उत्तराषाढ़ा', lord: 'sun' },
  { en: 'Shravana', mr: 'श्रवण', hi: 'श्रवण', lord: 'moon' },
  { en: 'Dhanishtha', mr: 'धनिष्ठा', hi: 'धनिष्ठा', lord: 'mars' },
  { en: 'Shatabhisha', mr: 'शतभिषा', hi: 'शतभिषा', lord: 'rahu' },
  { en: 'Purva Bhadrapada', mr: 'पूर्वा भाद्रपदा', hi: 'पूर्वा भाद्रपद', lord: 'jupiter' },
  { en: 'Uttara Bhadrapada', mr: 'उत्तरा भाद्रपदा', hi: 'उत्तरा भाद्रपद', lord: 'saturn' },
  { en: 'Revati', mr: 'रेवती', hi: 'रेवती', lord: 'mercury' },
];

const DAY_LORDS = [
  { en: 'Sunday', mr: 'रविवार', hi: 'रविवार', lord: 'sun' },
  { en: 'Monday', mr: 'सोमवार', hi: 'सोमवार', lord: 'moon' },
  { en: 'Tuesday', mr: 'मंगळवार', hi: 'मंगलवार', lord: 'mars' },
  { en: 'Wednesday', mr: 'बुधवार', hi: 'बुधवार', lord: 'mercury' },
  { en: 'Thursday', mr: 'गुरुवार', hi: 'गुरुवार', lord: 'jupiter' },
  { en: 'Friday', mr: 'शुक्रवार', hi: 'शुक्रवार', lord: 'venus' },
  { en: 'Saturday', mr: 'शनिवार', hi: 'शनिवार', lord: 'saturn' },
];

function PlanetName({ planet, lang }) {
  const p = PLANET_NAMES[planet];
  if (!p) return planet;
  return tr(lang, `${p.en} (${p.mr})`, `${p.mr} (${p.en})`, `${p.hi} (${p.en})`);
}

function CollapsibleSection({ title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-white/10 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-white/5 hover:bg-white/8 transition-colors cursor-pointer text-left"
      >
        <span className="text-sm font-medium text-purple-300">{title}</span>
        <span className="text-white/30"><Ico d={IC.chevron} size={14} className={`transition-transform ${open ? 'rotate-90' : ''}`} /></span>
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
}

function SubTableView({ lang }) {
  const [subs, setSubs] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch(__API_BASE__ + '/api/kp-subtable')
      .then(r => r.json())
      .then(d => { if (d.success) setSubs(d.subs); })
      .catch(() => {});
  }, []);

  if (!subs) return <div className="text-white/30 text-xs text-center py-4">Loading 249 entries...</div>;

  const filtered = search
    ? subs.filter(s =>
        String(s.n) === search ||
        s.si.toLowerCase().includes(search.toLowerCase()) ||
        s.sim.includes(search) ||
        (hiName(s.sim) || '').includes(search) ||
        (hiName(s.nkm) || '').includes(search) ||
        s.nk.toLowerCase().includes(search.toLowerCase()) ||
        s.nkm.includes(search) ||
        s.sl.includes(search.toLowerCase()) ||
        s.stl.includes(search.toLowerCase()) ||
        s.sub.includes(search.toLowerCase())
      )
    : subs;

  return (
    <div>
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={tr(lang, 'Search... (number, sign, nakshatra)', 'शोधा... (क्रमांक, राशी, नक्षत्र)', 'खोजें... (क्रमांक, राशि, नक्षत्र)')}
        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-xs placeholder-white/30 focus:border-purple-400/50 focus:outline-none mb-3"
      />
      <div className="max-h-[400px] overflow-y-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-[#1a1025]">
            <tr className="border-b border-purple-500/20 text-purple-300/70">
              <th className="text-left py-2 px-2">#</th>
              <th className="text-left py-2 px-2">{tr(lang, 'Degrees', 'अंश', 'अंश')}</th>
              <th className="text-left py-2 px-2">{tr(lang, 'Sign', 'राशी', 'राशि')}</th>
              <th className="text-left py-2 px-2">{tr(lang, 'Star', 'नक्षत्र', 'नक्षत्र')}</th>
              <th className="text-left py-2 px-2">{tr(lang, 'Sub', 'उप-स्वामी', 'उप स्वामी')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(s => (
              <tr key={s.n} className="border-b border-white/5 hover:bg-white/5">
                <td className="py-1.5 px-2 text-gold font-bold">{s.n}</td>
                <td className="py-1.5 px-2 text-white/40 whitespace-nowrap">{s.d[0]} - {s.d[1]}</td>
                <td className="py-1.5 px-2">
                  <span className="text-white/70">{tr(lang, s.si, s.sim, hiName(s.sim) ?? s.si)}</span>
                  <span className="text-white/30 ml-1">({loc(lang, PLANET_NAMES[s.sl])})</span>
                </td>
                <td className="py-1.5 px-2">
                  <span className="text-white/70">{tr(lang, s.nk, s.nkm, hiName(s.nkm) ?? s.nk)}</span>
                  <span className="text-white/30 ml-1">({loc(lang, PLANET_NAMES[s.stl])})</span>
                </td>
                <td className="py-1.5 px-2 text-purple-300 font-medium">
                  {loc(lang, PLANET_NAMES[s.sub]) || s.sub}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="text-center text-white/30 text-xs py-4">
            {tr(lang, 'No results found', 'कोणतेही परिणाम नाहीत', 'कोई परिणाम नहीं मिला')}
          </div>
        )}
      </div>
    </div>
  );
}

export default function KPReferencePanel() {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <div className="card-glass">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-3 cursor-pointer hover:bg-white/5 transition-colors rounded-lg"
      >
        <span className="text-sm font-medium text-purple-300/70 flex items-center gap-2 text-left">
          <Ico d={IC.book} size={16} />
          {tr(lang, 'Reference Tables (Lords & Sub-Lords)', 'संदर्भ सारण्या (राशी, नक्षत्र, उप-स्वामी)', 'संदर्भ तालिकाएँ (राशि, नक्षत्र, उप स्वामी)')}
        </span>
        <span className="text-white/30"><Ico d={IC.chevron} size={14} className={`transition-transform ${open ? 'rotate-90' : ''}`} /></span>
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-3">
          {/* Rashi Lords */}
          <CollapsibleSection title={tr(lang, 'Rashi Lords (राशी स्वामी)', 'राशी स्वामी (Rashi Lords)', 'राशि स्वामी (Rashi Lords)')} defaultOpen={true}>
            <div className="grid grid-cols-2 gap-1">
              {RASHI_LORDS.map((r, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded bg-white/3">
                  <span className="text-white/70 text-xs">
                    {tr(lang, `${r.en} (${r.mr})`, `${r.mr} (${r.en})`, `${r.hi} (${r.en})`)}
                  </span>
                  <span className="text-gold text-xs font-medium">
                    <PlanetName planet={r.lord} lang={lang} />
                  </span>
                </div>
              ))}
            </div>
          </CollapsibleSection>

          {/* Nakshatra Lords */}
          <CollapsibleSection title={tr(lang, 'Nakshatra Lords (नक्षत्र स्वामी)', 'नक्षत्र स्वामी (Nakshatra Lords)', 'नक्षत्र स्वामी (Nakshatra Lords)')}>
            <div className="text-white/40 text-[10px] mb-2">
              {tr(lang,
                'Cycle: Ketu → Venus → Sun → Moon → Mars → Rahu → Jupiter → Saturn → Mercury (repeats ×3)',
                'क्रम: केतू → शुक्र → रवी → चंद्र → मंगळ → राहू → गुरू → शनी → बुध (पुनरावृत्ती ×3)',
                'क्रम: केतु → शुक्र → सूर्य → चंद्र → मंगल → राहु → गुरु → शनि → बुध (पुनरावृत्ति ×3)')}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {NAKSHATRA_LORDS.map((n, i) => (
                <div key={i} className="flex items-center justify-between px-2 py-1.5 rounded bg-white/3">
                  <span className="text-white/60 text-[11px]">
                    <span className="text-white/30 mr-1">{i + 1}.</span>
                    {loc(lang, n)}
                  </span>
                  <span className="text-indigo-300 text-[11px] font-medium ml-1">
                    {loc(lang, PLANET_NAMES[n.lord])}
                  </span>
                </div>
              ))}
            </div>
          </CollapsibleSection>

          {/* Day Lords */}
          <CollapsibleSection title={tr(lang, 'Day Lords (वार स्वामी)', 'वार स्वामी (Day Lords)', 'वार स्वामी (Day Lords)')}>
            <div className="grid grid-cols-2 gap-1">
              {DAY_LORDS.map((d, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded bg-white/3">
                  <span className="text-white/70 text-xs">
                    {tr(lang, `${d.en} (${d.mr})`, `${d.mr} (${d.en})`, `${d.hi} (${d.en})`)}
                  </span>
                  <span className="text-gold text-xs font-medium">
                    <PlanetName planet={d.lord} lang={lang} />
                  </span>
                </div>
              ))}
            </div>
          </CollapsibleSection>

          {/* KP 249 Sub Table */}
          <CollapsibleSection title={tr(lang, 'KP 249 Sub-Lord Table (उप-स्वामी)', 'KP 249 उप-स्वामी सारणी (Sub Lords)', 'KP 249 उप स्वामी तालिका (Sub Lords)')}>
            <SubTableView lang={lang} />
          </CollapsibleSection>
        </div>
      )}
    </div>
  );
}
