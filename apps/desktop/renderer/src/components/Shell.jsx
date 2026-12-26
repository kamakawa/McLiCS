import { useEffect, useMemo, useState, createContext, useContext } from "react";
import { useLocation } from "react-router-dom";
import icon from "../assets/icon.png";
import iconDark from "../assets/icon-dark.png";
import { LANG_OPTIONS, normalizeLang, translate } from "../i18n.js";
import { MoonIcon, SunIcon } from "./Icons.jsx";
import Select from "./Select.jsx";

const UiContext = createContext(null);

export function useUi() {
  return useContext(UiContext);
}

export default function Shell({ children }) {
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");
  const [lang, setLang] = useState(() => normalizeLang(localStorage.getItem("lang") || "en"));

  const loc = useLocation();
  const hideHeader = loc.pathname === "/";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    const normalized = normalizeLang(lang);
    if (normalized !== lang) {
      setLang(normalized);
      return;
    }
    localStorage.setItem("lang", normalized);
  }, [lang]);

  const ui = useMemo(
    () => ({
      theme,
      setTheme,
      lang,
      setLang,
      languages: LANG_OPTIONS,
      t: (key, vars) => translate(lang, key, vars),
    }),
    [theme, lang]
  );

  return (
    <UiContext.Provider value={ui}>
      {!hideHeader && (
        <header className="appbar">
          <div className="brand">
            <img src={theme === "dark" ? iconDark : icon} alt="" />
            <b>McLiCS</b>
            <span className="muted">{ui.t("appSubtitle")}</span>
          </div>
          <div className="row">
            <ThemeAndLanguage />
          </div>
        </header>
      )}
      <main>{children}</main>
    </UiContext.Provider>
  );
}

export function ThemeAndLanguage() {
  const { theme, setTheme, lang, setLang, t } = useUi();
  return (
    <>
      <button
        type="button"
        className="btn quiet icon"
        onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        title={t("toggleTheme")}
        aria-label={t("toggleTheme")}
      >
        {theme === "light" ? <SunIcon /> : <MoonIcon />}
      </button>
      <Select value={lang} onChange={setLang} options={LANG_OPTIONS} size="sm" title={t("language")} />
    </>
  );
}
