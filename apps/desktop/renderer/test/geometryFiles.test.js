import test from "node:test";
import assert from "node:assert/strict";
import { SHAPES, buildGeometry, geometryError } from "../src/utils/geometryFiles.js";

const spec = { R: 8, Ri: 4, L: 6 };

test("dimensões inválidas são recusadas", () => {
  assert.equal(geometryError({ shape: "cylinder", R: 2, L: 6 }), "geoErrRadius");
  assert.equal(geometryError({ shape: "cylinder", R: 8, L: 5 }), "geoErrLength");
  assert.equal(geometryError({ shape: "sphere_shell", R: 8, Ri: 8 }), "geoErrInner");
  for (const shape of SHAPES) assert.equal(geometryError({ shape, ...spec }), "");
});

test("superfícies numeradas em sequência, com normais unitárias apontando para fora", () => {
  for (const shape of SHAPES) {
    const g = buildGeometry({ shape, ...spec });
    const rows = g.text.trim().split("\n").slice(1).map((l) => l.split(",").map(Number));
    assert.equal(rows.length, g.size[0] * g.size[1] * g.size[2], shape);
    assert.equal(Math.max(...rows.map((r) => r[6])) - 1, g.surfaces, shape);
    const c = spec.R + 1;
    for (const [x, y, z, nx, ny, nz, pt] of rows) {
      if (pt < 2) {
        assert.deepEqual([nx, ny, nz], [0, 0, 0]);
        continue;
      }
      assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-5);
      const outward = nx * (x - c) + ny * (y - c) + (shape === "sphere_shell" ? nz * (z - c) : 0);
      assert.ok(pt === 2 ? outward > 0 : outward < 0);
    }
  }
});
