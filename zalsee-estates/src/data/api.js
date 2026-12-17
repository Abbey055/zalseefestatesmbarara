export const cloud = Boolean(
  import.meta.env.VITE_ZALSEEF_URL &&
  import.meta.env.VITE_ZALSEEF_PUBLISHABLE_KEY,
);
export const enabled =
  cloud || ["127.0.0.1", "localhost"].includes(location.hostname);
export async function api(route, body) {
  if (cloud) return (await import("./supabase")).request(route, body);
  if (!enabled && route !== "site")
    throw Error("Management is unavailable on this preview.");
  const res = await fetch(enabled ? "/api/" + route : "/site.json", {
    cache: "no-store",
    ...(body === undefined ? {} : { method: "POST", body }),
  });
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("The website service is offline.");
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Request failed");
  return result;
}
const seen = new Set();
export function track(slug, kind) {
  if (!enabled || (kind === "views" && seen.has(slug))) return;
  seen.add(slug);
  api("track", JSON.stringify({ slug, kind })).catch(() => {});
}
