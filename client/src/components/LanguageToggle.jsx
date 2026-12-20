import { useI18n } from '../i18n/useI18n';

const LANGS = [
  { id: 'en', label: 'EN' },
  { id: 'hi', label: 'हिंदी' },
  { id: 'mr', label: 'मराठी' },
];

export default function LanguageToggle() {
  const { lang, setLang } = useI18n();

  return (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-gold/40 bg-white/5 p-0.5"
    >
      {LANGS.map((l) => (
        <button
          key={l.id}
          type="button"
          lang={l.id}
          aria-pressed={lang === l.id}
          onClick={() => setLang(l.id)}
          className={`px-2.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
            lang === l.id ? 'bg-gold text-black' : 'text-gold/80 hover:bg-white/10'
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
