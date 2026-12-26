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

// Seções do formulário e os campos de cada uma.
const SECTIONS = {
  secLattice: ["Nx", "Ny", "Nz", "geometry", "boundary_file", "xbound", "ybound", "zbound"],
  secSurfaces: [],
  secPotential: ["potential", "A", "B1", "C", "k11", "k22", "k33", "p0"],
  secEvolution: ["evol", "Ti", "Tf", "dT", "MCT", "MCS", "MCQ", "fn", "first_file", "seed"],
  secField: ["elecX", "elecY", "elecZ", "elecA", "elecP", "Ei", "Ef", "dE"],
  secIc: ["ic", "ic_file", "theta_0", "phi_0", "p0_i"],
  secOutput: ["radial"],
};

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
        wide={!!prefix}
      />
    ) : null;

  const filePicker = (key, info, infoKey) => (
    <div className="field full">
      <div className="row" style={{ alignItems: "flex-end", flexWrap: "nowrap" }}>
        <div style={{ flex: 1, minWidth: 0 }}>{input(key, { placeholder: "/…/file.csv" })}</div>
        <button type="button" className="btn" onClick={() => pickFile(key)} disabled={!api}>
          {t("chooseFile")}
        </button>
      </div>
      {info?.size ? (
        <div className="muted small">{t(infoKey, { size: info.size.join(" × "), n: info.surfaces })}</div>
      ) : null}
    </div>
  );

  // Seções com algum campo inválido, para marcar no índice.
  const bad = (id) => (id === "secSurfaces" ? validation.anchorErrors.some((e) => Object.keys(e).length) : SECTIONS[id].some((key) => validation.errors[key]));

  return (
    <div className="page">
      <div className="page-head">
        <div className="row" style={{ gap: 14, alignItems: "flex-start", flexWrap: "nowrap" }}>
          <button type="button" className="btn quiet icon" onClick={() => nav("/")} title={t("back")} aria-label={t("back")}>
            <ChevronLeftIcon />
          </button>
          <div>
            <h1>{t("projectSetup")}</h1>
            <p className="muted">{t("projectSetupSub")}</p>
          </div>
        </div>

        <div className="row">
          <button type="button" className="btn" onClick={() => setShowHelpGuide((v) => !v)}>
            {showHelpGuide ? helpUi.guideButtonHide : helpUi.guideButtonShow}
          </button>
          <button type="button" className="btn" onClick={exportParam}>
            {t("exportParameters")}
          </button>
        </div>
      </div>

      {runError ? (
        <div className="notice error" role="alert">
          <h3>{t("lastRunFailed")}</h3>
          <pre>{runError}</pre>
        </div>
      ) : null}

      {p.ignored?.length ? (
        <div className="notice">{t("ignoredLines", { list: p.ignored.join(" · ") })}</div>
      ) : null}

      {showHelpGuide ? <ParameterHelpPanel /> : null}

      <div className="setup">
        <nav className="setup-nav" aria-label={t("projectSetup")}>
          {Object.keys(SECTIONS).map((id) => (
            <button
              key={id}
              type="button"
              className={bad(id) ? "has-error" : undefined}
              onClick={() => document.getElementById(id).scrollIntoView({ behavior: "smooth" })}
            >
              {t(id)}
            </button>
          ))}
        </nav>

        <div className="setup-form">
        <Section id="secLattice">
          <Row>
            {input("Nx")}
            {input("Ny")}
            {input("Nz")}
            {select("geometry", "opt")}
          </Row>
          {p.geometry === "custom" ? (
            <>
              {filePicker("boundary_file", geometryInfo, "fileInfo")}
              <GeometryBuilder
                onCreate={(patch) => setP((prev) => ({ ...prev, ...patch }))}
                onError={setRunError}
              />
            </>
          ) : null}
          <Row>
            {select("xbound")}
            {select("ybound")}
            {select("zbound")}
          </Row>
        </Section>

        <Section id="secSurfaces">
          {anchors.length === 0 ? <div className="muted">{t("noSurfaces")}</div> : null}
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
              />
            );

            return (
              <div key={idx} className="surface">
                <div className="row" style={{ alignItems: "baseline" }}>
                  <h3>{t("surfaceN", { n: idx })}</h3>
                  <span className="muted">{where}</span>
                </div>
                <Row>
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
                <div className="muted small">{t(`anc_${a.type.replace("_ghrl", "")}`)}</div>
              </div>
            );
          })}
        </Section>

        <Section id="secPotential">
          <Row>
            {select("potential", "opt")}
            {input("A")}
            {input("B1")}
            {input("C")}
            {input("k11")}
            {input("k22")}
            {input("k33")}
            {input("p0")}
          </Row>
        </Section>

        <Section id="secEvolution">
          <Row>
            {select("evol", "opt")}
            {input("Ti")}
            {input("Tf")}
            {input("dT")}
          </Row>
          <Row>
            {input("MCT")}
            {input("MCS")}
            {input("MCQ")}
            {input("fn")}
            {input("first_file")}
            {input("seed")}
          </Row>
        </Section>

        <Section id="secField" sub={p.evol === "electric" ? t("secFieldSub") : `${t("secFieldSub")} ${t("secFieldFixed")}`}>
          <Row>
            {input("elecX")}
            {input("elecY")}
            {input("elecZ")}
            {input("elecA")}
            {input("elecP")}
          </Row>
          <Row>
            {input("Ei")}
            {input("Ef")}
            {input("dE")}
          </Row>
        </Section>

        <Section id="secIc">
          <Row>{select("ic", "opt")}</Row>
          {p.ic === "ic_file" ? filePicker("ic_file", icInfo, "fileInfoIc") : null}
          <Row>
            {input("theta_0")}
            {input("phi_0")}
            {input("p0_i")}
          </Row>
        </Section>

        <Section id="secOutput">
          <Row>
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
              wide
            />
          </Row>
        </Section>
        </div>

        <aside className="setup-run">
          <h2>{t("runSimulation")}</h2>
          {validation.ok && size ? (
            <div className="run-size">
              {t("runSizeInfo", {
                sites: size.sites.toLocaleString(lang),
                points: size.points.toLocaleString(lang),
                sweeps: size.sweeps.toLocaleString(lang),
              })
                .split(" · ")
                .map((line) => (
                  <div key={line}>{line}</div>
                ))}
            </div>
          ) : null}

          {errorList.length ? (
            <div className="notice error">
              <h3>{t("invalidFields")}</h3>
              <ul>
                {errorList.map((msg, idx) => (
                  <li key={idx}>{msg}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {validation.warnings.length ? (
            <div className="notice">
              <h3>{t("warningsTitle")}</h3>
              {validation.warnings.map((w) => (
                <div key={w.key}>{text(w)}</div>
              ))}
            </div>
          ) : null}

          <div className="run-actions">
            <button type="button" className="btn primary" onClick={() => run("gpu")} disabled={!validation.ok || starting}>
              {t("runGPU")}
            </button>
            <button type="button" className="btn" onClick={() => run("cpu")} disabled={!validation.ok || starting}>
              {t("runCPU")}
            </button>
          </div>
        </aside>
      </div>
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
    <Input label={t(label)} value={dims[key]} onChange={(v) => setDims((prev) => ({ ...prev, [key]: v }))} />
  );

  return (
    <div className="surface">
      <div>
        <h3>{t("geoTitle")}</h3>
        <div className="muted small">{t("geoSub")}</div>
      </div>
      <Row>
        <SelectField
          wide
          label={t("geoShape")}
          value={shape}
          onChange={setShape}
          options={SHAPES.map((v) => ({ value: v, label: t(`geo_${v}`) }))}
        />
        {dim("R", "geoR")}
        {shape !== "cylinder" ? dim("Ri", "geoRi") : null}
        {shape !== "sphere_shell" ? dim("L", "geoL") : null}
      </Row>
      {error ? <div className="field-error">{t(error)}</div> : null}
      <div>
        <button type="button" className="btn" onClick={create} disabled={!!error || !api}>
          {t("geoCreate")}
        </button>
      </div>
    </div>
  );
}

function Section({ id, sub, children }) {
  const { t } = useUi();
  return (
    <section id={id} className="form-section">
      <div>
        <h2>{t(id)}</h2>
        {sub ? <p className="muted small">{sub}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Row({ children }) {
  return Children.toArray(children).length ? <div className="fields">{children}</div> : null;
}

function Label({ label, helpKey }) {
  return (
    <div className="field-label">
      {label}
      {helpKey ? <ParamHelp paramKey={helpKey} /> : null}
    </div>
  );
}

function Input({ label, helpKey, value, onChange, placeholder, error }) {
  return (
    <label className="field">
      <Label label={label} helpKey={helpKey} />
      <input
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={error ? "input invalid" : "input"}
        aria-invalid={!!error}
      />
      {error ? <div className="field-error">{error}</div> : null}
    </label>
  );
}

// `wide` para as opções que trazem uma descrição.
function SelectField({ label, helpKey, value, onChange, options, error, wide = false }) {
  return (
    <label className={wide ? "field wide" : "field"}>
      <Label label={label} helpKey={helpKey} />
      <Select value={value} onChange={onChange} options={options} error={!!error} title={label} />
      {error ? <div className="field-error">{error}</div> : null}
    </label>
  );
}
