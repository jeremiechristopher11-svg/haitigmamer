import React, { createContext, useContext, useEffect, useState } from "react";
import { translations } from "../lib/i18n";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem("hg_lang") || "fr");
  useEffect(() => { localStorage.setItem("hg_lang", lang); }, [lang]);
  const t = translations[lang];
  const toggle = () => setLang((l) => (l === "fr" ? "kr" : "fr"));
  return (
    <LanguageContext.Provider value={{ lang, setLang, t, toggle }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLang = () => useContext(LanguageContext);
