import React, { useState, useEffect } from "react";
import { Brand, path } from "../site";
import {
  Plus,
  LogOut,
  ArrowUp,
  Trash2,
  ExternalLink,
  Menu,
  X,
  LayoutDashboard,
  MapPinned,
  Inbox,
  Images,
  History,
  House,
  Users,
  Quote,
  Newspaper,
  RefreshCw,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import { api, cloud, enabled } from "../data/api";
import { Overview, Records, Enquiries, Activity, Media } from "./Panels";
import "./admin.css";
const labels = {
  overview: "Overview",
  plots: "Properties",
  inbox: "Enquiries",
  media: "Photo library",
  activity: "Activity log",
  home: "Homepage",
  team: "Our team",
  testimonials: "Testimonials",
  updates: "News & updates",
};
const icons = {
  overview: LayoutDashboard,
  plots: MapPinned,
  inbox: Inbox,
  media: Images,
  activity: History,
  home: House,
  team: Users,
  testimonials: Quote,
  updates: Newspaper,
};
const add = {
  plots: "plot",
  team: "team member",
  testimonials: "testimonial",
  updates: "update",
};
function Login({ onLogin }) {
  const [error, warn] = useState(""),
    [working, wait] = useState(false),
    [visible, reveal] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (working) return;
    const form = new FormData(e.currentTarget);
    const password = form.get("password");
    wait(true);
    warn("");
    try {
      await api(
        "login",
        cloud ? { email: form.get("email").trim(), password } : password.trim(),
      );
      onLogin(await api("owner"));
    } catch (err) {
      warn(
        cloud
          ? "Sign-in failed. Check your email and password, then try again."
          : err.message,
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="estate loginPage">
      <div className="loginCover" aria-hidden="true" />
      <form onSubmit={submit}>
        <Brand />
        <h1>Administrator sign in</h1>
        {enabled ? (
          <>
            {cloud && (
              <label>
                Email address
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                />
              </label>
            )}
            <label htmlFor="account-password">
              {cloud ? "Password" : "Local owner key"}
            </label>
            <div className="passwordField">
              <input
                id="account-password"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => reveal((v) => !v)}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={working}>
              {working ? "Signing in…" : "Sign in"}
              <ArrowRight size={17} />
            </button>
          </>
        ) : (
          <p>Management is unavailable on this preview.</p>
        )}
      </form>
    </div>
  );
}
export default function Owner() {
  const [data, setData] = useState(),
    [tab, change] = useState("overview"),
    [search, find] = useState(""),
    [status, filter] = useState("All"),
    [menu, setMenu] = useState(false),
    [item, edit] = useState(null),
    [idx, index] = useState(-1),
    [message, notify] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    document.title = "Management | Zalseef Estates";
    api("owner")
      .then(setData)
      .catch(() => setData(null));
  }, []);
  useEffect(() => {
    if (!data || item || busy) return;
    let active = true;
    const id = setInterval(() => {
      if (!document.hidden)
        api("owner")
          .then((d) => {
            if (active) setData(d);
          })
          .catch(() => {
            if (active) warn("Refresh to check your connection and session.");
          });
    }, 60000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [data, item, busy]);
  if (data === undefined)
    return (
      <div className="wrap space" role="status">
        Opening workspace…
      </div>
    );
  if (!data) return <Login onLogin={setData} />;
  const plots = tab === "plots",
    home = tab === "home";
  const list = plots ? data.plots : home ? [data.company] : data.company[tab];
  function open(i, target = tab) {
    const blank =
      target === "plots"
        ? {
            id: Date.now(),
            name: "",
            description: "",
            size: "",
            location: "",
            price: "",
            photos: [],
            status: "Draft",
            featured: false,
          }
        : {
            name: "",
            image: "",
            ...(tab === "team"
              ? { role: "", phone: "" }
              : tab === "testimonials"
                ? { role: "", text: "" }
                : { text: "" }),
          };
    change(target);
    index(i);
    edit(
      i === -1
        ? blank
        : {
            ...(target === "plots"
              ? data.plots
              : target === "home"
                ? [data.company]
                : data.company[target])[i],
          },
    );
    notify("");
    warn("");
    window.scrollTo(0, 0);
  }
  function close() {
    edit(null);
    warn("");
    notify("");
  }
  function changeTab(k) {
    close();
    setMenu(false);
    filter("All");
    window.scrollTo(0, 0);
    change(k);
    find("");
    if (k === "home") {
      edit({ ...data.company });
      index(0);
    }
  }
  async function save(remove = false) {
    if (
      remove &&
      !confirm("Delete this record from the website? This cannot be undone.")
    )
      return;
    wait(true);
    warn("");
    try {
      const next = structuredClone({
        plots: data.plots,
        company: data.company,
        version: data.version,
      });
      if (home) next.company = item;
      else {
        const rows = plots ? next.plots : next.company[tab];
        if (remove) rows.splice(idx, 1);
        else if (idx === -1) rows.unshift(item);
        else rows[idx] = item;
      }
      const result = await api("owner", JSON.stringify(next));
      setData(result);
      edit(home ? result.company : null);
      find("");
      notify(remove ? "Record deleted." : "Changes saved.");
      window.scrollTo(0, 0);
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  function patch(k, v) {
    edit((prev) => ({ ...prev, [k]: v }));
    notify("");
  }
  function field(k, title, type = "text", required = true) {
    const props = {
      required,
      value: item[k] || "",
      maxLength: 2000,
      onChange: (e) =>
        patch(k, type === "number" ? Number(e.target.value) : e.target.value),
    };
    return (
      <label>
        {title}
        {type === "long" ? (
          <textarea {...props} rows="4" />
        ) : (
          <input
            {...props}
            type={type}
            min={type === "number" ? 1 : undefined}
          />
        )}
      </label>
    );
  }
  const pictures = item
    ? plots
      ? item.photos
      : home
        ? [item.hero, ...(item.heroSlides ?? [])]
        : [item.image].filter(Boolean)
    : [];
  function setPictures([first, ...rest]) {
    if (home) edit((prev) => ({ ...prev, hero: first, heroSlides: rest }));
    else patch("photos", first ? [first, ...rest] : []);
    notify("");
  }
  async function upload(e) {
    const files = [...e.target.files];
    e.target.value = "";
    wait(true);
    warn("");
    try {
      for (const [i, file] of files.entries()) {
        notify("Uploading photo " + (i + 1) + " of " + files.length + "…");
        const { image } = await api("upload", file);
        edit((prev) =>
          plots
            ? { ...prev, photos: [...prev.photos, image] }
            : home
              ? { ...prev, heroSlides: [...(prev.heroSlides ?? []), image] }
              : { ...prev, image },
        );
      }
    } catch (err) {
      warn(err.message);
    } finally {
      notify("");
      wait(false);
    }
  }

  async function action(route, body) {
    wait(true);
    warn("");
    notify("");
    try {
      const result = await api(route, body);
      if (route === "logout") location.replace("/manage");
      else {
        setData(result);
        notify(route === "stage" ? "Enquiry updated." : "Up to date.");
      }
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const inbox = data.enquiries.filter((e) => e.stage === "New").length;
  const go = (key, state = "All") => {
    changeTab(key);
    filter(state);
  };
  return (
    <div className="estate workspace">
      {menu && (
        <button
          className="shade"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={menu ? "shown" : ""}>
        <div className="row">
          <Brand />
          <button
            className="menu"
            aria-label="Close menu"
            onClick={() => setMenu(false)}
          >
            <X />
          </button>
        </div>
        {Object.entries(labels).map(([key, label]) => {
          const Icon = icons[key];
          return (
            <React.Fragment key={key}>
              {key === "overview" && <small>Workspace</small>}
              {key === "home" && <small>Website</small>}
              <button
                aria-current={tab === key ? "page" : undefined}
                disabled={busy}
                onClick={() => go(key)}
              >
                <Icon size={18} />
                {label}
                {key === "inbox" && inbox > 0 && <b>{inbox}</b>}
              </button>
            </React.Fragment>
          );
        })}
        <button
          className="exit"
          disabled={busy}
          onClick={() => action("logout", "")}
        >
          <LogOut size={17} />
          Sign out
        </button>
      </aside>
      <div className="desk">
        <div className="bar">
          <button
            className="menu"
            aria-label="Open menu"
            onClick={() => setMenu(true)}
          >
            <Menu />
          </button>
          <span className="sync">{cloud ? "Supabase" : "Local preview"}</span>
          {!item && (
            <button
              aria-label="Refresh data"
              disabled={busy}
              onClick={() => action("owner")}
            >
              <RefreshCw size={17} />
            </button>
          )}
          <a href="/" target="_blank" rel="noreferrer">
            View site <ExternalLink size={15} />
          </a>
          <span className="avatar">ZE</span>
        </div>
        <main>
          <div className="heading row">
            <div>
              <h1>{labels[tab]}</h1>
              <small>
                {new Date().toLocaleDateString("en-GB", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  timeZone: "Africa/Kampala",
                })}
              </small>
            </div>
            {!item && (add[tab] || tab === "overview") && (
              <button
                className="primary"
                onClick={() => open(-1, tab === "overview" ? "plots" : tab)}
              >
                <Plus size={18} />
                Add {add[tab] || "plot"}
              </button>
            )}
          </div>
          {message && <p role="status">{message}</p>}
          {!item && error && <p role="alert">{error}</p>}
          {item ? (
            <form
              className="panel editor"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <fieldset disabled={busy}>
                <div className="row">
                  <h3>
                    {idx === -1 ? "Add" : "Edit"} · {labels[tab]}
                  </h3>
                  {!home && (
                    <button type="button" onClick={close}>
                      Cancel
                    </button>
                  )}
                </div>
                {home ? (
                  <>
                    {field("headline", "Main headline")}
                    {field("intro", "Introduction", "long")}
                    {field("about", "About Zalseef", "long")}
                  </>
                ) : (
                  field(
                    "name",
                    plots
                      ? "Plot name"
                      : tab === "updates"
                        ? "Headline"
                        : "Full name",
                  )
                )}
                {plots && (
                  <>
                    <div className="pair">
                      {field("location", "Location")}
                      {field("size", "Plot size including units")}
                      {field("price", "Price in UGX", "number")}
                      <label>
                        Availability
                        <select
                          value={item.status}
                          onChange={(e) => patch("status", e.target.value)}
                        >
                          {[
                            "Draft",
                            "Available",
                            "Reserved",
                            "Sold",
                            "Archived",
                          ].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    {field("description", "Description", "long", false)}
                    {field("idealFor", "Ideal for (optional)", "text", false)}
                    {field("features", "Features (optional)", "text", false)}
                    <label>
                      Plots left (optional)
                      <input
                        type="number"
                        min="1"
                        step="1"
                        placeholder="Leave blank to show availability"
                        value={item.plotsLeft ?? ""}
                        onChange={(e) =>
                          patch(
                            "plotsLeft",
                            e.target.value === ""
                              ? undefined
                              : Number(e.target.value),
                          )
                        }
                      />
                    </label>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={item.featured}
                        onChange={(e) => patch("featured", e.target.checked)}
                      />{" "}
                      Feature on the homepage
                    </label>
                  </>
                )}
                {tab === "team" && (
                  <>
                    {field("role", "Role")}
                    {field(
                      "phone",
                      "Phone including country code, digits only",
                      "tel",
                    )}
                  </>
                )}
                {tab === "testimonials" &&
                  field("role", "Location or caption", "text", false)}
                {["testimonials", "updates"].includes(tab) &&
                  field(
                    "text",
                    tab === "updates" ? "Announcement" : "Testimonial",
                    "long",
                  )}
                <label>
                  {plots
                    ? "Add photos · first photo is the cover"
                    : home
                      ? "Add homepage photos · first photo is the cover"
                      : "Choose a photo"}
                  <input
                    type="file"
                    multiple={plots || home}
                    accept="image/*"
                    onChange={upload}
                  />
                </label>
                <div className="pictures">
                  {pictures.map((pic, i) => (
                    <div key={pic}>
                      <img src={pic} alt={"Image " + (i + 1)} />
                      {(plots || home) && (
                        <div className="row">
                          {i > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setPictures([
                                  pic,
                                  ...pictures.filter((_, n) => n !== i),
                                ])
                              }
                            >
                              <ArrowUp size={16} /> Cover
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={home && pictures.length === 1}
                            onClick={() =>
                              setPictures(pictures.filter((_, n) => n !== i))
                            }
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {plots && (
                  <small>
                    Draft and archived plots stay private. Available plots
                    appear in search. Reserved and sold plots remain accessible
                    by direct link.
                  </small>
                )}
                {error && <p role="alert">{error}</p>}
                <div className="row">
                  <button className="primary">
                    {busy ? "Working…" : "Save changes"}
                  </button>
                  {plots &&
                    idx >= 0 &&
                    ["Available", "Reserved", "Sold"].includes(
                      list[idx].status,
                    ) && (
                      <a href={path(item)} target="_blank" rel="noreferrer">
                        View plot ↗
                      </a>
                    )}
                  {!home && idx >= 0 && (
                    <button
                      type="button"
                      className="delete"
                      onClick={() => save(true)}
                    >
                      <Trash2 size={16} /> Delete
                    </button>
                  )}
                </div>
              </fieldset>
            </form>
          ) : tab === "overview" ? (
            <Overview {...{ data, go, open, inbox }} />
          ) : tab === "inbox" ? (
            <Enquiries {...{ data, busy, action, status, filter }} />
          ) : tab === "media" ? (
            <Media {...{ data, open }} />
          ) : tab === "activity" ? (
            <Activity data={data} />
          ) : (
            <Records
              {...{ list, data, open, plots, status, filter, search, find }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
