import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mount } from "./preview-api.js";

test("owner changes reach visitors, while drafts and their uploads stay private", async (t) => {
  const scratch = mkdtempSync(join(tmpdir(), "zse-test-"));
  const old = process.env.LOCALAPPDATA;
  process.env.LOCALAPPDATA = scratch;
  const server = createServer();
  mount({
    middlewares: { use: (_, middleware) => server.on("request", middleware) },
  });
  if (old) process.env.LOCALAPPDATA = old;
  else delete process.env.LOCALAPPDATA;
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const origin = "http://127.0.0.1:" + server.address().port;
  let cookie = "";
  const get = (path, body, auth = true) =>
    fetch(origin + path, {
      method: body === undefined ? "GET" : "POST",
      body,
      headers: { Origin: origin, Cookie: auth ? cookie : "" },
    });
  const publicSite = async () =>
    await (await get("/site", undefined, false)).json();
  assert.equal((await get("/owner")).status, 401);
  assert.equal((await get("/owner", "{}")).status, 401);
  assert.equal((await get("/login", "incorrect")).status, 401);
  const response = await get(
    "/login",
    readFileSync(join(scratch, "ZalseefPreview", "owner-key.txt")),
  );
  assert.equal(response.status, 200);
  cookie = response.headers.get("set-cookie").split(";")[0];
  const initial = await (await get("/owner")).json();
  assert.equal(initial.plots.length, 34);
  assert.equal(initial.plots[0].slug, "igyereka-plot");
  assert.equal(new Set(initial.plots.map((p) => p.slug)).size, 34);
  assert.ok(initial.plots.every((p) => Number.isSafeInteger(p.id)));
  assert.equal(initial.company.team.length, 4);
  assert.equal(initial.company.testimonials.length, 4);
  const upload = await get(
    "/upload",
    readFileSync("public/images/plots/land3.jpg"),
  );
  assert.equal(upload.status, 200);
  const { image } = await upload.json();
  const file = image.slice(4);
  assert.equal((await get(file, undefined, false)).status, 404);
  let current = structuredClone(initial);
  async function save(data = current) {
    const res = await get("/owner", JSON.stringify(data));
    assert.equal(res.status, 200);
    current = await res.json();
  }
  current.plots.unshift({
    ...initial.plots[0],
    id: 999,
    slug: undefined,
    photos: [image],
    status: "Draft",
  });
  await save();
  assert.equal(current.plots[0].slug, "igyereka-plot-2");
  assert.equal(current.plots[1].slug, "igyereka-plot");
  current.plots[0].name = "Updated name";
  assert.equal((await publicSite()).plots.length, 34);
  assert.equal((await get("/owner", JSON.stringify(initial))).status, 409);
  current.plots[0].status = "Available";
  current.plots[0].price = 12345678;
  current.plots[0].idealFor = "Buyers looking for more space";
  current.plots[0].features = "Road access";
  current.plots[0].plotsLeft = 1.5;
  assert.equal((await get("/owner", JSON.stringify(current))).status, 400);
  current.plots[0].plotsLeft = 3;
  current.plots[0].photos.push(initial.plots[0].photos[0]);
  await save();
  const listing = (await publicSite()).plots[0];
  assert.equal(listing.slug, "igyereka-plot-2");
  assert.equal(listing.plotsLeft, 3);
  assert.equal(listing.features, "Road access");
  assert.deepEqual(listing.photos, current.plots[0].photos);
  assert.equal((await publicSite()).plots[0].price, 12345678);
  assert.equal(
    (await publicSite()).plots[0].idealFor,
    current.plots[0].idealFor,
  );
  assert.equal(
    (await get(file, undefined, false)).headers.get("content-type"),
    "image/webp",
  );
  current.plots[0].status = "Sold";
  await save();
  assert.equal((await publicSite()).plots[0].status, "Sold");
  current.plots[0].status = "Archived";
  await save();
  assert.equal((await publicSite()).plots.length, 34);
  assert.equal((await get(file, undefined, false)).status, 404);
  current.company.heroSlides = [image];
  await save();
  assert.deepEqual((await publicSite()).company.heroSlides, [image]);
  assert.equal((await get(file, undefined, false)).status, 200);
  current.company.heroSlides = [];
  await save();
  assert.equal((await get(file, undefined, false)).status, 404);
  current.plots.shift();
  await save();
  assert.deepEqual(current.plots, initial.plots);
  assert.ok(current.activity.some((e) => e.message.includes("Deleted")));
  const submit = (url, input, auth = false) =>
    get(url, JSON.stringify(input), auth);
  const slug = initial.plots[0].slug;
  for (const kind of ["views", "clicks"])
    assert.equal((await submit("/track", { slug, kind })).status, 200);
  assert.equal(
    (
      await submit("/enquiry", {
        Name: "Test",
        Subject: "Visit",
        Message: "Tomorrow",
        Email: "test@example.invalid",
      })
    ).status,
    200,
  );
  const inbox = await (await get("/owner")).json();
  assert.deepEqual(inbox.metrics[slug], { views: 1, clicks: 1 });
  const change = { id: inbox.enquiries[0].id, stage: "Contacted" };
  assert.equal((await submit("/stage", change)).status, 401);
  assert.equal(
    (await (await submit("/stage", change, true)).json()).enquiries[0].stage,
    "Contacted",
  );
  assert.deepEqual(Object.keys(await publicSite()).sort(), [
    "company",
    "plots",
    "version",
  ]);
  await get("/logout", "");
  assert.equal((await get("/owner")).status, 401);
});
