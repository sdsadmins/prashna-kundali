import { createContext, useContext, useState } from 'react';
import en from './en.json';
import mr from './mr.json';
import hi from './hi.json';

const locales = { en, mr, hi };
const I18nContext = createContext();

export function I18nProvider({ children }) {
  // Language comes from ?lang= (set by the Kundali site's Prashna tab), then the last choice, then English.
  const [lang, setLangState] = useState(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    const pick = locales[fromUrl] ? fromUrl : localStorage.getItem('pk.lang');
    return locales[pick] ? pick : 'en';
  });
  const setLang = (next) => {
    setLangState((cur) => {
      const value = typeof next === 'function' ? next(cur) : next;
      localStorage.setItem('pk.lang', value);
      return value;
    });
  };

  const t = (key) => locales[lang][key] || locales.en[key] || key;
  const toggleLang = () => setLang((l) => (l === 'en' ? 'hi' : l === 'hi' ? 'mr' : 'en'));

  return (
    <I18nContext.Provider value={{ lang, setLang, t, toggleLang }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
