import { useCallback, useEffect, useState } from "react";
import { parseDirectorFieldCSV } from "./directorField.js";
import { parsePoDat } from "./poData.js";

const api = window.mclics;
const EMPTY = { status: "loading", files: [], params: null, table: null, error: "" };

const PO_MAX_BYTES = 20_000_000;
// Um snapshot de 100³ sítios tem perto de 60 MB; acima do limite a tela avisa que falta parte da rede.
const SNAPSHOT_MAX_BYTES = 120_000_000;

export async function readTable(workdir) {
  const r = await api.readRunFile(workdir, "po.dat", PO_MAX_BYTES);
  return parsePoDat(r?.text);
}

export async function readSnapshot(workdir, relPath) {
  const r = await api.readRunFile(workdir, relPath, SNAPSHOT_MAX_BYTES);
  if (r?.error) throw new Error(r.error);
  return { ...parseDirectorFieldCSV(r?.text), truncated: !!r?.truncated };
}

// Tudo o que a tela de resultados precisa de uma execução: arquivos, parâmetros e po.dat.
export function useRun(workdir) {
  const [run, setRun] = useState(EMPTY);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!api || !workdir) return;
    let dead = false;
    (async () => {
      try {
        const [{ files }, { params }, table] = await Promise.all([
          api.listRunFiles(workdir),
          api.readRunParams(workdir),
          readTable(workdir),
        ]);
        if (!dead) setRun({ status: "ready", files, params, table, error: "" });
      } catch (e) {
        console.error(e);
        if (!dead) setRun({ ...EMPTY, status: "error", error: String(e?.message || e) });
      }
    })();
    return () => {
      dead = true;
    };
  }, [workdir, attempt]);

  const retry = useCallback(() => {
    setRun(EMPTY);
    setAttempt((n) => n + 1);
  }, []);

  return { ...run, retry };
}
