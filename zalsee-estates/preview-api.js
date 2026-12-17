// Developer preview only. Keep all mutable data and credentials outside the Vite source tree.
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  renameSync,
} from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomBytes, timingSafeEqual } from "node:crypto";
import sharp from "sharp";

const token = () => randomBytes(24).toString("base64url");
const readJSON = (file) => JSON.parse(readFileSync(file, "utf8"));
import {
  prepareListings,
  validate,
  files,
  summary,
  snapshot,
  stages,
} from "./src/data/model.js";
export const seed = () =>
  prepareListings({
    version: 0,
    plots: readJSON(new URL("./src/listings.json", import.meta.url)),
    company: readJSON(new URL("./src/company.json", import.meta.url)),
  });
async function body(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Error("File too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
export function mount(server) {
  const dir = join(process.env.LOCALAPPDATA || homedir(), "ZalseefPreview");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = join(dir, "data.json"),
    key = join(dir, "owner-key.txt");
  if (!existsSync(key)) writeFileSync(key, token(), { mode: 0o600 });
  const secret = readFileSync(key);
  const load = () => ({
    activity: [],
    enquiries: [],
    metrics: {},
    ...(existsSync(db) ? prepareListings(readJSON(db)) : seed()),
  });
  const persist = (data) => {
    writeFileSync(db + ".tmp", JSON.stringify(data), { mode: 0o600 });
    renameSync(db + ".tmp", db);
    return data;
  };
  const log = (data, message) =>
    data.activity.unshift({
      at: new Date().toISOString(),
      message,
      actor: "Local owner",
    });
  const sessions = new Map();
  let failures = [];
  server.middlewares.use("/api", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const reply = (code, data) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    const url = req.url.split("?")[0],
      post = req.method === "POST";
    const host = req.headers.host;
    if (
      !/^(127\.0\.0\.1|localhost):\d+$/.test(host) ||
      (post && req.headers.origin !== "http://" + host)
    )
      return reply(403, { error: "Local preview only" });
    if (!post && req.method !== "GET")
      return reply(405, { error: "Unsupported method" });
    const session = req.headers.cookie?.match(/(?:^|; )zse=([\w-]+)/)?.[1];
    const owner = sessions.get(session) > Date.now();
    try {
      if (url === "/login" && post) {
        failures = failures.filter((t) => Date.now() - t < 60000);
        if (failures.length >= 8)
          return reply(429, { error: "Try again in one minute." });
        const input = await body(req, 256);
        if (input.length !== secret.length || !timingSafeEqual(input, secret)) {
          failures.push(Date.now());
          return reply(401, { error: "Check the owner key." });
        }
        const id = token();
        sessions.set(id, Date.now() + 8 * 3600000);
        res.setHeader(
          "Set-Cookie",
          "zse=" + id + "; HttpOnly; SameSite=Strict; Path=/api; Max-Age=28800",
        );
        return reply(200, { ok: true });
      }
      if (url === "/logout" && post) {
        sessions.delete(session);
        res.setHeader(
          "Set-Cookie",
          "zse=; Max-Age=0; Path=/api; SameSite=Strict; HttpOnly",
        );
        return reply(200, { ok: true });
      }
      if (url === "/site" || url.startsWith("/photo/")) {
        const data = load(),
          publicData = snapshot(data);
        if (url === "/site") return reply(200, publicData);
        if (
          !/^\/photo\/[\w-]{32}\.webp$/.test(url) ||
          (!owner && !files(publicData).has("/api" + url))
        )
          return reply(404, {});
        const bytes = readFileSync(join(dir, url.split("/")[2]));
        res.writeHead(200, { "Content-Type": "image/webp" });
        return res.end(bytes);
      }

      if (post && (url === "/track" || url === "/enquiry")) {
        const input = JSON.parse(await body(req, 8000)),
          data = load();
        if (url === "/track") {
          const slug = input.slug;
          if (
            !snapshot(data).plots.some((p) => p.slug === slug) ||
            !["views", "clicks"].includes(input.kind)
          )
            return reply(400, {});
          const metric = (data.metrics[slug] ??= { views: 0, clicks: 0 });
          metric[input.kind]++;
        } else {
          if (
            !["Name", "Message", "Subject"].every(
              (k) => typeof input[k] === "string" && input[k].trim(),
            )
          )
            return reply(400, {});
          const details = Object.fromEntries(
            [
              "Name",
              "Subject",
              "Message",
              "Location",
              "Price",
              "Email",
              "Phone",
            ]
              .filter((k) => typeof input[k] === "string")
              .map((k) => [k, input[k].slice(0, 1000)]),
          );
          data.enquiries.unshift({
            id: token(),
            stage: "New",
            at: new Date().toISOString(),
            details,
          });
        }
        persist(data);
        return reply(200, { ok: true });
      }
      if (!owner)
        return reply(401, { error: "Sign in to manage the website." });
      if (url === "/upload" && post) {
        const bytes = await body(req, 20 * 1024 * 1024);
        const name = token() + ".webp";
        await sharp(bytes, { limitInputPixels: 55000000 })
          .rotate()
          .resize({
            width: 2000,
            height: 2000,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 86 })
          .toFile(join(dir, name));
        return reply(200, { image: "/api/photo/" + name });
      }
      if (url === "/stage" && post) {
        const { id, stage } = JSON.parse(await body(req, 512)),
          data = load(),
          row = data.enquiries.find((r) => r.id === id);
        if (!row || !stages.includes(stage)) return reply(400, {});
        row.stage = stage;
        log(data, "Enquiry · " + row.details.Subject + " → " + stage);
        return reply(200, persist(data));
      }
      if (url !== "/owner") return reply(404, {});
      if (!post) return reply(200, load());
      const incoming = prepareListings(JSON.parse(await body(req, 2000000)));
      if (!validate(incoming))
        return reply(400, {
          error: "Check required fields, prices, photos and contact numbers.",
        });
      if (incoming.version !== load().version)
        return reply(409, {
          error: "Another edit was saved. Reload to review it before saving.",
        });
      const previous = load();
      const saved = {
        ...previous,
        plots: incoming.plots,
        company: incoming.company,
        version: incoming.version + 1,
      };
      log(saved, summary(previous, saved));
      return reply(200, persist(saved));
    } catch {
      return reply(400, {
        error:
          url === "/upload"
            ? "Choose a supported image under 20 MB. Try JPEG, PNG or WebP."
            : "Unable to process this request.",
      });
    }
  });
}
