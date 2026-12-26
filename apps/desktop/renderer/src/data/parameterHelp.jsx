import { useEffect, useMemo, useRef, useState } from "react";
import { useUi } from "../components/Shell.jsx";
import {
  getAllHelpParams,
  getHelpSectionOrder,
  getHelpSections,
  getHelpUi,
  getParamHelp,
} from "../data/parameterHelp.js";

export function ParamHelp({ paramKey }) {
  const { lang } = useUi();
  const ui = getHelpUi(lang);
  const info = getParamHelp(paramKey, lang);
  const [open, setOpen] = useState(false);

  // Fecha ao clicar fora ou com Esc.
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!info) return null;

  return (
    <span className="help" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`${paramKey}: ${ui.tooltipMore}`}
        title={open ? ui.tooltipLess : ui.tooltipMore}
      >
        ?
      </button>

      {open ? (
        <div className="help-pop">
          <h3>{paramKey}</h3>
          <div>{info.short}</div>
          {info.long ? <div className="muted">{info.long}</div> : null}
          {Array.isArray(info.options) && info.options.length ? (
            <div>
              <b>{ui.optionsLabel}:</b> {info.options.join(", ")}
            </div>
          ) : null}
        </div>
      ) : null}
    </span>
  );
}

export function ParameterHelpPanel() {
  const { lang } = useUi();
  const ui = getHelpUi(lang);
  const sections = getHelpSections(lang);
  const allParams = getAllHelpParams(lang);
  const orderedSections = getHelpSectionOrder();

  const grouped = useMemo(() => {
    const out = {};

    for (const section of orderedSections) {
      out[section] = [];
    }

    for (const [key, value] of Object.entries(allParams)) {
      const category = value.category || "grid";
      if (!out[category]) out[category] = [];
      out[category].push({ key, ...value });
    }

    return out;
  }, [allParams, orderedSections]);

  return (
    <div className="guide">
      <div>
        <h2>{ui.guideTitle}</h2>
        <p className="muted">{ui.guideSub}</p>
      </div>

      {orderedSections.map((sectionKey) => {
        const items = grouped[sectionKey] || [];
        if (!items.length) return null;

        return (
          <section key={sectionKey}>
            <h2>{sections[sectionKey] || sectionKey}</h2>
            <div className="guide-grid">
              {items.map((item) => (
                <div key={item.key} className="guide-item">
                  <h3>{item.key}</h3>
                  <div>{item.short}</div>
                  {item.long ? <div className="muted">{item.long}</div> : null}
                  {Array.isArray(item.options) && item.options.length ? (
                    <div>
                      <b>{ui.optionsLabel}:</b> {item.options.join(", ")}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
