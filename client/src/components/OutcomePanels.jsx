import { useState, useEffect } from 'react';
import { useI18n } from '../i18n/useI18n';
import { tr } from '../i18n/tr';

// Monochrome line icons, one accent colour (inherits currentColor)
const Icon = ({ d, size = 18, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    {d.map((p, i) => <path key={i} d={p} />)}
  </svg>
);
const ICONS = {
  happened: ['M20 6 9 17l-5-5'],
  not_happened: ['M18 6 6 18', 'M6 6l12 12'],
  open: ['M12 6v6l4 2', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'],
  target: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 12h.01'],
};

export const OUTCOME_LABEL = {
  happened: ['Happened', 'घडले', 'हुआ'],
  not_happened: ['Did not happen', 'घडले नाही', 'नहीं हुआ'],
  open: ['Not yet known', 'अजून माहीत नाही', 'अभी पता नहीं'],
};
const OUTCOME_STYLE = {
  happened: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
  not_happened: 'border-red-500/50 bg-red-500/15 text-red-300',
  open: 'border-white/25 bg-white/10 text-white/80',
};

/** Small chip for the list. */
export function OutcomeChip({ outcome, lang }) {
  if (!outcome) return <span className="text-white/20">—</span>;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] ${OUTCOME_STYLE[outcome]}`}>
      <Icon d={ICONS[outcome]} size={12} />{tr(lang, ...OUTCOME_LABEL[outcome])}
    </span>
  );
}

/**
 * What actually happened. One tap saves; "Not yet known" clears it again.
 * The date and note save when the field is left.
 */
export function OutcomeCard({ calcId, initial, token, onSaved, onUnauthorized }) {
  const { lang } = useI18n();
  const [outcome, setOutcome] = useState(initial?.outcome || null);
  const [date, setDate] = useState(initial?.outcome_date || '');
  const [note, setNote] = useState(initial?.outcome_note || '');
  const [state, setState] = useState('idle'); // idle | saving | saved | error

  const save = async (next) => {
    const body = { outcome: next.outcome, outcomeDate: next.outcome === 'happened' && next.date ? next.date : null, note: next.outcome && next.note ? next.note : null };
    setState('saving');
    try {
      const res = await fetch(`${__API_BASE__}/api/admin/calculations?id=${calcId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      if (res.status === 401) { onUnauthorized?.(); return; }
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setState('saved');
      onSaved?.(data);
    } catch {
      setState('error');
    }
  };

  const choose = (key) => {
    const next = key === 'open' ? null : key;
    setOutcome(next);
    if (!next) { setDate(''); setNote(''); }
    save({ outcome: next, date: next === 'happened' ? date : '', note: next ? note : '' });
  };

  const current = outcome || 'open';
  return (
    <section className="rounded-2xl border border-gold/25 bg-gradient-to-b from-gold/[0.07] to-transparent p-4">
      <div className="flex items-center gap-2 text-gold">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-gold/15"><Icon d={ICONS.target} /></span>
        <h3 className="text-sm font-semibold">{tr(lang, 'What happened?', 'प्रत्यक्षात काय झाले?', 'वास्तव में क्या हुआ?')}</h3>
        <span className="ml-auto text-[11px] text-white/40" role="status">
          {state === 'saving' && tr(lang, 'Saving', 'जतन होत आहे', 'सहेज रहे हैं')}
          {state === 'saved' && tr(lang, 'Saved', 'जतन झाले', 'सहेजा गया')}
          {state === 'error' && <span className="text-red-400">{tr(lang, 'Not saved', 'जतन झाले नाही', 'सहेजा नहीं गया')}</span>}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label={tr(lang, 'What happened?', 'प्रत्यक्षात काय झाले?', 'वास्तव में क्या हुआ?')}>
        {['happened', 'not_happened', 'open'].map((key) => (
          <button key={key} type="button" role="radio" aria-checked={current === key} onClick={() => choose(key)}
            className={`min-h-[56px] rounded-xl border px-2 py-2 flex flex-col items-center justify-center gap-1 text-xs font-medium cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 ${
              current === key ? OUTCOME_STYLE[key] : 'border-white/10 bg-white/[0.03] text-white/50 hover:bg-white/[0.07]'}`}>
            <Icon d={ICONS[key]} size={20} />
            {tr(lang, ...OUTCOME_LABEL[key])}
          </button>
        ))}
      </div>
      {outcome && (
        <div className="mt-3 flex flex-col sm:flex-row gap-2">
          {outcome === 'happened' && (
            <label className="flex flex-col gap-1 text-[11px] text-white/50">
              {tr(lang, 'On which date?', 'कोणत्या तारखेला?', 'किस तारीख को?')}
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
                onBlur={() => save({ outcome, date, note })}
                className="bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-sm text-white focus:border-gold/50 focus:outline-none [color-scheme:dark]" />
            </label>
          )}
          <label className="flex-1 flex flex-col gap-1 text-[11px] text-white/50">
            {tr(lang, 'Note (optional)', 'टीप (ऐच्छिक)', 'टिप्पणी (वैकल्पिक)')}
            <input type="text" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)}
              onBlur={() => save({ outcome, date, note })}
              className="bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-sm text-white focus:border-gold/50 focus:outline-none" />
          </label>
        </div>
      )}
    </section>
  );
}

const MIN_SAMPLE = 10;
const pick = (obj, lang) => (obj ? obj[lang] || obj.en : '');

function RateRow({ row, lang, highlight }) {
  const few = row.judged < MIN_SAMPLE;
  return (
    <div className={`rounded-xl border px-3 py-3 ${highlight ? 'border-gold/30 bg-gold/[0.05]' : 'border-white/10 bg-white/[0.03]'}`}>
      <div className="flex items-baseline gap-2">
        <span className="text-sm text-white/85 flex-1 min-w-0 truncate">{pick(row.name, lang)}</span>
        <span className={`text-lg font-bold tabular-nums ${row.hitRate === null ? 'text-white/25' : few ? 'text-white/60' : 'text-gold'}`}>
          {row.hitRate === null ? '—' : `${row.hitRate}%`}
        </span>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-white/5 overflow-hidden" aria-hidden="true">
        <span className={`block h-full rounded-full transition-all duration-700 ${few ? 'bg-white/30' : 'bg-gold/80'}`} style={{ width: `${row.hitRate || 0}%` }} />
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-white/45">
        <span>{row.correct} / {row.judged} {tr(lang, 'right', 'बरोबर', 'सही')}</span>
        {row.abstained > 0 && <span>{row.abstained} {tr(lang, 'unclear', 'अस्पष्ट', 'अस्पष्ट')}</span>}
        {row.dated > 0 && (
          <span>
            {tr(lang, 'Dates', 'तारखा', 'तिथियाँ')}: {row.withinWindow} / {row.dated} {tr(lang, 'in window', 'कालावधीत', 'अवधि में')}
            {row.medianDaysOff !== null && ` · ${tr(lang, 'median', 'मध्यक', 'माध्यिका')} ${row.medianDaysOff} ${tr(lang, 'days off', 'दिवस फरक', 'दिन अंतर')}`}
          </span>
        )}
        {few && row.judged > 0 && <span className="text-amber-300/80">{tr(lang, 'Too few to trust', 'निष्कर्षासाठी कमी नोंदी', 'निष्कर्ष के लिए कम प्रविष्टियाँ')}</span>}
      </div>
    </div>
  );
}

/** How often each method was right, from the questions whose outcome is recorded. */
export function HitRates({ token, onUnauthorized }) {
  const { lang } = useI18n();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`${__API_BASE__}/api/admin/calculations?stats=1`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.status === 401) { onUnauthorized?.(); return; }
        const data = await res.json();
        if (!alive) return;
        if (data.success) setStats(data.stats); else setError(true);
      } catch { if (alive) setError(true); }
    })();
    return () => { alive = false; };
  }, [token, onUnauthorized]);

  if (error) return <div className="text-center text-red-400/80 py-12 text-sm">{tr(lang, 'Could not load', 'लोड करता आले नाही', 'लोड नहीं हो सका')}</div>;
  if (!stats) {
    return <div className="space-y-2">{[0, 1, 2].map(i => <div key={i} className="h-20 rounded-xl bg-white/[0.04] animate-pulse" />)}</div>;
  }
  if (!stats.judgedRows) {
    return (
      <div className="text-center py-14">
        <span className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gold/10 text-gold"><Icon d={ICONS.target} size={30} /></span>
        <p className="mt-4 text-white/60 text-sm">
          {tr(lang, 'Open a question and mark what happened.', 'एखादा प्रश्न उघडा आणि काय झाले ते नोंदवा.', 'कोई प्रश्न खोलें और दर्ज करें कि क्या हुआ।')}
        </p>
      </div>
    );
  }
  return (
    <div>
      <div className="grid grid-cols-3 gap-2 mb-4 text-center">
        {[
          [stats.judgedRows, ['Marked', 'नोंदवलेले', 'दर्ज']],
          [stats.happenedRows, OUTCOME_LABEL.happened],
          [stats.notHappenedRows, OUTCOME_LABEL.not_happened],
        ].map(([n, label], i) => (
          <div key={i} className="rounded-xl border border-white/10 bg-white/[0.03] py-3">
            <div className="text-xl font-bold text-white tabular-nums">{n}</div>
            <div className="text-[11px] text-white/45">{tr(lang, ...label)}</div>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        {stats.consensus.judged + stats.consensus.abstained > 0 && <RateRow row={stats.consensus} lang={lang} highlight />}
        {stats.methods.map(m => <RateRow key={m.id} row={m} lang={lang} />)}
      </div>
    </div>
  );
}
