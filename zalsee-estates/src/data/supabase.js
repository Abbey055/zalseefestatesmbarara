import { createClient } from "@supabase/supabase-js";
import { prepareListings, validate, summary, files } from "./model";
const url = import.meta.env.VITE_ZALSEEF_URL.trim();
const key = import.meta.env.VITE_ZALSEEF_PUBLISHABLE_KEY.trim();
const visitor = createClient(url, key, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
    storageKey: "public-estates",
  },
});
let session;
const admin = () =>
  (session ??= createClient(url, key, { auth: { detectSessionInUrl: true } }));
const checked = async (promise) => {
  const { data, error } = await promise;
  if (error) throw Error(error.message);
  return data;
};
const bucket = (client) => client.storage.from("estate-photos");
const prefix = "/api/photo/";
const originals = new Map();
let cached;
function images(site, map) {
  site.company.hero = map(site.company.hero);
  site.company.heroSlides = (site.company.heroSlides || []).map(map);
  for (const key of ["team", "testimonials", "updates"])
    for (const row of site.company[key]) row.image = map(row.image);
  for (const p of site.plots) p.photos = p.photos.map(map);
  return site;
}
async function display(client, site) {
  if (!site) throw Error("Inventory unavailable");
  const paths = [...files(site)]
    .filter((x) => x.startsWith(prefix))
    .map((x) => x.slice(prefix.length));
  const urls = new Map();
  if (paths.length) {
    const signed = await checked(bucket(client).createSignedUrls(paths, 3600));
    for (const { path, signedUrl, error } of signed) {
      if (!signedUrl || error) throw Error("A listing photo is unavailable");
      urls.set(prefix + path, signedUrl);
      if (client !== visitor) originals.set(signedUrl, prefix + path);
    }
  }
  return images(site, (x) => urls.get(x) ?? x);
}
async function upload(client, file) {
  if (file.size > 20 * 1024 * 1024) throw Error("Choose a photo under 20 MB.");
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 2000 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(scale * image.width));
  canvas.height = Math.max(1, Math.round(scale * image.height));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.86),
  );
  if (!blob) throw Error("Choose a JPEG, WebP or PNG image.");
  const name =
    crypto.randomUUID() + (blob.type === "image/webp" ? ".webp" : ".png");
  await checked(bucket(client).upload(name, blob, { contentType: blob.type }));
  const { signedUrl } = await checked(
    bucket(client).createSignedUrl(name, 3600),
  );
  originals.set(signedUrl, prefix + name);
  return { image: signedUrl };
}
export async function request(route, body) {
  if (route === "site") {
    const site = await checked(visitor.rpc("estate_public"));
    if (
      cached &&
      cached.version === site?.version &&
      cached.expires > Date.now()
    )
      return cached;
    cached = await display(visitor, site);
    cached.expires = Date.now() + 45 * 60000;
    return cached;
  }
  if (route === "track") {
    const { slug, kind } = JSON.parse(body);
    return checked(visitor.rpc("estate_track", { plot_slug: slug, kind }));
  }
  if (route === "enquiry")
    return checked(visitor.rpc("estate_enquiry", { input: JSON.parse(body) }));
  const client = admin();
  if (route === "login")
    return checked(
      client.auth.signInWithOtp({
        email: body,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: location.origin + "/manage",
        },
      }),
    );
  if (route === "logout")
    return checked(client.auth.signOut({ scope: "local" }));
  if (route === "upload") return upload(client, body);
  if (!(await checked(client.auth.getSession())).session)
    throw Error("Sign in to continue.");
  if (route === "stage") {
    const { id, stage } = JSON.parse(body);
    await checked(
      client.rpc("estate_stage", { target: id, next_stage: stage }),
    );
  } else if (route === "owner" && body) {
    const next = prepareListings(
      images(JSON.parse(body), (x) => originals.get(x) ?? x),
    );
    if (!validate(next))
      throw Error(
        "Check the required fields, prices, photos and phone numbers.",
      );
    const previous = await checked(client.rpc("estate_owner"));
    await checked(
      client.rpc("estate_save", {
        expected: next.version,
        content: { company: next.company, plots: next.plots },
        description: summary(previous, next),
      }),
    );
  }
  return display(client, await checked(client.rpc("estate_owner")));
}
