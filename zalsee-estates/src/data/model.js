export const visible = (item) =>
  ["Available", "Reserved", "Sold"].includes(item.status);
export const files = (data) =>
  new Set([
    data.company.hero,
    ...(data.company.heroSlides ?? []),
    ...["team", "testimonials", "updates"].flatMap((k) =>
      data.company[k].map((i) => i.image),
    ),
    ...data.plots.flatMap((p) => p.photos),
  ]);
// Keep existing links stable when the owner renames a plot or adds a namesake.
export function prepareListings(data) {
  const used = new Set();
  for (const plot of data.plots) {
    if (typeof plot.id === "string" && /^zse-\d+$/i.test(plot.id))
      plot.id = Number(plot.id.slice(4));
    if (plot.slug) used.add(plot.slug);
  }
  for (const plot of data.plots) {
    if (plot.slug) continue;
    const base =
      plot.name
        .normalize("NFKD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "plot";
    let slug = base;
    for (let i = 2; used.has(slug); i++) slug = base + "-" + i;
    plot.slug = slug;
    used.add(slug);
  }
  return data;
}
export function validate({ company, plots }) {
  const text = (v) => typeof v === "string" && v.length < 5000 && v.trim();
  const photo = (v) =>
    typeof v === "string" &&
    /^\/(images\/[a-z0-9_/-]+|api\/photo\/[\w-]+)\.(jpe?g|webp|png)$/i.test(v);
  return (
    ["intro", "headline", "about"].every((k) => text(company[k])) &&
    photo(company.hero) &&
    (company.heroSlides === undefined ||
      (Array.isArray(company.heroSlides) && company.heroSlides.every(photo))) &&
    ["team", "testimonials", "updates"].every(
      (k) =>
        Array.isArray(company[k]) &&
        company[k].every(
          (t) =>
            text(t.name) &&
            photo(t.image) &&
            (k === "team"
              ? text(t.role) && /^\d{9,15}$/.test(t.phone)
              : text(t.text)),
        ),
    ) &&
    Array.isArray(plots) &&
    new Set(plots.map((p) => p.id)).size === plots.length &&
    new Set(plots.map((p) => p.slug)).size === plots.length &&
    plots.every(
      (p) =>
        Number.isSafeInteger(p.id) &&
        p.id > 0 &&
        typeof p.slug === "string" &&
        /^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug) &&
        ["name", "location", "size"].every((k) => text(p[k])) &&
        typeof p.description === "string" &&
        [p.idealFor, p.features].every(
          (value) =>
            value === undefined ||
            (typeof value === "string" && value.length <= 2000),
        ) &&
        (p.plotsLeft === undefined ||
          (Number.isSafeInteger(p.plotsLeft) && p.plotsLeft > 0)) &&
        Number.isSafeInteger(p.price) &&
        p.price > 0 &&
        (visible(p) || ["Draft", "Archived"].includes(p.status)) &&
        Array.isArray(p.photos) &&
        (!visible(p) || p.photos.length) &&
        p.photos.every(photo),
    )
  );
}

const changeNames = {
  plotsLeft: "plots left",
  idealFor: "suggested uses",
  featured: "homepage feature",
  hero: "main homepage photo",
  heroSlides: "homepage photos",
  intro: "introduction",
  about: "company description",
  team: "team members",
  updates: "news",
  size: "plot size",
};
export function summary(before, after) {
  const deltas = [];
  for (const p of after.plots) {
    const old = before.plots.find((q) => q.id === p.id);
    if (!old) {
      deltas.push("Added " + p.name + " · " + p.status);
      continue;
    }
    const fields = Object.keys({ ...old, ...p }).filter(
      (key) => JSON.stringify(old[key]) !== JSON.stringify(p[key]),
    );
    if (fields.length)
      deltas.push(
        p.name +
          " · " +
          fields
            .map((key) =>
              key === "price"
                ? "UGX " +
                  old.price.toLocaleString("en-UG") +
                  " → " +
                  p.price.toLocaleString("en-UG")
                : key === "status"
                  ? old.status + " → " + p.status
                  : "updated " + (changeNames[key] || key),
            )
            .join(", "),
      );
  }
  for (const p of before.plots)
    if (!after.plots.some((q) => q.id === p.id))
      deltas.push("Deleted " + p.name);
  for (const k of Object.keys(after.company))
    if (JSON.stringify(before.company[k]) !== JSON.stringify(after.company[k]))
      deltas.push("Updated " + (changeNames[k] || k));
  return deltas.join(" · ").slice(0, 500) || "Saved website";
}
export function snapshot({ plots, company, version }) {
  return { plots: plots.filter(visible), company, version };
}
export const stages = ["New", "Contacted", "Visit booked", "Closed"];
