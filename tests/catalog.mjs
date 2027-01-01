import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
for (const dir of ["catalog", "osm"]) {
  const read = (key) =>
    JSON.parse(gunzipSync(readFileSync(`public/${dir}/${key}.gz`)));
  const index = read("index");
  const ids = new Map();
  for (const part of readdirSync("public/" + dir).filter((f) =>
    /^id\d+\.gz$/.test(f),
  )) {
    for (const [id, tile] of Object.entries(read(part.slice(0, -3)))) {
      assert.equal(
        part,
        "id" +
          (dir === "osm"
            ? Number(id.split("-")[2]) % 128
            : Math.floor(Number(id) / 5000)) +
          ".gz",
      );
      ids.set(id, tile);
    }
  }
  assert.equal(ids.size, index.total);
  for (const [key, count] of Object.entries(index.tiles)) {
    const rows = read(key);
    assert.equal(rows.length, count);
    for (const r of rows) {
      const [id, lat, lng] =
        dir === "osm" ? ["osm-" + r.type + "-" + r.id, r.lat, r.lon] : r;
      assert.equal(key, Math.floor(lat) + "_" + Math.floor(lng));
      assert.equal(ids.get(String(id)), key);
      ids.delete(String(id));
      if (dir === "catalog") {
        assert.ok(index.Providers[r[13]]);
        assert.ok(![150, 200, 210].includes(r[11]));
      }
    }
  }
  assert.equal(ids.size, 0);
  console.log(
    dir,
    index.total,
    "records checked against detail lookup and coordinates",
  );
}
