import { useState } from 'react';
import { useI18n } from '../i18n/useI18n';
import { tr, dateLocale } from '../i18n/tr';
import { kpText } from '../i18n/kpText';

// Monochrome line icons, one accent colour (inherits currentColor)
const Icon = ({ d, size = 18, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    {d.map((p, i) => <path key={i} d={p} />)}
  </svg>
);
const ICONS = {
  yes: ['M20 6 9 17l-5-5'],
  no: ['M18 6 6 18', 'M6 6l12 12'],
  unclear: ['M5 12h14'],
  skipped: ['M12 8v4', 'M12 16h.01', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'],
  calendar: ['M8 2v4', 'M16 2v4', 'M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z'],
  chevron: ['M6 9l6 6 6-6'],
  layers: ['M12 2 2 7l10 5 10-5-10-5z', 'M2 17l10 5 10-5', 'M2 12l10 5 10-5'],
};

const VERDICT = {
  YES: { icon: 'yes', chip: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', label: ['Yes', 'होय', 'हाँ'] },
  NO: { icon: 'no', chip: 'bg-red-500/15 text-red-300 border-red-500/30', label: ['No', 'नाही', 'नहीं'] },
  UNCLEAR: { icon: 'unclear', chip: 'bg-slate-500/15 text-slate-300 border-slate-400/30', label: ['Unclear', 'अस्पष्ट', 'अस्पष्ट'] },
  SKIPPED: { icon: 'skipped', chip: 'bg-white/5 text-white/40 border-white/10', label: ['Not used', 'वापरली नाही', 'उपयोग नहीं'] },
};
const STRENGTH = {
  strong: { dots: 3, label: ['Strong', 'बलवान', 'प्रबल'] },
  normal: { dots: 2, label: ['Moderate', 'मध्यम', 'मध्यम'] },
  weak: { dots: 1, label: ['Weak', 'कमकुवत', 'कमज़ोर'] },
};
const SIGN_COLOR = { '+': 'text-emerald-300/80', '-': 'text-red-300/80', '0': 'text-white/50' };

function fmt(iso, lang) {
  if (!iso) return '';
  return new Date(iso + 'T12:00:00').toLocaleDateString(dateLocale(lang), { day: 'numeric', month: 'short', year: 'numeric' });
}
const pick = (obj, lang) => (obj ? obj[lang] || obj.en : '');
const lineText = (l, lang) => (l.translate ? kpText(lang, l.en) : pick(l, lang));

function MethodRow({ m, lang, open, onToggle, against }) {
  const used = m.status === 'ok';
  const v = used ? VERDICT[m.verdict] || VERDICT.UNCLEAR : VERDICT.SKIPPED;
  const s = used ? STRENGTH[m.strength] : null;
  const when = m.when
    ? (m.when.from === m.when.to ? fmt(m.when.from, lang) : `${fmt(m.when.from, lang)} – ${fmt(m.when.to, lang)}`)
    : null;
  return (
    <div className={`rounded-xl border ${used ? 'border-purple-500/20 bg-white/[0.03]' : 'border-white/5 bg-white/[0.015]'}`}>
      <button type="button" onClick={onToggle} aria-expanded={open}
        className="w-full flex items-center gap-3 px-3 py-3 min-h-[52px] text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 rounded-xl">
        <span className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${v.chip}`}>
          <Icon d={ICONS[v.icon]} size={14} />
          {tr(lang, ...v.label)}
        </span>
        <span className="flex-1 min-w-0">
          <span className={`block text-sm truncate ${used ? 'text-white/85' : 'text-white/40'}`}>{pick(m.name, lang)}</span>
          {against && (
            <span className="block text-[11px] text-amber-300/80 mt-0.5">{tr(lang, 'Disagrees', 'वेगळे मत', 'असहमत')}</span>
          )}
          {when && (
            <span className="flex items-center gap-1 text-[11px] text-purple-300/80 mt-0.5">
              <Icon d={ICONS.calendar} size={12} />{when}
            </span>
          )}
        </span>
        {s && (
          <span className="shrink-0 flex items-center gap-1" title={tr(lang, ...s.label)} aria-label={tr(lang, ...s.label)}>
            {[1, 2, 3].map(i => (
              <span key={i} className={`w-1.5 h-1.5 rounded-full ${i <= s.dots ? 'bg-purple-300' : 'bg-white/10'}`} />
            ))}
          </span>
        )}
        <Icon d={ICONS.chevron} size={16} className={`shrink-0 text-white/30 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-3 pb-3 pt-1 border-t border-white/5 space-y-1.5">
          {s && <div className="text-[11px] text-white/40">{tr(lang, 'Strength', 'बळ', 'बल')}: {tr(lang, ...s.label)}</div>}
          {m.reasoning.map((l, i) => (
            <div key={i} className={`text-xs leading-relaxed ${SIGN_COLOR[l.sign] || SIGN_COLOR['0']}`}>{lineText(l, lang)}</div>
          ))}
          {m.pace && <div className="text-xs text-white/50">{pick(m.pace, lang)}</div>}
          {m.when?.basis && <div className="text-[11px] text-purple-300/60">{pick(m.when.basis, lang)}</div>}
          {(m.notes || []).map((n, i) => <div key={i} className="text-[11px] text-amber-300/70">{pick(n, lang)}</div>)}
        </div>
      )}
    </div>
  );
}

const COMBINED = {
  YES: { ring: 'text-emerald-400', text: 'text-emerald-300', label: ['Yes', 'होय', 'हाँ'], icon: 'yes' },
  NO: { ring: 'text-red-400', text: 'text-red-300', label: ['No', 'नाही', 'नहीं'], icon: 'no' },
  SPLIT: { ring: 'text-slate-400', text: 'text-slate-200', label: ['Split', 'मतभेद', 'मतभेद'], icon: 'unclear' },
};
const AGREEMENT = {
  strong: ['Strong agreement', 'ठाम एकमत', 'प्रबल सहमति'],
  moderate: ['Moderate agreement', 'मध्यम एकमत', 'मध्यम सहमति'],
  split: ['Methods disagree', 'पद्धतींमध्ये मतभेद', 'पद्धतियों में मतभेद'],
};

/** Ring showing the share of voting methods on the winning side, verdict in the middle. */
function ConsensusRing({ c, lang }) {
  const style = COMBINED[c.verdict] || COMBINED.SPLIT;
  const voters = c.counts.yes + c.counts.no;
  const side = c.verdict === 'NO' ? c.counts.no : c.counts.yes;
  const share = voters ? side / voters : 0;
  const R = 44, CIRC = 2 * Math.PI * R;
  return (
    <div className="relative w-28 h-28 shrink-0">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={R} fill="none" stroke="currentColor" strokeWidth="6" className="text-white/10" />
        <circle cx="50" cy="50" r={R} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round"
          className={`${style.ring} consensus-ring`} strokeDasharray={CIRC}
          style={{ '--ring-from': CIRC, strokeDashoffset: CIRC * (1 - share) }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-2xl font-bold leading-none ${style.text}`}>{tr(lang, ...style.label)}</span>
        <span className="text-[11px] text-white/50 mt-1">{side} / {voters}</span>
      </div>
    </div>
  );
}

function ConsensusHero({ c, lang }) {
  const style = COMBINED[c.verdict] || COMBINED.SPLIT;
  const voters = c.counts.yes + c.counts.no;
  const side = c.verdict === 'NO' ? c.counts.no : c.counts.yes;
  const headline = c.verdict === 'SPLIT'
    ? tr(lang, `${c.counts.yes} Yes, ${c.counts.no} No`, `${c.counts.yes} होय, ${c.counts.no} नाही`, `${c.counts.yes} हाँ, ${c.counts.no} नहीं`)
    : tr(lang,
      `${side} of ${voters} say ${style.label[0]}`,
      `${voters} पैकी ${side} पद्धती: ${style.label[1]}`,
      `${voters} में से ${side} पद्धतियाँ: ${style.label[2]}`);
  const w = c.when;
  const range = w ? (w.from === w.to ? fmt(w.from, lang) : `${fmt(w.from, lang)} – ${fmt(w.to, lang)}`) : null;
  const whenLabel = w && {
    overlap: ['Methods overlap', 'पद्धतींचा समान कालावधी', 'पद्धतियों की साझा अवधि'],
    spread: ['Dates differ', 'तारखा वेगळ्या', 'तिथियाँ अलग'],
    single: ['One method dates it', 'एका पद्धतीची तारीख', 'एक पद्धति की तिथि'],
    'same-engine': ['KP timing only', 'फक्त केपी कालनिर्णय', 'केवल केपी काल निर्णय'],
  }[w.kind];
  return (
    <div className="flex items-center gap-4">
      <ConsensusRing c={c} lang={lang} />
      <div className="min-w-0 flex-1">
        <div className="text-[11px] uppercase tracking-[0.12em] text-purple-300/70">{tr(lang, 'Combined answer', 'एकत्रित उत्तर', 'संयुक्त उत्तर')}</div>
        <div className={`text-lg font-semibold mt-0.5 ${style.text}`}>{headline}</div>
        <div className="text-xs text-white/50 mt-0.5">{tr(lang, ...AGREEMENT[c.agreement])}</div>
        {range && (
          <div className={`mt-2 inline-flex flex-col rounded-lg border px-2.5 py-1.5 ${w.kind === 'spread' ? 'border-amber-500/30 bg-amber-500/10' : 'border-purple-500/30 bg-purple-500/10'}`}>
            <span className={`flex items-center gap-1.5 text-sm font-medium ${w.kind === 'spread' ? 'text-amber-200' : 'text-purple-100'}`}>
              <Icon d={ICONS.calendar} size={14} />{range}
            </span>
            <span className="text-[11px] text-white/50">{tr(lang, ...whenLabel)}</span>
          </div>
        )}
        {c.verdict === 'YES' && !w && (
          <div className="mt-2 text-[11px] text-white/40">{tr(lang, 'No method gave a date', 'कोणत्याही पद्धतीने तारीख दिली नाही', 'किसी पद्धति ने तिथि नहीं दी')}</div>
        )}
      </div>
    </div>
  );
}

/** Combined answer on top, then one row per method, all in the same shape. */
export default function MethodsPanel({ methods, tally, consensus }) {
  const { lang } = useI18n();
  const [openId, setOpenId] = useState(null);
  if (!methods || !methods.length) return null;
  const t = tally || { yes: 0, no: 0, unclear: 0, used: 0 };
  const bar = (n) => (t.used ? `${(n / t.used) * 100}%` : '0%');
  return (
    <section className="rounded-2xl border border-purple-500/25 bg-gradient-to-b from-purple-500/[0.08] to-transparent p-4">
      {consensus && <ConsensusHero c={consensus} lang={lang} />}
      <div className={`flex items-center gap-2 text-purple-200 ${consensus ? 'mt-4 pt-4 border-t border-white/5' : ''}`}>
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-purple-500/15"><Icon d={ICONS.layers} /></span>
        <h3 className="text-sm font-semibold">{tr(lang, 'All methods', 'सर्व पद्धती', 'सभी पद्धतियाँ')}</h3>
        <span className="ml-auto text-xs text-white/40">{t.used} {tr(lang, 'used', 'वापरल्या', 'उपयोग')}</span>
      </div>
      <div className="mt-3 flex h-1.5 rounded-full overflow-hidden bg-white/5" aria-hidden="true">
        <span className="bg-emerald-400/70 transition-all duration-700" style={{ width: bar(t.yes) }} />
        <span className="bg-slate-400/50 transition-all duration-700" style={{ width: bar(t.unclear) }} />
        <span className="bg-red-400/70 transition-all duration-700" style={{ width: bar(t.no) }} />
      </div>
      <div className="mt-2 flex gap-4 text-xs">
        <span className="text-emerald-300">{t.yes} {tr(lang, 'Yes', 'होय', 'हाँ')}</span>
        <span className="text-slate-300">{t.unclear} {tr(lang, 'Unclear', 'अस्पष्ट', 'अस्पष्ट')}</span>
        <span className="text-red-300">{t.no} {tr(lang, 'No', 'नाही', 'नहीं')}</span>
      </div>
      <div className="mt-3 space-y-2">
        {methods.map(m => (
          <MethodRow key={m.id} m={m} lang={lang} open={openId === m.id}
            against={!!consensus && consensus.dissent.some(d => d.id === m.id)}
            onToggle={() => setOpenId(openId === m.id ? null : m.id)} />
        ))}
      </div>
    </section>
  );
}
