import { useLocation, useNavigate } from "react-router-dom";
import { Children, useEffect, useMemo, useState } from "react";
import { useUi } from "../components/Shell.jsx";
import { ParamHelp, ParameterHelpPanel } from "../data/parameterHelp.jsx";
import { getHelpUi } from "../data/parameterHelp.js";
import { ChevronLeftIcon } from "../components/Icons.jsx";
import Select from "../components/Select.jsx";
import {
  ANGLE_TYPES,
  OPTIONS,
  anchoringOptions,
  buildParamTxt,
  clean,
  defaultParams,
  fitAnchoring,
  isActive,
  normalizeParams,
  runSize,
  surfaceCount,
  validateParams,
} from "../utils/params.js";
import { SHAPES, buildGeometry, geometryError, geometryParams } from "../utils/geometryFiles.js";

const api = window.mclics;
// O build de GPU (CUDA) ainda não está disponível no Windows
const gpuSupported = api?.platform !== "win32";

// Lê o CSV indicado no campo e devolve o tamanho da rede e as superfícies que ele descreve.
function useCsvInfo(filePath) {
  const [read, setRead] = useState({ path: "", info: null });
  useEffect(() => {
    if (!filePath || !api?.inspectCsv) return;
    let dead = false;
    const timer = setTimeout(async () => {
      const info = await api.inspectCsv(filePath).catch((e) => ({ error: String(e) }));
      if (!dead) setRead({ path: filePath, info });
    }, 250);
    return () => {
      dead = true;
      clearTimeout(timer);
    };
  }, [filePath]);
  return read.path === filePath ? read.info : null;
}

export default function Setup() {
  const nav = useNavigate();
  const loc = useLocation();
  const { t, lang } = useUi();
  const helpUi = getHelpUi(lang);

  const [p, setP] = useState(() => normalizeParams(loc.state?.params || defaultParams()));
  const [runError, setRunError] = useState(loc.state?.runError || "");
  const [starting, setStarting] = useState(false);
  const [showHelpGuide, setShowHelpGuide] = useState(false);

  const geometryInfo = useCsvInfo(isActive(p, "boundary_file") ? clean(p.boundary_file) : "");
  const icInfo = useCsvInfo(isActive(p, "ic_file") ? clean(p.ic_file) : "");
  const validation = useMemo(() => validateParams(p, { geometry: geometryInfo, ic: icInfo }), [p, geometryInfo, icInfo]);
  const size = useMemo(() => runSize(p), [p]);

  const surfaces = surfaceCount(p, geometryInfo);
  const anchors = fitAnchoring(p.anchoring, surfaces);

  // O erro de um arquivo chega como chave de tradução.
  const text = (e) => (e ? t(e.key, { ...e.vars, ...(e.vars.error ? { error: t(e.vars.error) } : null) }) : "");

  const errorList = [
    ...Object.values(validation.errors).map(text),
    ...validation.anchorErrors.flatMap((e, i) => Object.values(e).map((x) => `${t("surfaceN", { n: i })}: ${text(x)}`)),
  ];

  const setField = (k, v) => setP((prev) => ({ ...prev, [k]: v }));
  const setAnchor = (idx, patch) =>
    setP((prev) => ({ ...prev, anchoring: anchors.map((a, i) => (i === idx ? { ...a, ...patch } : a)) }));

  const pickFile = async (field) => {
    try {
      const res = await api.pickCsvFile();
      if (res.canceled) return;
      setP((prev) => {
        const next = { ...prev, [field]: res.filePath };
        // A rede tem de ser a do arquivo, então já a preenche. Com geometria própria quem manda é o arquivo dela.
        if (res.info?.size && (field === "boundary_file" || prev.geometry !== "custom")) {
          [next.Nx, next.Ny, next.Nz] = res.info.size.map(String);
        }
        return next;
      });
    } catch (e) {
      setRunError(String(e));
    }
  };

  const exportParam = async () => {
    try {
      if (!api) return alert(t("electronOnlyFeature"));
      const res = await api.exportParamFile(buildParamTxt(p, geometryInfo));
      if (res?.canceled) return;
      alert(t("savedAt", { path: res.filePath }));
    } catch (e) {
      console.error(e);
      alert(t("exportError", { error: String(e) }));
    }
  };

  const run = async (mode) => {
    if (!api) return alert(t("electronOnlyRun"));
    setStarting(true);
    setRunError("");
    try {
      const res = await api.runSim({ mode, paramText: buildParamTxt(p, geometryInfo) });
      nav("/running", { state: { runId: res.id, runMeta: { ...res, mode }, setupParams: p } });
    } catch (e) {
      console.error(e);
      // O Electron acrescenta "Error invoking remote method 'run-sim': Error: " à mensagem original.
      setRunError(String(e?.message || e).replace(/^Error invoking remote method '[^']*': (Error: )?/, ""));
      setStarting(false);
    }
  };

  // Só aparecem os campos que têm efeito na configuração atual.
  const input = (key, props) =>
    isActive(p, key) ? (
      <Input
        key={key}
        label={key === "first_file" ? "first_file_number" : key}
        helpKey={key}
        value={p[key]}
        onChange={(v) => setField(key, v)}
        error={text(validation.errors[key])}
        compact
        {...props}
      />
    ) : null;

  const select = (key, prefix) =>
    isActive(p, key) ? (
      <SelectField
        key={key}
        label={key}
        helpKey={key}
        value={p[key]}
        onChange={(v) => setField(key, v)}
        options={prefix ? OPTIONS[key].map((o) => ({ value: o, label: t(`${prefix}_${o}`) })) : OPTIONS[key]}
        error={text(validation.errors[key])}
      />
    ) : null;

  const filePicker = (key, info, infoKey) => (
    <div style={s.fileRow}>
      <div style={s.fileInput}>{input(key, { compact: false, placeholder: "/…/file.csv" })}</div>
      <button type="button" style={s.btnGhost} className="ui-hover" onClick={() => pickFile(key)} disabled={!api}>
        {t("chooseFile")}
      </button>
      {info?.size ? (
        <div style={s.fileInfo}>{t(infoKey, { size: info.size.join(" × "), n: info.surfaces })}</div>
      ) : null}
    </div>
  );

  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <div style={s.headerLeft}>
            <button style={s.btnGhost} className="ui-hover" onClick={() => nav("/")}>
              <span style={s.btnGhostIcon}><ChevronLeftIcon /></span>
              {t("back")}
            </button>

            <div>
              <div style={s.hTitle}>{t("projectSetup")}</div>
              <div style={s.hSub}>{t("projectSetupSub")}</div>
            </div>
          </div>

          <div style={s.headerRight}>
            <button
              style={{ ...s.btnGhost, ...(showHelpGuide ? s.btnGhostActive : null) }}
              className="ui-hover"
              onClick={() => setShowHelpGuide((v) => !v)}
            >
              {showHelpGuide ? helpUi.guideButtonHide : helpUi.guideButtonShow}
            </button>

            <button style={s.btnGhost} className="ui-hover" onClick={exportParam}>
              {t("exportParameters")}
            </button>
          </div>
        </div>

        {runError ? (
          <div style={s.errorPanel} role="alert">
            <div style={s.errorPanelTitle}>{t("lastRunFailed")}</div>
            <pre style={s.errorText}>{runError}</pre>
          </div>
        ) : null}

        {p.ignored?.length ? (
          <div style={s.notice}>{t("ignoredLines", { list: p.ignored.join(" · ") })}</div>
        ) : null}

        {showHelpGuide ? (
          <div style={s.helpGuide}>
            <ParameterHelpPanel />
          </div>
        ) : null}

        <Section title={t("secLattice")}>
          <Row cols={3}>
            {input("Nx")}
            {input("Ny")}
            {input("Nz")}
          </Row>
          <Row cols={2}>{select("geometry", "opt")}</Row>
          {p.geometry === "custom" ? (
            <>
              {filePicker("boundary_file", geometryInfo, "fileInfo")}
              <GeometryBuilder
                onCreate={(patch) => setP((prev) => ({ ...prev, ...patch }))}
                onError={setRunError}
              />
            </>
          ) : null}
          <Row cols={3}>
            {select("xbound")}
            {select("ybound")}
            {select("zbound")}
          </Row>
        </Section>

        <Section title={t("secSurfaces")}>
          {anchors.length === 0 ? <div style={s.anchorHint}>{t("noSurfaces")}</div> : null}
          {anchors.map((a, idx) => {
            const errors = validation.anchorErrors[idx] || {};
            const where =
              p.geometry === "custom" ? t("surf_custom", { pt: idx + 2 }) : t(`surf_${p.geometry}_${idx}`);
            const anchorInput = (key) => (
              <Input
                label={key}
                helpKey={key}
                value={a[key]}
                onChange={(v) => setAnchor(idx, { [key]: v })}
                error={text(errors[key])}
                compact
              />
            );

            return (
              <div key={idx} style={s.anchorCard}>
                <div style={s.anchorTitle}>
                  {t("surfaceN", { n: idx })} <span style={s.anchorSub}>· {where}</span>
                </div>
                <Row cols={4}>
                  <SelectField
                    label="anchoring_type"
                    helpKey="anchoring_type"
                    value={a.type}
                    onChange={(v) => setAnchor(idx, { type: v })}
                    options={anchoringOptions(p.potential)}
                    error={text(errors.type)}
                  />
                  {anchorInput("W")}
                  {ANGLE_TYPES.has(a.type) ? anchorInput("theta_s") : null}
                  {ANGLE_TYPES.has(a.type) ? anchorInput("phi_s") : null}
                </Row>
                <div style={s.anchorHint}>{t(`anc_${a.type.replace("_ghrl", "")}`)}</div>
              </div>
            );
          })}
        </Section>

        <Section title={t("secPotential")}>
          <Row cols={2}>{select("potential", "opt")}</Row>
          <Row cols={4}>
            {input("A")}
            {input("B1")}
            {input("C")}
            {input("k11")}
            {input("k22")}
            {input("k33")}
            {input("p0")}
          </Row>
        </Section>

        <Section title={t("secEvolution")}>
          <Row cols={2}>{select("evol", "opt")}</Row>
          <Row cols={3}>
            {input("Ti")}
            {input("Tf")}
            {input("dT")}
          </Row>
          <Row cols={3}>
            {input("MCT")}
            {input("MCS")}
            {input("MCQ")}
            {input("fn")}
            {input("first_file")}
            {input("seed")}
          </Row>
        </Section>

        <Section title={t("secField")} sub={p.evol === "electric" ? t("secFieldSub") : `${t("secFieldSub")} ${t("secFieldFixed")}`}>
          <Row cols={3}>
            {input("elecX")}
            {input("elecY")}
            {input("elecZ")}
            {input("elecA")}
            {input("elecP")}
          </Row>
          <Row cols={3}>
            {input("Ei")}
            {input("Ef")}
            {input("dE")}
          </Row>
        </Section>

        <Section title={t("secIc")}>
          <Row cols={2}>{select("ic", "opt")}</Row>
          {p.ic === "ic_file" ? filePicker("ic_file", icInfo, "fileInfoIc") : null}
          <Row cols={3}>
            {input("theta_0")}
            {input("phi_0")}
            {input("p0_i")}
          </Row>
        </Section>

        <Section title={t("secOutput")}>
          <Row cols={2}>
            <SelectField
              label="radial"
              helpKey="radial"
              value={p.radial}
              onChange={(v) => setField("radial", v)}
              options={[
                { value: "", label: t("rad_auto") },
                ...OPTIONS.radial.map((o) => ({ value: o, label: t(`rad_${o}`) })),
              ]}
              error={text(validation.errors.radial)}
            />
          </Row>
        </Section>

        {errorList.length ? (
          <div style={s.errorPanel}>
            <div style={s.errorPanelTitle}>{t("invalidFields")}</div>
            <ul style={s.errorList}>
              {errorList.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {validation.warnings.length ? (
          <div style={s.notice}>
            <b>{t("warningsTitle")}</b>
            {validation.warnings.map((w) => (
              <div key={w.key}>{text(w)}</div>
            ))}
          </div>
        ) : null}

        <div style={s.footer}>
          <div style={s.footerLeft}>
            <div style={s.footerTitle}>{t("runSimulation")}</div>
            {!validation.ok ? (
              <div style={s.fieldError}>
                {t("invalidFields")}
                {Object.keys(validation.errors).length ? `: ${Object.keys(validation.errors).join(", ")}` : ""}
              </div>
            ) : size ? (
              <div style={s.footerSub}>
                {t("runSizeInfo", {
                  sites: size.sites.toLocaleString(lang),
                  points: size.points.toLocaleString(lang),
                  sweeps: size.sweeps.toLocaleString(lang),
                })}
              </div>
            ) : null}
            {!gpuSupported ? (
              <div style={s.gpuNotice} role="status">
                ⚠ {t("gpuUnavailableWindows")}
              </div>
            ) : null}
          </div>

          <div style={s.runActions}>
            <button style={s.runCPU} className="ui-hover" onClick={() => run("cpu")} disabled={!validation.ok || starting}>
              {t("runCPU")}
            </button>
            <button
              style={s.runGPU}
              className="ui-hover"
              onClick={() => run("gpu")}
              disabled={!validation.ok || starting || !gpuSupported}
              title={gpuSupported ? undefined : t("gpuUnavailableWindows")}
            >
              {t("runGPU")}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .ui-hover{
          transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .ui-hover:hover{
          transform: translateY(-1px);
          box-shadow: var(--shadow-soft);
        }

        .ui-hover:disabled,
        .ui-hover:disabled:hover{
          transform:none;
          box-shadow:none !important;
          cursor:not-allowed !important;
          opacity:0.45;
        }

        .setup-input{
          transition: border-color 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .setup-input:hover{
          border-color: var(--line);
        }

        @media (max-width: 1180px){
          .setup-grid-4{
            grid-template-columns: repeat(2, minmax(180px, 1fr)) !important;
          }
        }

        @media (max-width: 920px){
          .setup-grid-3{
            grid-template-columns: repeat(2, minmax(180px, 1fr)) !important;
          }

          .setup-grid-2{
            grid-template-columns: 1fr !important;
          }
        }

        @media (max-width: 700px){
          .setup-grid-4,
          .setup-grid-3,
          .setup-grid-2{
            grid-template-columns: 1fr !important;
          }
        }

        /* =========================
              FIX PARAMETER GUIDE DARK
            ========================= */

            div[style*="isolation: isolate"] * {
              color: var(--text-main) !important;
            }

            /* textos secundários */
            div[style*="isolation: isolate"] p,
            div[style*="isolation: isolate"] span,
            div[style*="isolation: isolate"] li {
              color: var(--muted) !important;
            }

            /* títulos */
            div[style*="isolation: isolate"] h1,
            div[style*="isolation: isolate"] h2,
            div[style*="isolation: isolate"] h3,
            div[style*="isolation: isolate"] strong {
              color: var(--text-main) !important;
            }

            /* blocos */
            div[style*="isolation: isolate"] div {
              background: transparent !important;
              border-color: var(--border-color) !important;
            }

            /* código */
            div[style*="isolation: isolate"] code,
            div[style*="isolation: isolate"] pre {
              background: var(--bg-surface-2) !important;
              color: var(--text-main) !important;
              border: 1px solid var(--border-color) !important;
              border-radius: 10px;
              padding: 6px 8px;
            }
      `}</style>
    </div>
  );
}

// Gera o CSV de um cilindro ou de uma casca e ajusta a rede e os contornos para ele.
function GeometryBuilder({ onCreate, onError }) {
  const { t } = useUi();
  const [shape, setShape] = useState(SHAPES[0]);
  const [dims, setDims] = useState({ R: "10", Ri: "5", L: "24" });

  const spec = { shape, R: Number(dims.R), Ri: Number(dims.Ri), L: Number(dims.L) };
  const error = geometryError(spec);

  const create = async () => {
    try {
      const file = buildGeometry(spec);
      const { filePath } = await api.writeGeometryFile(file.name, file.text);
      onCreate({ ...geometryParams(shape, file.size), boundary_file: filePath });
    } catch (e) {
      onError(String(e));
    }
  };

  const dim = (key, label) => (
    <Input label={t(label)} value={dims[key]} onChange={(v) => setDims((prev) => ({ ...prev, [key]: v }))} compact />
  );

  return (
    <div style={s.anchorCard}>
      <div>
        <div style={s.anchorTitle}>{t("geoTitle")}</div>
        <div style={s.anchorSub}>{t("geoSub")}</div>
      </div>
      <Row cols={4}>
        <SelectField
          label={t("geoShape")}
          value={shape}
          onChange={setShape}
          options={SHAPES.map((v) => ({ value: v, label: t(`geo_${v}`) }))}
        />
        {dim("R", "geoR")}
        {shape !== "cylinder" ? dim("Ri", "geoRi") : null}
        {shape !== "sphere_shell" ? dim("L", "geoL") : null}
      </Row>
      {error ? <div style={s.fieldError}>{t(error)}</div> : null}
      <div>
        <button type="button" style={s.btnGhost} className="ui-hover" onClick={create} disabled={!!error || !api}>
          {t("geoCreate")}
        </button>
      </div>
    </div>
  );
}

function Section({ title, sub, children }) {
  return (
    <section style={s.section}>
      <div>
        <div style={s.sectionTitle}>{title}</div>
        {sub ? <div style={s.hSub}>{sub}</div> : null}
      </div>
      {children}
    </section>
  );
}

function Row({ cols = 2, children }) {
  if (!Children.toArray(children).length) return null;

  const cls =
    cols === 4 ? "setup-grid-4" : cols === 3 ? "setup-grid-3" : "setup-grid-2";

  const gridTemplateColumns =
    cols === 4
      ? "repeat(4, minmax(180px, 1fr))"
      : cols === 3
      ? "repeat(3, minmax(180px, 1fr))"
      : "repeat(2, minmax(240px, 1fr))";

  return (
    <div
      className={cls}
      style={{
        display: "grid",
        gap: 14,
        gridTemplateColumns,
        alignItems: "start",
      }}
    >
      {children}
    </div>
  );
}

function Input({
  label,
  helpKey,
  value,
  onChange,
  placeholder,
  compact = false,
  error,
  disabled = false,
}) {
  return (
    <label style={s.field}>
      <div style={s.labelRow}>
        <div style={s.labelGroup}>
          <div style={s.label}>{label}</div>
          {helpKey ? <ParamHelp paramKey={helpKey} /> : null}
        </div>
      </div>

      <input
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        style={{
          ...(compact ? s.inputCompact : s.input),
          ...(error ? s.inputError : null),
          ...(disabled ? s.inputDisabled : null),
        }}
        className="setup-input"
        disabled={disabled}
      />

      {error ? <div style={s.fieldError}>{error}</div> : null}
    </label>
  );
}

function SelectField({
  label,
  helpKey,
  value,
  onChange,
  options,
  placeholder,
  compact = false,
  error,
}) {
  return (
    <label style={s.field}>
      <div style={s.labelRow}>
        <div style={s.labelGroup}>
          <div style={s.label}>{label}</div>
          {helpKey ? <ParamHelp paramKey={helpKey} /> : null}
        </div>
      </div>

      <Select
        value={value}
        onChange={onChange}
        options={options}
        placeholder={placeholder}
        compact={compact}
        error={!!error}
        title={label}
      />

      {error ? <div style={s.fieldError}>{error}</div> : null}
    </label>
  );
}

const s = {
  page: { display: "grid", padding: 20 },
  container: { width: "100%", maxWidth: 1220, margin: "0 auto", display: "grid", gap: 18 },
  header: {
    background: "var(--panel)",
    border: "1px solid var(--border-soft)",
    borderRadius: 22,
    boxShadow: "var(--shadow-soft)",
    padding: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    flexWrap: "wrap",
  },
  headerLeft: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" },
  headerRight: { display: "flex", gap: 10, flexWrap: "wrap" },
  hTitle: { fontSize: 20, fontWeight: 950, letterSpacing: "-0.03em" },
  hSub: { marginTop: 3, fontSize: 12, color: "var(--muted)", fontWeight: 700 },

  section: {
    background: "var(--panel)",
    border: "1px solid var(--border-soft)",
    borderRadius: 22,
    boxShadow: "var(--shadow-soft)",
    padding: 18,
    display: "grid",
    gap: 14,
  },
  sectionTitle: { fontWeight: 950, letterSpacing: "-0.02em", fontSize: 16 },

  field: { display: "grid", gap: 7, minWidth: 0 },
  labelRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 8,
    minHeight: 18,
  },
  label: {
    fontSize: 12,
    color: "var(--muted)",
    fontWeight: 850,
    paddingLeft: 2,
    display: "flex",
    alignItems: "center",
    gap: 6,
    minWidth: 0,
  },

  input: {
    width: "100%",
    minWidth: 0,
    height: 46,
    border: "1px solid var(--border-color)",
    background: "var(--bg-surface-2)",
    color: "var(--text-main)",
    borderRadius: 14,
    padding: "0 14px",
    outline: "none",
    fontWeight: 700,
    fontSize: 14,
    boxSizing: "border-box",
  },
  inputCompact: {
    width: "100%",
    maxWidth: 220,
    minWidth: 0,
    height: 46,
    border: "1px solid var(--border-color)",
    background: "var(--bg-surface-2)",
    color: "var(--text-main)",
    borderRadius: 14,
    padding: "0 12px",
    outline: "none",
    fontWeight: 700,
    fontSize: 14,
    boxSizing: "border-box",
  },
  inputError: {
    border: "1px solid rgba(230,57,70,0.45)",
    boxShadow: "0 0 0 3px rgba(230,57,70,0.10)",
  },
  inputDisabled: {
    opacity: 0.55,
    cursor: "not-allowed",
  },
  fieldError: {
    fontSize: 11,
    color: "var(--bad)",
    fontWeight: 800,
    lineHeight: 1.4,
  },

  btnGhost: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    border: "1px solid var(--border-color)",
    background: "var(--bg-surface-2)",
    color: "var(--text-main)",
    borderRadius: 14,
    padding: "10px 13px",
    cursor: "pointer",
    fontWeight: 900,
    transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1)",
  },
  btnGhostIcon: {
    display: "grid",
    placeItems: "center",
  },
  btnGhostActive: {
    border: "1px solid rgba(230,57,70,0.22)",
    boxShadow: "0 12px 24px rgba(230,57,70,0.12)",
  },

  anchorCard: {
    border: "1px solid var(--border-color)",
    borderRadius: 18,
    padding: 14,
    display: "grid",
    gap: 12,
    background: "var(--bg-surface-2)",
  },
  anchorTitle: { fontWeight: 950 },
  anchorSub: {
    fontSize: 12,
    color: "var(--muted)",
    fontWeight: 700,
    marginTop: 2,
  },
  anchorHint: {
    fontSize: 12,
    color: "var(--muted)",
    fontWeight: 700,
    lineHeight: 1.45,
  },


  footer: {
    position: "sticky",
    bottom: 0,
    zIndex: 5,
    background: "var(--surface-2)",
    backdropFilter: "blur(var(--glass-blur))",
    WebkitBackdropFilter: "blur(var(--glass-blur))",
    border: "1px solid var(--border-soft)",
    borderRadius: 22,
    boxShadow: "var(--shadow)",
    padding: 16,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    flexWrap: "wrap",
  },
  footerLeft: { display: "grid", gap: 3 },
  footerTitle: { fontWeight: 950 },
  footerSub: { fontSize: 12, color: "var(--muted)", fontWeight: 700 },
  gpuNotice: {
    marginTop: 8,
    padding: "8px 12px",
    borderRadius: 10,
    fontSize: 12,
    fontWeight: 800,
    color: "#b45309",
    background: "rgba(245,158,11,0.14)",
    border: "1px solid rgba(245,158,11,0.45)",
  },
  runActions: { display: "flex", gap: 10, flexWrap: "wrap" },
  runCPU: {
    border: "1px solid var(--border-color)",
    background: "var(--bg-surface-2)",
    color: "var(--text-main)",
    borderRadius: 14,
    padding: "11px 15px",
    cursor: "pointer",
    fontWeight: 950,
    transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1)",
    boxShadow: "var(--shadow-soft)",
  },
  runGPU: {
    border: "1px solid rgba(230,57,70,0.25)",
    background: "linear-gradient(165deg, rgba(235,68,80,1), rgba(190,30,44,1))",
    color: "white",
    borderRadius: 14,
    padding: "11px 15px",
    cursor: "pointer",
    fontWeight: 950,
    transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1)",
    boxShadow: "0 14px 30px rgba(230,57,70,0.20)",
  },

  errorPanel: {
    border: "1px solid rgba(230,57,70,0.24)",
    background: "rgba(230,57,70,0.08)",
    borderRadius: 18,
    padding: 16,
    display: "grid",
    gap: 8,
  },
  errorPanelTitle: { fontWeight: 950, color: "var(--text-main)" },
  errorText: {
    margin: 0,
    whiteSpace: "pre-wrap",
    maxHeight: 220,
    overflow: "auto",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: 12,
  },

  notice: {
    border: "1px solid rgba(245,158,11,0.45)",
    background: "rgba(245,158,11,0.12)",
    borderRadius: 18,
    padding: "12px 16px",
    display: "grid",
    gap: 4,
    fontSize: 13,
    fontWeight: 700,
  },

  fileRow: { display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap" },
  fileInput: { flex: 1, minWidth: 260 },
  fileInfo: { flexBasis: "100%", fontSize: 12, fontWeight: 800, color: "var(--muted)" },

  errorList: {
    margin: 0,
    paddingLeft: 20,
    color: "var(--text-main)",
    fontWeight: 750,
    lineHeight: 1.55,
  },

  labelGroup: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    minWidth: 0,
    flexWrap: "wrap",
  },

  helpGuide: {
    background: "var(--panel)",
    border: "1px solid var(--border-soft)",
    borderRadius: 22,
    padding: 16,
    boxShadow: "var(--shadow-soft)",

    /* 🔥 ISSO AQUI RESOLVE O DARK */
    color: "var(--text-main)",

    /* força herança correta */
    isolation: "isolate",
  },
};