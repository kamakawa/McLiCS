import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { LANG_OPTIONS, translate } from "../src/i18n.js";
import { EXTRA } from "../src/i18nExtra.js";
import { PRESETS } from "../src/data/presets.js";

const vars = (text) => [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();

test("textos novos existem nos 6 idiomas, com as mesmas variáveis", () => {
  for (const [key, values] of Object.entries(EXTRA)) {
    assert.equal(values.length, 6, key);
    assert.ok(values.every(Boolean), key);
    assert.equal(new Set(values.map(vars)).size, 1, key);
  }
});

test("toda chave usada nas telas tem tradução", () => {
  const files = fs.readdirSync("src", { recursive: true }).filter((f) => /\.jsx?$/.test(f) && !/i18n/.test(f));
  const keys = new Set(PRESETS.flatMap((p) => [`preset_${p.id}`, `preset_${p.id}_sub`]));
  for (const f of files) {
    const text = fs.readFileSync(`src/${f}`, "utf8");
    for (const m of text.matchAll(/\bt\(\s*"([^"]+)"/g)) keys.add(m[1]);
    for (const m of text.matchAll(/"((?:err|warn|replicas|geoErr)[A-Z]\w+)"/g)) keys.add(m[1]);
  }
  for (const key of keys) {
    for (const { value } of LANG_OPTIONS) assert.notEqual(translate(value, key), key, `${key} (${value})`);
  }
});
