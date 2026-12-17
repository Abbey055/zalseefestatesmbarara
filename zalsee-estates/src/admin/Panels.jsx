import React from "react";
import {
  ArrowUpRight,
  Layers3,
  MapPinned,
  MousePointerClick,
  Eye,
  Inbox,
  Pencil,
  History,
  ChevronRight,
  Image,
  Search,
} from "lucide-react";
import { money, size } from "../site";
import { stages } from "../data/model";
const when = (at) =>
  new Date(at).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Kampala",
  });
const statuses = ["Available", "Reserved", "Sold", "Draft", "Archived"];
function total(data, kind) {
  return Object.values(data.metrics).reduce((n, m) => n + m[kind], 0);
}
function PlotRow({ p, edit, metric }) {
  return (
    <button className="propertyLine" onClick={edit}>
      {p.photos[0] ? (
        <img src={p.photos[0]} loading="lazy" alt="" />
      ) : (
        <Image />
      )}
      <span>
        <strong>{p.name}</strong>
        <small>
          {p.location} · {size(p)}
        </small>
      </span>
      <b>{money(p.price)}</b>
      <span className={"pill " + p.status}>{p.status}</span>
      <span className="metrics">
        <Eye size={14} />
        {metric?.views || 0}
        <MousePointerClick size={14} />
        {metric?.clicks || 0}
      </span>
      <Pencil size={16} />
    </button>
  );
}
export function Overview({ data, go, open, inbox }) {
  const plots = data.plots,
    available = plots.filter((p) => p.status === "Available");
  const bands = ["< 3M", "3–5M", "5–7M", "7–9M", "9–11M", "11M+"].map(
    (label, i) => ({
      label,
      count: available.filter(
        (p) =>
          p.price >= (i ? 1 + 2 * i : 0) * 1e6 &&
          p.price < (i === 5 ? Infinity : 3 + 2 * i) * 1e6,
      ).length,
    }),
  );
  const peak = Math.max(...bands.map((b) => b.count), 1);
  const sorted = plots
    .map((p, i) => ({ p, i, metric: data.metrics[p.slug] }))
    .sort((a, b) => (b.metric?.views || 0) - (a.metric?.views || 0));
  return (
    <>
      <div className="stats">
        {[
          ["Total listings", plots.length, Layers3, "plots"],
          ["Available", available.length, MapPinned, "plots", "Available"],
          ["Plot views", total(data, "views"), Eye, "plots"],
          ["New enquiries", inbox, Inbox, "inbox", "New"],
        ].map(([label, n, Icon, k, s]) => (
          <button className="panel" key={label} onClick={() => go(k, s)}>
            <span>
              <Icon size={19} />
            </span>
            <ArrowUpRight size={16} />
            <small>{label}</small>
            <strong>{n}</strong>
          </button>
        ))}
      </div>
      <div className="graphs">
        <section className="panel pricing">
          <h2>Asking prices</h2>
          <small>Available listings · UGX millions</small>
          <div className="bars">
            {bands.map(({ label, count }) => (
              <div key={label}>
                <b>{count}</b>
                <i style={{ height: (count / peak) * 76 + "%" }} />
                <small>{label}</small>
              </div>
            ))}
          </div>
        </section>
        <section className="panel distribution">
          <h2>Listing status</h2>
          <div>
            <div
              className="ring"
              style={{
                "--part":
                  (available.length / Math.max(1, plots.length)) * 100 + "%",
              }}
            >
              <span>
                <strong>
                  {Math.round(
                    (available.length / Math.max(1, plots.length)) * 100,
                  )}
                  %
                </strong>
                <small>Available</small>
              </span>
            </div>
            <div>
              {statuses.map((s) => (
                <button key={s} onClick={() => go("plots", s)}>
                  {s}
                  <b>{plots.filter((p) => p.status === s).length}</b>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="row">
          <h2>Property interest</h2>
          <button onClick={() => go("plots")}>
            View all <ChevronRight size={15} />
          </button>
        </div>
        <small>
          {total(data, "views")} views · {total(data, "clicks")} WhatsApp clicks
          across all plots
        </small>
        {sorted.slice(0, 5).map(({ p, i, metric }) => (
          <PlotRow
            key={p.id}
            p={p}
            metric={metric}
            edit={() => open(i, "plots")}
          />
        ))}
        {!plots.length && <p>Add a plot to start tracking interest.</p>}
      </section>
      <Activity data={data} go={go} />
    </>
  );
}
function Filter({ status, filter, items }) {
  return (
    <select
      aria-label="Filter by status"
      value={status}
      onChange={(e) => filter(e.target.value)}
    >
      <option value="All">All statuses</option>
      {items.map((s) => (
        <option key={s}>{s}</option>
      ))}
    </select>
  );
}
export function Records({
  list,
  data,
  open,
  plots,
  status,
  filter,
  search,
  find,
}) {
  const rows = list
    .map((p, i) => ({ p, i }))
    .filter(
      ({ p }) =>
        (status === "All" || p.status === status) &&
        [p.name, p.location, p.role, p.text]
          .join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    );
  return (
    <section className="panel">
      <div className="tools">
        <label>
          <Search size={17} />
          <input
            type="search"
            aria-label="Search"
            placeholder={
              plots ? "Find a property or location" : "Search records"
            }
            value={search}
            onChange={(e) => find(e.target.value)}
          />
        </label>
        {plots && <Filter {...{ status, filter, items: statuses }} />}
      </div>
      <small>
        {rows.length} of {list.length} records{" "}
        {plots && " · Views and WhatsApp clicks"}
      </small>
      {rows.map(({ p, i }) =>
        plots ? (
          <PlotRow
            key={p.id}
            p={p}
            edit={() => open(i)}
            metric={data.metrics[p.slug]}
          />
        ) : (
          <button
            className="propertyLine simple"
            key={i}
            onClick={() => open(i)}
          >
            <img src={p.image} alt="" />
            <span>
              <strong>{p.name}</strong>
              <small>{p.role || p.text}</small>
            </span>
            <Pencil size={16} />
          </button>
        ),
      )}
      {!rows.length && (
        <p>
          {list.length
            ? "No matching records."
            : "Add your first record to display it on the website."}
        </p>
      )}
    </section>
  );
}
export function Activity({ data, go }) {
  return (
    <section className="panel">
      <div className="row">
        <h2>Recent changes</h2>
        {go && (
          <button onClick={() => go("activity")}>
            View log <ChevronRight size={15} />
          </button>
        )}
      </div>
      {data.activity.slice(0, go ? 4 : 250).map(({ message, actor, at }, i) => (
        <div className="event" key={i}>
          <History size={18} />
          <span>
            {message}
            <small>
              {actor} · {when(at)}
            </small>
          </span>
        </div>
      ))}
      {!data.activity.length && (
        <p>
          Saved changes to listings, enquiries and website content will appear
          here.
        </p>
      )}
    </section>
  );
}
export function Enquiries({ data, busy, action, status, filter }) {
  const rows = data.enquiries.filter(
    (r) => status === "All" || r.stage === status,
  );
  return (
    <section className="panel">
      <div className="row">
        <h2>{rows.length} enquiries</h2>
        <Filter {...{ status, filter, items: stages }} />
      </div>
      {rows.map(({ id, at, details: d, stage }) => (
        <article className="lead" key={id}>
          <small>{when(at)}</small>
          <h3>{d.Subject}</h3>
          <strong>{d.Name}</strong>{" "}
          {d.Email && (
            <a href={"mailto:" + encodeURIComponent(d.Email)}>{d.Email}</a>
          )}
          {d.Phone && (
            <a href={"tel:" + d.Phone.replace(/[^+0-9]/g, "")}>{d.Phone}</a>
          )}
          {d.Location && (
            <p>
              {d.Location} · {money(d.Price)}
            </p>
          )}
          <p>{d.Message}</p>
          <select
            aria-label={"Stage for " + d.Name}
            value={stage}
            disabled={busy}
            onChange={(e) =>
              action("stage", JSON.stringify({ id, stage: e.target.value }))
            }
          >
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </article>
      ))}
      {!rows.length && (
        <p>
          No enquiries here yet. Contact and seller form submissions appear in
          this inbox.
        </p>
      )}
    </section>
  );
}
export function Media({ data, open }) {
  const c = data.company;
  const rows = [
    ...[c.hero, ...(c.heroSlides || [])].map((src) => ({
      src,
      name: "Homepage",
      tab: "home",
      i: 0,
    })),
    ...data.plots.flatMap((p, i) =>
      p.photos.map((src) => ({ src, name: p.name, tab: "plots", i })),
    ),
    ...["team", "updates", "testimonials"].flatMap((tab) =>
      c[tab].map(({ image: src, name }, i) => ({ src, name, tab, i })),
    ),
  ];
  return (
    <section className="panel">
      <h2>{new Set(rows.map((r) => r.src)).size} photos in use</h2>
      <small>Select a photo to edit its listing or page.</small>
      <div className="library">
        {rows.map(({ src, name, tab, i }, n) => (
          <button key={n} onClick={() => open(i, tab)}>
            <img src={src} alt="" loading="lazy" />
            {name}
          </button>
        ))}
      </div>
    </section>
  );
}
