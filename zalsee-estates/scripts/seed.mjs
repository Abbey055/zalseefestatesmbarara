// Initial import for an empty project. The SQL file contains public inventory only.
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { seed } from "../preview-api.js";
import { files, validate } from "../src/data/model.js";
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET,
);
const bucket = supabase.storage.from("estate-photos");
const site = seed();
if (!validate(site)) throw Error("Invalid inventory");
const paths = [...files(site)],
  replacements = new Map();
async function worker() {
  while (paths.length) {
    const name = paths.pop();
    const bytes = await sharp("public" + name)
      .rotate()
      .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer();
    const key =
      createHash("sha256").update(bytes).digest("hex").slice(0, 32) + ".webp";
    const { error } = await bucket.upload(key, bytes, {
      contentType: "image/webp",
    });
    if (
      error &&
      String(error.statusCode) !== "409" &&
      error.error !== "Duplicate"
    )
      throw error;
    replacements.set(name, "/api/photo/" + key);
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
const json = (obj) =>
  "'" +
  JSON.stringify(obj, (_, v) => replacements.get(v) ?? v).replaceAll(
    "'",
    "''",
  ) +
  "'::jsonb";
writeFileSync(
  process.argv[2],
  "insert into private.estate_site(id,company,plots) values(1," +
    json(site.company) +
    "," +
    json(site.plots) +
    ") on conflict(id) do nothing;",
);
console.log("Seed photos", replacements.size);
