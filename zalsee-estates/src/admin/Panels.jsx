import React, { useState } from "react";
import {
  ArrowUpRight,
  Layers,
  MapPinned,
  Eye,
  Inbox,
  Pencil,
  History,
  ChevronRight,
  Image,
  Search,
  ArrowRight,
} from "lucide-react";
import { money, size } from "../site";
import { stages } from "../data/model";
const when = (at) =>
  new Date(at).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Kampala",
  });
export const statuses = ["Available", "Reserved", "Sold", "Draft", "Archived"];
const prices = [
  ["Under 3M", 0, 3],
  ["3–5M", 3, 5],
  ["5–7M", 5, 7],
  ["7–9M", 7, 9],
  ["9–11M", 9, 11],
  ["11M+", 11, Infinity],
];
function within(p, band) {
  if (!band) return true;
  const [, min, max] = prices.find(([name]) => name === band);
  return p.price >= min * 1e6 && p.price < max * 1e6;
}
function plotRows(data, order) {
  const rows = data.plots.map((p, i) => ({
    p,
    i,
    views: data.metrics[p.slug]?.views || 0,
    clicks: data.metrics[p.slug]?.clicks || 0,
  }));
  const compare = {
    views: (a, b) => b.views - a.views,
    clicks: (a, b) => b.clicks - a.clicks,
    low: (a, b) => a.p.price - b.p.price,
    high: (a, b) => b.p.price - a.p.price,
    name: (a, b) => a.p.name.localeCompare(b.p.name),
  }[order];
  return compare ? rows.sort(compare) : rows;
}
function PlotList({ rows, open }) {
  if (!rows.length) return null;
  return (
    <div className="plotList">
      <div className="columnNames" aria-hidden="true">
        <span>Plot</span>
        <span>Asking price</span>
        <span>Status</span>
        <span>Views</span>
        <span>WhatsApp clicks</span>
      </div>
      {rows.map(({ p, i, views, clicks }) => (
        <button
          className="propertyLine"
          key={p.id}
          onClick={() => open(i, "plots")}
        >
          {p.photos[0] ? (
            <img src={p.photos[0]} loading="lazy" alt="" />
          ) : (
            <span className="emptyImage">
              <Image size={22} />
            </span>
          )}
          <span className="plotName">
            <strong>{p.name}</strong>
            <small>
              {p.location} · {size(p)}
            </small>
          </span>
          <b>{money(p.price)}</b>
          <span className={"plotStatus " + p.status}>{p.status}</span>
          <span className="views">
            {views}
            <span> views</span>
          </span>
          <span className="clicks">
            {clicks}
            <span> WhatsApp clicks</span>
          </span>
          <Pencil size={15} aria-label="Edit" />
        </button>
      ))}
    </div>
  );
}
export function Overview({ data, go, open, inbox }) {
  const rows = plotRows(data, "views"),
    available = data.plots.filter((p) => p.status === "Available");
  const bands = prices.map(([label]) => ({
    label,
    count: available.filter((p) => within(p, label)).length,
  }));
  const peak = Math.max(...bands.map((b) => b.count), 1);
  const views = rows.reduce((sum, r) => sum + r.views, 0);
  return (
    <>
      <div className="stats">
        {[
          ["All plots", rows.length, Layers, () => go("plots")],
          [
            "Available plots",
            available.length,
            MapPinned,
            () => go("plots", "Available"),
          ],
          ["Plot views", views, Eye, () => go("plots", "All", "views")],
          ["New enquiries", inbox, Inbox, () => go("inbox", "New")],
        ].map(([label, n, Icon, select]) => (
          <button key={label} onClick={select}>
            <span>
              <Icon size={19} />
              {label}
            </span>
            <strong>{n.toLocaleString("en-UG")}</strong>
            <ArrowUpRight size={18} />
          </button>
        ))}
      </div>
      <div className="graphs">
        <section className="panel pricing">
          <h2>Plots by price</h2>
          <small>Available plots · Prices in millions of shillings</small>
          <div className="bars">
            {bands.map(({ label, count }) => (
              <button
                key={label}
                onClick={() => go("plots", "Available", "low", label)}
                aria-label={label + " · " + count + " available plots"}
              >
                <b>{count}</b>
                <i style={{ height: (count / peak) * 72 + "%" }} />
                <small>{label}</small>
              </button>
            ))}
          </div>
        </section>
        <section className="panel distribution">
          <h2>Plot status</h2>
          <div>
            {statuses.map((s) => {
              const count = rows.filter(({ p }) => p.status === s).length;
              return (
                <button key={s} className={s} onClick={() => go("plots", s)}>
                  {s}
                  <span>
                    <i
                      style={{
                        width: (100 * count) / Math.max(rows.length, 1) + "%",
                      }}
                    />
                  </span>
                  <b>{count}</b>
                  <ChevronRight size={15} />
                </button>
              );
            })}
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="row">
          <h2>{views ? "Most viewed plots" : "Plots"}</h2>
          <button onClick={() => go("plots", "All", "views")}>
            View all plots <ArrowRight size={15} />
          </button>
        </div>
        <PlotList rows={rows.slice(0, 5)} open={open} />
        {!rows.length && <p>Add a plot to see it here.</p>}
      </section>
      <Activity data={data} go={go} />
    </>
  );
}
function SearchBox({ placeholder, search, find }) {
  return (
    <label className="searchBox">
      <Search size={17} />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={search}
        onChange={(e) => find(e.target.value)}
      />
    </label>
  );
}
function match(search, ...values) {
  return values.join(" ").toLowerCase().includes(search.toLowerCase().trim());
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
  band,
  price,
  order,
  sort,
}) {
  const rows = plots
    ? plotRows(data, order).filter(
        ({ p }) =>
          (status === "All" || p.status === status) &&
          within(p, band) &&
          match(search, p.name, p.location, p.size),
      )
    : list
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => match(search, p.name, p.role, p.text, p.phone));
  function reset() {
    find("");
    filter("All");
    price("");
    sort("");
  }
  return (
    <section className="panel">
      <div className="tools">
        <SearchBox
          {...{ search, find }}
          placeholder={
            plots ? "Find a plot or location" : "Search by name or text"
          }
        />
        {plots && (
          <>
            <Filter {...{ status, filter, items: statuses }} />
            <select
              aria-label="Price range"
              value={band}
              onChange={(e) => price(e.target.value)}
            >
              <option value="">All prices</option>
              {prices.map(([name]) => (
                <option value={name} key={name}>
                  UGX {name}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort plots"
              value={order}
              onChange={(e) => sort(e.target.value)}
            >
              <option value="">Original order</option>
              <option value="views">Most viewed</option>
              <option value="clicks">Most WhatsApp clicks</option>
              <option value="low">Lowest price</option>
              <option value="high">Highest price</option>
              <option value="name">Name A–Z</option>
            </select>
          </>
        )}
      </div>
      <div className="row">
        <small>
          Showing {rows.length} of {list.length}
          {plots ? " plots" : ""}
        </small>
        {(search || status !== "All" || band || order) && (
          <button onClick={reset}>Clear filters</button>
        )}
      </div>
      {plots ? (
        <PlotList rows={rows} open={open} />
      ) : (
        rows.map(({ p, i }) => (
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
        ))
      )}
      {!rows.length && (
        <p>
          {list.length
            ? "No matches. Try a different search or clear the filters."
            : "Use the Add button to get started."}
        </p>
      )}
    </section>
  );
}
export function Activity({ data, go }) {
  return (
    <section className="panel">
      <div className="row">
        <h2>{go ? "Recent changes" : "Changes to your website"}</h2>
        {go && (
          <button onClick={() => go("activity")}>
            View all changes <ChevronRight size={15} />
          </button>
        )}
      </div>
      {data.activity.slice(0, go ? 4 : 250).map(({ message, actor, at }, i) => (
        <div className="event" key={i}>
          <History size={18} />
          <span>
            {message.replace(
              /\b(heroSlides|plotsLeft|idealFor)\b/g,
              (k) =>
                ({
                  heroSlides: "homepage photos",
                  plotsLeft: "plots left",
                  idealFor: "suggested uses",
                })[k],
            )}
            <small>
              {actor === "Local owner" ? "Administrator" : actor} · {when(at)}
            </small>
          </span>
        </div>
      ))}
      {!data.activity.length && (
        <p>Changes to plots, enquiries and the website will appear here.</p>
      )}
    </section>
  );
}
export function Enquiries({ data, busy, action, status, filter }) {
  const [search, find] = useState("");
  const rows = data.enquiries.filter(
    (r) =>
      (status === "All" || r.stage === status) &&
      match(search, ...Object.values(r.details)),
  );
  return (
    <section className="panel">
      <div className="row">
        <SearchBox
          placeholder="Find a customer or message"
          {...{ search, find }}
        />
        <Filter {...{ status, filter, items: stages }} />
      </div>
      {rows.map(({ id, at, details: d, stage }) => (
        <article className="lead" key={id}>
          <small>{when(at)}</small>
          <h3>{d.Subject}</h3>
          <strong>{d.Name}</strong>{" "}
          {d.Email && (
            <a
              href={"mailto:" + encodeURIComponent(d.Email).replace("%40", "@")}
            >
              {d.Email}
            </a>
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
          {data.enquiries.length
            ? "No enquiries match your search."
            : "Messages from the contact and land sale forms will appear here."}
        </p>
      )}
    </section>
  );
}
export function Media({ data, open }) {
  const c = data.company;
  const [search, find] = useState("");
  const [group, setGroup] = useState("All");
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
  const shown = rows.filter(
    (r) => (group === "All" || r.tab === group) && match(search, r.name),
  );
  return (
    <section className="panel">
      <div className="tools">
        <SearchBox {...{ search, find }} placeholder="Find a photo by name" />
        <select
          aria-label="Where the photo appears"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        >
          {Object.entries({
            All: "All photos",
            plots: "Plots",
            home: "Homepage",
            team: "Our team",
            testimonials: "Testimonials",
            updates: "News",
          }).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <small>Select a photo to change it or edit the page it appears on.</small>
      {!shown.length && <p>No photos found.</p>}
      <div className="library">
        {shown.map(({ src, name, tab, i }, n) => (
          <button key={n} data-category={tab} onClick={() => open(i, tab)}>
            <img src={src} alt="" loading="lazy" />
            {name}
          </button>
        ))}
      </div>
    </section>
  );
}
