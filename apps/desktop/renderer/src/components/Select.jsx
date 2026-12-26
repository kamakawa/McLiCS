import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon } from "./Icons.jsx";

export default function Select({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  error = false,
  size = "md",
  title,
}) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const rootRef = useRef(null);
  const listRef = useRef(null);

  const normOptions = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const opts = placeholder ? [{ value: "", label: placeholder }, ...normOptions] : normOptions;
  const selectedIndex = opts.findIndex((o) => o.value === (value ?? ""));
  const current = opts[selectedIndex];

  useEffect(() => {
    if (!open) return;
    const onDocMouseDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [open]);

  useEffect(() => {
    if (!open || highlight < 0 || !listRef.current) return;
    const el = listRef.current.children[highlight];
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [open, highlight]);

  const selectAt = (idx) => {
    const opt = opts[idx];
    if (!opt) return;
    onChange(opt.value);
    setOpen(false);
  };

  const openList = () => {
    setHighlight(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const toggleList = () => {
    if (open) setOpen(false);
    else openList();
  };

  const onKeyDown = (e) => {
    if (disabled) return;
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(opts.length - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectAt(highlight);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className={size === "sm" ? "select end" : "select"}>
      <button
        type="button"
        title={title}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggleList}
        onKeyDown={onKeyDown}
        className={error ? "input invalid" : "input"}
      >
        <span className={!current || current.value === "" ? "select-text empty" : "select-text"}>
          {current ? current.label : placeholder || ""}
        </span>
        <span className="select-chevron"><ChevronDownIcon /></span>
      </button>

      {open && !disabled ? (
        <div ref={listRef} className="select-list" role="listbox" tabIndex={-1}>
          {opts.map((opt, idx) => (
            <div
              key={`${opt.value}-${idx}`}
              role="option"
              aria-selected={idx === selectedIndex}
              onMouseDown={(e) => {
                e.preventDefault();
                selectAt(idx);
              }}
              onMouseEnter={() => setHighlight(idx)}
              className={`select-option${idx === selectedIndex ? " on" : ""}${idx === highlight ? " at" : ""}`}
            >
              {opt.label}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
